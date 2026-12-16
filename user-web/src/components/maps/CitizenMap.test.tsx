// Tests for Citizen Map.
import { act, fireEvent, render, screen, within } from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import { MemoryRouter } from "react-router";

import { describe, expect, it, vi } from "vitest";

import { SessionContext, type SessionValue } from "../../app/context";
import { CitizenMap } from "./CitizenMap";

import type { CitizenMapSource, CitizenMapRecord } from "./citizenMapData";
import { citizenMapSource } from "./citizenMapData";
import { loadRadarFrames, readRadarCoverage } from "./rainViewer";
import type { FlashFloodZone } from "./flashFloodForecast";

vi.mock("./rainViewer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./rainViewer")>()),
  loadRadarFrames: vi.fn(),
  readRadarCoverage: vi.fn(),
}));

vi.mock("./GoogleBasemap", () => ({
  GoogleBasemap: ({
    items,
    onSelect,
    zoom,
    radarFrame,
    flashFloodZones,
    onFlashFloodSelect,
  }: {
    items: CitizenMapRecord[];
    onSelect(id: string): void;
    zoom: number;
    radarFrame?: { time: number };
    flashFloodZones?: FlashFloodZone[];
    onFlashFloodSelect?(id: string): void;
  }) => (
    <div
      aria-label="Test map"
      data-zoom={zoom}
      data-radar-time={radarFrame?.time}
    >
      {items.map((item) => (
        <button key={item.id} onClick={() => onSelect(item.id)}>
          Pin {item.title}
        </button>
      ))}
      {flashFloodZones?.map((zone) => (
        <button key={zone.id} onClick={() => onFlashFloodSelect?.(zone.id)}>
          Forecast zone {zone.id}
        </button>
      ))}
    </div>
  ),
}));

const records: CitizenMapRecord[] = [
  {
    id: "water",
    kind: "station",
    title: "Station SJ-01",
    position: { lat: 3.07, lng: 101.6 },
    summary: "River level 4.20 m",
    meta: "JPS-style sample · Observed 07:30 MYT · Source delayed",
    status: "Stale",
    sample: true,
    fields: [{ label: "Level", value: "4.20 m" }],
  },

  {
    id: "warning",
    kind: "warning",
    title: "Heavy rain warning",
    position: { lat: 3.06, lng: 101.59 },
    summary: "Rain around Subang Jaya",
    meta: "Sample source · Issued 08:45 MYT",
    status: "Warning",
    sample: true,
  },

  {
    id: "case-one",
    kind: "case",
    title: "USJ 4",
    position: { lat: 3.06, lng: 101.59 },
    summary: "4 people reported · Trapped by flood",
    meta: "Approved · Approximate area · Sample case",
    status: "High",
    sample: true,
    fields: [
      { label: "Status", value: "Approved" },
      { label: "Situation", value: "Trapped by flood" },
      { label: "People reported", value: "4" },
    ],
  },
  {
    id: "case-two",
    kind: "case",
    title: "USJ 6",
    position: { lat: 3.07, lng: 101.58 },
    summary: "2 people reported",
    meta: "Assigned · Approximate area · Sample case",
    status: "Medium",
    sample: true,
    fields: [{ label: "Status", value: "Assigned" }],
  },
];

const source: CitizenMapSource = {
  load: async () => ({ records, status: "ready" }),
};

// Handles open for this feature.

async function open() {
  await act(async () => {
    render(
      <MemoryRouter>
        <CitizenMap dataSource={source} />
      </MemoryRouter>,
    );
  });
}

describe("Citizen map browsing", () => {
  it.each([true, false])(
    "waits for linked station data before deciding availability (present: %s)",
    async (present) => {
      let finish!: (
        value: Awaited<ReturnType<CitizenMapSource["load"]>>,
      ) => void;
      const delayed: CitizenMapSource = {
        load: () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      };
      render(
        <MemoryRouter
          initialEntries={[
            "/map?area=Subang+Jaya&category=station&record=water",
          ]}
        >
          <CitizenMap dataSource={delayed} />
        </MemoryRouter>,
      );
      expect(screen.getByText("Loading map information…")).toBeVisible();
      expect(
        screen.queryByText("This item is no longer available."),
      ).toBeNull();
      await act(async () =>
        finish({ status: "ready", records: present ? records : [] }),
      );
      if (present) {
        expect(screen.queryByText("Loading map information…")).toBeNull();
        expect(
          screen.queryByText("This item is no longer available."),
        ).toBeNull();
      } else
        expect(
          screen.getByText("This item is no longer available."),
        ).toBeVisible();
    },
  );

  it("shows flash flood polygon details in MYT and removes the selected polygon at expiry", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-30T12:33:59Z"));
    vi.stubEnv("VITE_SUPABASE_URL", "https://forecast.example.test");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json([
          {
            id: "test-zone",
            likelihood: "Likely",
            expiresAt: "2026-11-30T12:34:00Z",
            kml: "<kml><Polygon><outerBoundaryIs><LinearRing><coordinates>101.3,3.0 101.4,3.0 101.4,3.1 101.3,3.0</coordinates></LinearRing></outerBoundaryIs></Polygon></kml>",
          },
        ]),
      ),
    );
    try {
      await open();
      await act(async () => {
        fireEvent.click(
          screen.getByRole("button", { name: "Flash flood forecast" }),
        );
      });
      fireEvent.click(
        screen.getByRole("button", { name: "Forecast zone test-zone" }),
      );
      const forecast = within(
        screen.getByRole("region", { name: "Flash flood forecast" }),
      );
      expect(
        forecast.getByRole("heading", { name: "Likely flash flood" }),
      ).toBeVisible();
      expect(forecast.getByText(/8:34.*MYT/i)).toHaveAttribute(
        "datetime",
        "2026-11-30T12:34:00Z",
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });
      expect(
        screen.queryByRole("button", { name: "Forecast zone test-zone" }),
      ).toBeNull();
      expect(
        forecast.getByText("No active flash flood forecast areas."),
      ).toBeVisible();
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
      vi.useRealTimers();
    }
  });
  it.each(["/map", "/volunteer/map"])(
    "opens Forecast playback inside the shared map on %s",
    async (path) => {
      render(
        <MemoryRouter initialEntries={[path]}>
          <CitizenMap dataSource={source} />
        </MemoryRouter>,
      );
      const layers = screen.getByRole("group", { name: "Flood map layers" });
      expect(
        within(layers).getByRole("button", { name: "Rain radar" }),
      ).toBeVisible();
      await userEvent.click(
        within(layers).getByRole("button", { name: "Forecast" }),
      );
      expect(
        screen.getByRole("region", { name: "Rain forecast playback" }),
      ).toBeVisible();
      expect(
        screen.queryByRole("region", { name: "Map information" }),
      ).toBeNull();
      expect(
        screen.queryByRole("region", { name: "Radar playback" }),
      ).toBeNull();
      expect(screen.getByLabelText("Test map")).toHaveAttribute(
        "data-zoom",
        "8",
      );
      await userEvent.click(screen.getByRole("button", { name: "Forecast" }));
      expect(
        screen.queryByRole("region", { name: "Rain forecast playback" }),
      ).toBeNull();
      expect(
        screen.getByRole("region", { name: "Map information" }),
      ).toBeVisible();
      expect(
        within(layers).getByRole("button", { name: "Forecast" }),
      ).toHaveFocus();
    },
  );
  it("switches Forecast and radar independently without showing both playback panels", async () => {
    vi.mocked(loadRadarFrames).mockResolvedValue([]);
    vi.mocked(readRadarCoverage).mockResolvedValue(true);
    await open();
    const layers = screen.getByRole("group", { name: "Flood map layers" });
    await userEvent.click(
      within(layers).getByRole("button", { name: "Forecast" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Rain radar" }));
    expect(
      screen.queryByRole("region", { name: "Rain forecast playback" }),
    ).toBeNull();
    expect(
      screen.getByRole("region", { name: "Radar playback" }),
    ).toBeVisible();
    await userEvent.click(
      within(layers).getByRole("button", { name: "Forecast" }),
    );
    expect(
      screen.getByRole("region", { name: "Rain forecast playback" }),
    ).toBeVisible();
    expect(screen.queryByRole("region", { name: "Radar playback" })).toBeNull();
  });
  it("enables the requested observation layer when leaving Forecast", async () => {
    await open();
    const layers = screen.getByRole("group", { name: "Flood map layers" });
    await userEvent.click(
      within(layers).getByRole("button", { name: "Forecast" }),
    );
    await userEvent.click(
      within(layers).getByRole("button", { name: "Water level" }),
    );
    expect(
      screen.queryByRole("region", { name: "Rain forecast playback" }),
    ).toBeNull();
    expect(
      within(layers).getByRole("button", { name: "Water level" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      within(screen.getByRole("region", { name: "Map information" })).getByRole(
        "heading",
        { name: "Water level" },
      ),
    ).toBeVisible();
  });
  it("shows compact shelter facts and point-to-point navigation without displaying disaster type", async () => {
    const shelterSource: CitizenMapSource = {
      load: async () => ({
        status: "ready",
        records: [
          {
            ...records[0],
            id: "jkm-7902",
            kind: "shelter",
            title: "SK Sungai Binjai",
            sample: false,
            meta: "JKM · Updated 20 Nov 2026, 10:00 pm MYT",
            position: { lat: 3.137499, lng: 101.438484 },
            shelter: {
              state: "SEL",
              district: "Klang",
              mukim: "Meru",
              people: 83,
              families: 22,
              occupancyPercent: 10.38,
              openedLabel: "18 Nov",
              sourceUpdatedAt: "2026-11-20T14:00:00Z",
              sourceUrl:
                "https://infobencanajkmv2.jkm.gov.my/landing/index.php?a=10",
            },
          },
        ],
      }),
    };
    render(
      <MemoryRouter initialEntries={["/map?category=shelter"]}>
        <CitizenMap dataSource={shelterSource} />
      </MemoryRouter>,
    );
    const card = await screen.findByRole("article", {
      name: "SK Sungai Binjai",
    });
    expect(card).toHaveTextContent("83 people");
    expect(card).toHaveTextContent("22 families");
    expect(card).toHaveTextContent("10.38%");
    expect(card).not.toHaveTextContent(/Disaster type|Banjir|beds available/i);
    const destination = new URL(
      within(card)
        .getByRole("link", { name: /Navigate/ })
        .getAttribute("href")!,
    );
    expect(destination.searchParams.get("destination")).toBe(
      "3.137499,101.438484",
    );
    expect(destination.searchParams.get("dir_action")).toBe("navigate");
    await userEvent.click(
      within(card).getByRole("button", { name: "View on map" }),
    );
    expect(screen.getByLabelText("Test map")).toHaveAttribute(
      "data-zoom",
      "15",
    );
    expect(
      screen.getByRole("button", { name: "Expand map information" }),
    ).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Back to list" })).toBeNull();
  });
  it("shows measured last-hour rainfall, filters districts and focuses a pin without a details sheet", async () => {
    const rainSource: CitizenMapSource = {
      load: async () => ({
        status: "ready",
        records: [
          {
            ...records[0],
            id: "rain-near",
            kind: "rainfall",
            title: "Nearby rain gauge",
            position: { lat: 3.05, lng: 101.59 },
            sample: false,
            meta: "JPS · Last observed 20 Nov 2026, 10:00 am MYT",
            rainfall: {
              state: "SEL",
              district: "Petaling",
              oneHourMm: 0,
              observedAt: "2026-11-20T02:00:00Z",
              retrievedAt: null,
            },
          },
          {
            ...records[0],
            id: "rain-far",
            kind: "rainfall",
            title: "KL rain gauge",
            position: { lat: 3.2, lng: 101.7 },
            sample: false,
            meta: "JPS · Last observed 20 Nov 2026, 10:00 am MYT",
            rainfall: {
              state: "WLH",
              district: "Kuala Lumpur",
              oneHourMm: null,
              observedAt: null,
              retrievedAt: null,
            },
          },
        ],
      }),
    };
    render(
      <MemoryRouter initialEntries={["/map?category=rainfall"]}>
        <CitizenMap dataSource={rainSource} />
      </MemoryRouter>,
    );
    await userEvent.click(
      await screen.findByRole("combobox", { name: "Filter by" }),
    );
    await userEvent.click(screen.getByRole("option", { name: "Subang Jaya" }));
    const row = await screen.findByRole("button", {
      name: /Nearby rain gauge.*0\.0 mm/,
    });
    expect(within(row).getByText("Normal")).toHaveClass("is-normal");
    expect(within(row).queryByText("Out of date")).toBeNull();
    expect(row).toHaveTextContent("Last updated:");
    await userEvent.click(screen.getByRole("combobox", { name: "Filter by" }));
    await userEvent.click(screen.getByRole("option", { name: "Subang Jaya" }));
    expect(
      screen.queryByRole("button", { name: /KL rain gauge.*Unavailable/ }),
    ).toBeNull();
    await userEvent.click(row);
    expect(
      screen.getByRole("button", { name: "Expand map information" }),
    ).toHaveFocus();
    expect(screen.getByLabelText("Test map")).toHaveAttribute(
      "data-zoom",
      "15",
    );
    expect(screen.queryByRole("button", { name: "Back to list" })).toBeNull();
  });
  it("shows a water reading in the list and focuses the larger map without opening details", async () => {
    const riverSource: CitizenMapSource = {
      load: async () => ({
        status: "ready",
        records: [
          {
            ...records[0],
            id: "jps-test",
            title: "Sg. Rasau",
            sample: false,
            meta: "JPS · Last observed 20 Nov 2026, 9:45 am MYT",
            waterLevel: {
              levelM: 2.51,
              observedAt: "2026-11-20T01:45:00Z",
              retrievedAt: "2026-11-20T02:00:00Z",
              district: "Klang",
              condition: "unknown",
            },
            fields: [{ label: "Level", value: "2.51 m" }],
          },
        ],
      }),
    };
    render(
      <MemoryRouter initialEntries={["/map?category=station"]}>
        <CitizenMap dataSource={riverSource} />
      </MemoryRouter>,
    );
    await userEvent.click(
      await screen.findByRole("combobox", { name: "Filter by" }),
    );
    await userEvent.click(screen.getByRole("option", { name: "Klang" }));
    const row = await screen.findByRole("button", {
      name: /Sg. Rasau.*2.51 m/,
    });
    expect(row).toHaveTextContent("Last updated:");
    await userEvent.click(row);
    expect(
      screen.getByRole("button", { name: "Expand map information" }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.getByRole("button", { name: "Expand map information" }),
    ).toHaveFocus();
    expect(screen.getByLabelText("Test map")).toHaveAttribute(
      "data-zoom",
      "15",
    );
    expect(screen.queryByRole("button", { name: "Back to list" })).toBeNull();
    await userEvent.click(
      screen.getByRole("button", { name: "Expand map information" }),
    );
    expect(
      screen.getByRole("button", { name: /Sg. Rasau.*2.51 m/ }),
    ).toBeVisible();
  });
  it("shows manually saved Selangor stations on the normal Water level layer", async () => {
    vi.stubEnv("VITE_LOCAL_JPS_PUBLISHABLE_KEY", "local-test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          schemaVersion: 1,
          stations: [
            {
              historyKey: "DESAKEMUNING",
              sourceStatus: "read",
              observedAt: "2026-11-09T13:45:00Z",
              levelM: 2.51,
            },
          ],
        }),
      ),
    );
    try {
      render(
        <MemoryRouter initialEntries={["/map?area=Klang&category=station"]}>
          <CitizenMap />
        </MemoryRouter>,
      );
      await userEvent.click(
        await screen.findByRole("combobox", { name: "Filter by" }),
      );
      await userEvent.click(screen.getByRole("option", { name: "Klang" }));
      expect(
        await screen.findByText(
          "Pin Sg. Rasau di Taman Desa Kemuning",
          {},
          { timeout: 10000 },
        ),
      ).toBeVisible();
      expect(screen.getByText("2.51 m")).toBeVisible();
      await userEvent.click(
        screen.getByText("Pin Sg. Rasau di Taman Desa Kemuning"),
      );
      expect(screen.getByLabelText("Test map")).toHaveAttribute(
        "data-zoom",
        "15",
      );
      expect(
        screen.getByRole("button", { name: /Sg. Rasau.*2.51 m/ }),
      ).toHaveAttribute("data-selected-station", "true");
    } finally {
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
    }
  });

  it("opens regional radar, plays timestamped frames and restores the previous zoom", async () => {
    const frames = [
      { time: 1794207000, path: "/v2/radar/frame1" },
      { time: 1794207600, path: "/v2/radar/frame2" },
    ];
    vi.mocked(loadRadarFrames).mockResolvedValue(frames);
    vi.mocked(readRadarCoverage).mockResolvedValue(true);
    await open();
    const toggle = within(
      screen.getByRole("group", { name: "Flood map layers" }),
    ).getByRole("button", { name: "Rain radar" });
    await userEvent.click(toggle);
    expect(
      screen.queryByRole("region", { name: "Map information" }),
    ).not.toBeInTheDocument();
    const map = screen.getByLabelText("Test map");
    expect(map).toHaveAttribute("data-zoom", "7");
    expect(
      await screen.findByRole("link", { name: "Weather data by RainViewer" }),
    ).toHaveAttribute("href", "https://www.rainviewer.com/");
    expect(map).toHaveAttribute("data-radar-time", String(frames[1].time));
    expect(screen.getByText(/3:00 pm MYT/i)).toBeVisible();
    const dock = screen.getByRole("region", { name: "Radar playback" });
    expect(within(dock).getByText("−10m")).toBeVisible();
    expect(within(dock).getByText("Latest")).toBeVisible();
    const timeline = within(dock).getByRole("slider", { name: "Radar frame" });
    fireEvent.change(timeline, { target: { value: "0" } });
    expect(map).toHaveAttribute("data-radar-time", String(frames[0].time));
    fireEvent.change(timeline, { target: { value: "1" } });
    await userEvent.click(screen.getByRole("button", { name: "Play radar" }));
    expect(map).toHaveAttribute("data-radar-time", String(frames[0].time));
    await userEvent.click(screen.getByRole("button", { name: "Pause radar" }));
    await userEvent.click(toggle);
    expect(
      screen.getByRole("region", { name: "Map information" }),
    ).toBeInTheDocument();
    expect(map).toHaveAttribute("data-zoom", "12");
    expect(map).not.toHaveAttribute("data-radar-time");
  });

  it("shows no coverage without displaying radar tiles", async () => {
    vi.mocked(loadRadarFrames).mockResolvedValue([
      { time: 1794207600, path: "/v2/radar/frame2" },
    ]);
    vi.mocked(readRadarCoverage).mockResolvedValue(false);
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Rain radar" }));
    expect(
      await screen.findByText("No radar coverage at the map centre."),
    ).toBeVisible();
    expect(screen.getByLabelText("Test map")).not.toHaveAttribute(
      "data-radar-time",
    );
  });

  it("uses one selector for layer pins and details", async () => {
    await open();
    const layers = screen.getByRole("group", { name: "Flood map layers" });
    await userEvent.click(
      within(layers).getByRole("button", { name: "Water level" }),
    );
    expect(
      within(layers).getByRole("button", { name: "Water level" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "Pin Station SJ-01" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("group", { name: "Information categories" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Flood warnings" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Cases" })).toBeNull();
  });

  it("keeps the map and pins while reloading and offers a retry after failure", async () => {
    type Snapshot = Awaited<ReturnType<CitizenMapSource["load"]>>;
    let finishReload!: (snapshot: Snapshot) => void;
    const load = vi
      .fn<CitizenMapSource["load"]>()
      .mockResolvedValueOnce({ records, status: "ready" })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishReload = resolve;
          }),
      )
      .mockResolvedValueOnce({ records, status: "ready" });
    render(
      <MemoryRouter>
        <CitizenMap dataSource={{ load }} />
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Water level" }));
    const pin = await screen.findByRole("button", {
      name: "Pin Station SJ-01",
    });
    const reload = screen.getByRole("button", {
      name: "Reload map information",
    });
    await userEvent.click(reload);
    expect(reload).toHaveAttribute("aria-busy", "true");
    expect(pin).toBeVisible();
    await act(async () =>
      finishReload({ records: [], status: "ready", riverUnavailable: true }),
    );
    expect(
      screen.getByText(
        "Couldn’t refresh map information. Showing the last available data.",
      ),
    ).toBeVisible();
    expect(pin).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("opens grouped list details and returns to the list without a delayed badge", async () => {
    await open();

    await userEvent.click(
      within(screen.getByRole("group", { name: "Flood map layers" })).getByRole(
        "button",
        { name: "Water level" },
      ),
    );

    const sheet = screen.getByRole("region", { name: "Map information" });

    expect(
      within(sheet).getByText(/4.20 m · Example data · Not live/),
    ).toBeInTheDocument();

    await userEvent.click(
      within(sheet).getByRole("button", { name: /Station SJ-01/ }),
    );

    expect(
      within(sheet).getByRole("heading", { name: "Station SJ-01" }),
    ).toBeInTheDocument();

    expect(
      within(sheet).queryByText("Delayed", { exact: true }),
    ).not.toBeInTheDocument();

    expect(
      within(sheet).getByText(/Reading is not current/),
    ).toBeInTheDocument();

    await userEvent.click(
      within(sheet).getByRole("button", { name: "Back to list" }),
    );

    expect(
      within(sheet).getByRole("heading", { name: "Water level" }),
    ).toBeInTheDocument();
  });

  it("opens details directly from a pin and preserves details when its layer is removed", async () => {
    await open();

    await userEvent.click(
      screen.getByRole("button", { name: "Pin Station SJ-01" }),
    );

    expect(
      screen.getByRole("region", { name: "Map information" }),
    ).toBeInTheDocument();

    await userEvent.click(
      within(screen.getByRole("group", { name: "Flood map layers" })).getByRole(
        "button",
        { name: "Water level" },
      ),
    );

    expect(
      screen.getByRole("region", { name: "Map information" }),
    ).toBeInTheDocument();
  });

  it("opens a compact case preview from its pin", async () => {
    const session = { session: { uid: "citizen" } } as SessionValue;
    render(
      <SessionContext.Provider value={session}>
        <MemoryRouter>
          <CitizenMap dataSource={source} />
        </MemoryRouter>
      </SessionContext.Provider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Cases" }));
    expect(
      screen.queryByRole("region", { name: "Browse approved cases" }),
    ).toBeNull();
    await userEvent.click(
      await screen.findByRole("button", { name: "Pin USJ 4" }),
    );
    expect(screen.getByRole("heading", { name: "USJ 4" })).toBeVisible();
    expect(screen.getByText("High urgency")).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Close case preview" }),
    );
    expect(
      screen.queryByRole("region", { name: "Map information" }),
    ).toBeNull();
  });
});

it("opens the observation requested by a page link", async () => {
  render(
    <MemoryRouter initialEntries={["/map?category=station&record=water"]}>
      <CitizenMap dataSource={source} />
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("heading", { name: "Station SJ-01" }),
  ).toBeInTheDocument();
});

it("keeps bundled water readings visible when shared refresh is unconfigured", async () => {
  vi.stubEnv("DEV", false);
  vi.stubEnv("VITE_SUPABASE_URL", "");
  const load = vi
    .spyOn(citizenMapSource, "load")
    .mockResolvedValue({ records, status: "ready" });
  try {
    render(
      <MemoryRouter initialEntries={["/map?category=station&record=water"]}>
        <CitizenMap />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Station SJ-01" }),
    ).toBeVisible();
    const refresh = screen.getByRole("button", { name: "Refresh unavailable" });
    expect(refresh).toBeDisabled();
    fireEvent.click(refresh);
    expect(load).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole("button", { name: "Reload map information" }),
    ).not.toBeInTheDocument();
  } finally {
    load.mockRestore();
    vi.unstubAllEnvs();
  }
});
