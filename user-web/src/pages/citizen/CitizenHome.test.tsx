// Tests for Citizen Home.
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CitizenHome } from "./CitizenHome";
import type { HomeDataSource } from "./homeData";

const identity = vi.hoisted(() => ({ uid: "firebase-user" as string | null }));
vi.mock("../../app/context", () => ({
  useSession: () => ({
    session: identity.uid ? { uid: identity.uid, role: "citizen" } : null,
  }),
}));
vi.mock("../../components/maps/GoogleBasemap", () => ({
  GoogleBasemap: () => <div>Area basemap</div>,
}));
vi.mock("../../components/maps/MapView", () => ({
  MapView: () => <div>Legacy map</div>,
}));

describe("Citizen Home integration boundary", () => {
  afterEach(() => vi.unstubAllGlobals());
  beforeEach(() => {
    identity.uid = "firebase-user";
    vi.stubEnv("DEV", false);
    vi.stubEnv("VITE_SUPABASE_URL", "");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
  });
  it("keeps the original content in the requested order without the slogan", async () => {
    vi.stubEnv("DEV", true);
    render(
      <MemoryRouter>
        <CitizenHome />
      </MemoryRouter>,
    );
    const alert = await screen.findByRole("heading", {
      name: "Heavy rain warning",
    });
    const forecast = screen.getByRole("heading", {
      name: "Rainfall data & forecast",
    });
    expect(screen.queryByRole("heading", { name: "Flood map" })).toBeNull();
    expect(
      screen.queryByRole("heading", { name: "Nearby warnings" }),
    ).toBeNull();
    expect(
      alert.compareDocumentPosition(forecast) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Alarm" })).toHaveAttribute(
      "href",
      "/alarm",
    );
    expect(screen.getByRole("link", { name: "SOS" })).toHaveAttribute(
      "href",
      "/sos",
    );
    expect(screen.getByText("4.20 m")).toBeInTheDocument();
    expect(screen.getByText("32 mm")).toBeInTheDocument();
    expect(screen.getByText("10:00")).toBeInTheDocument();
    expect(screen.getByText("13:00")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Preparedness" })).toHaveAttribute(
      "href",
      "/preparedness",
    );
    expect(screen.getByRole("link", { name: "Map" })).toHaveAttribute(
      "href",
      expect.stringContaining("/map"),
    );
    expect(
      screen.queryByRole("heading", { name: "Nearby shelters" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Sample data")).not.toBeInTheDocument();
    expect(screen.getByText("Example data · Not live")).toBeInTheDocument();
    const river = screen.getByRole("link", { name: /River level/ });
    expect(
      river.compareDocumentPosition(forecast) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      alert.compareDocumentPosition(river) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      screen.queryByText(/Stay aware\.|Stay prepared\.|A little preparation/),
    ).not.toBeInTheDocument();
  });
  it("does not present sample weather or someone else's request as real data", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 503 })),
    );
    render(
      <MemoryRouter>
        <CitizenHome />
      </MemoryRouter>,
    );
    expect(
      await screen.findByText("Forecast unavailable for this location."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Water level/ })).toHaveTextContent(
      "—",
    );
    expect(screen.getByRole("link", { name: /Rainfall/ })).toHaveTextContent(
      "—",
    );
    expect(
      screen.queryByRole("region", { name: "Your rescue request" }),
    ).toBeNull();
    expect(
      screen.queryByText(/4.20 m|32 mm|Warning example/),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "SOS" })).toHaveAttribute(
      "href",
      "/sos",
    );
  });

  it("retries a failed adapter without claiming successful conditions or a saved request", async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue({
        awareness: { status: "unavailable" },
        request: { status: "unavailable" },
      });
    const dataSource: HomeDataSource = { load };
    render(
      <MemoryRouter>
        <CitizenHome dataSource={dataSource} />
      </MemoryRouter>,
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Try again" }),
    );
    expect(await screen.findByText("Rainfall unavailable")).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
    expect(load.mock.calls[0][0]).toMatchObject({
      area: "Subang Jaya",
      uid: "firebase-user",
    });
  });

  it("accepts real-shaped data and shows its actual update time without a source paragraph", async () => {
    const dataSource: HomeDataSource = {
      load: async () => ({
        awareness: {
          status: "ready",
          advisory: null,
          rainfall: {
            label: "Moderate rain",
            detail: "2.6 mm over the past hour",
            source: "Test source",
            observedAt: "2026-10-25T01:00:00Z",
            fetchedAt: "2026-10-25T01:02:00Z",
          },
        },
        request: {
          status: "ready",
          id: "owned-request",
          reference: "RF-0248",
          label: "Awaiting review",
          submittedAt: "2026-10-25T00:45:00Z",
        },
      }),
    };
    render(
      <MemoryRouter>
        <CitizenHome dataSource={dataSource} />
      </MemoryRouter>,
    );
    expect(await screen.findByText("Moderate rain")).toBeInTheDocument();
    expect(screen.getByText(/25 Oct 2026.*9:00 am MYT/)).toHaveAttribute(
      "dateTime",
      "2026-10-25T01:00:00.000Z",
    );
    expect(screen.queryByText("Test source")).toBeNull();
    expect(
      screen.getByRole("link", { name: /Track active SOS/ }),
    ).toHaveAttribute("href", "/track");
  });

  it("discards a previous account's delayed response after an identity change", async () => {
    let finish:
      | ((value: Awaited<ReturnType<HomeDataSource["load"]>>) => void)
      | undefined;
    const load = vi
      .fn<HomeDataSource["load"]>()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      )
      .mockResolvedValue({
        awareness: { status: "unavailable" },
        request: { status: "empty" },
      });
    const dataSource = { load };
    const view = render(
      <MemoryRouter>
        <CitizenHome dataSource={dataSource} />
      </MemoryRouter>,
    );
    identity.uid = "another-user";
    view.rerender(
      <MemoryRouter>
        <CitizenHome dataSource={dataSource} />
      </MemoryRouter>,
    );
    expect(
      await screen.findByText("Current conditions are unavailable"),
    ).toBeInTheDocument();
    await act(async () =>
      finish?.({
        awareness: { status: "unavailable" },
        request: {
          status: "ready",
          id: "private-old-record",
          reference: "PRIVATE-OLD",
          label: "Assigned",
          submittedAt: "2026-10-25T00:45:00Z",
        },
      }),
    );
    expect(screen.queryByText("PRIVATE-OLD")).not.toBeInTheDocument();
    expect(load.mock.calls[0][0].signal.aborted).toBe(true);
  });

  it("does not display a returned request without a signed-in UID", async () => {
    identity.uid = null;
    const dataSource: HomeDataSource = {
      load: async () => ({
        awareness: { status: "unavailable" },
        request: {
          status: "ready",
          id: "wrong-record",
          reference: "PRIVATE",
          label: "Assigned",
          submittedAt: "2026-10-25T00:45:00Z",
        },
      }),
    };
    await act(async () => {
      render(
        <MemoryRouter>
          <CitizenHome dataSource={dataSource} />
        </MemoryRouter>,
      );
    });
    expect(
      screen.getByText("Current conditions are unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText("PRIVATE")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "SOS" })).toHaveAttribute(
      "href",
      "/sos",
    );
  });
  it("keeps the Map shortcut pointed at the selected town without an embedded preview", async () => {
    localStorage.setItem("rescuflow:forecast-area", "Kuala Lumpur");
    const dataSource: HomeDataSource = {
      load: async () => ({
        awareness: { status: "unavailable" },
        request: { status: "empty" },
      }),
    };
    const view = render(
      <MemoryRouter>
        <CitizenHome dataSource={dataSource} />
      </MemoryRouter>,
    );
    const shortcut = await screen.findByRole("link", { name: "Map" });
    expect(
      new URL(
        shortcut.getAttribute("href")!,
        "https://rescuflow.test",
      ).searchParams.get("area"),
    ).toBe("Kuala Lumpur");
    expect(screen.queryByLabelText(/Map preview of/)).toBeNull();
    view.unmount();
    localStorage.clear();
  });
});
