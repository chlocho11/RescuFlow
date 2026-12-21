// Tests for Assessment Panel.
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AssessmentPanel } from "./AssessmentPanel";
import { StrictMode } from "react";
import fixture from "../../../../dev-mocks/panic-review.json";
import { CaseDetails, MessageReview } from "./MessageReview";
import PanicReviewPreview from "../../dev/PanicReviewPreview";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("../../../../user-web/src/lib/supabase", () => ({ supabase: { rpc } }));
const assessmentId = "00000000-0000-4000-8000-000000000001";
it("orders a single case review before evidence, Volunteer suggestions and cleaned message", async () => {
  const data = result();
  data.provenance.prompt_version = "sos-v2";
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({ data, error: null }),
  }));
  render(
    <AssessmentPanel
      reference="TEST-simplified"
      report={{
        description: "TEST ONLY original message",
        people: 3,
        emergency: "Medical help",
        waterLevel: "Not sure",
        reportedUrgency: "Low",
        extraHelp: ["Child"],
        location: {
          address: "TEST ONLY",
          confirmed: true,
          point: { lat: 3.06, lng: 101.6 },
        },
      }}
      priority={{
        level: "high",
        reason: "TEST ONLY supported priority reason.",
      }}
    />,
  );
  await screen.findByText("TEST ONLY household requests assistance.");
  expect(
    screen.getByRole("heading", { name: "Citizen priority" }),
  ).toBeVisible();
  expect(
    screen.getByRole("heading", { name: "Suggested priority" }),
  ).toBeVisible();
  expect(screen.getAllByRole("heading", { name: "Case details" })).toHaveLength(
    1,
  );
  expect(screen.queryByRole("heading", { name: "Rescue details" })).toBeNull();
  const headings = [
    "Citizen priority",
    "Case details",
    "Monitoring context",
    "Volunteer suggestions",
    "Cleaned message",
  ].map((name) => screen.getByRole("heading", { name }));
  for (let i = 1; i < headings.length; i++)
    expect(
      headings[i - 1].compareDocumentPosition(headings[i]) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  await userEvent.click(
    screen.getByRole("button", { name: "At SOS submission" }),
  );
  const limitation = screen.getByText(
    "TEST ONLY controlled output; no operational clearance.",
  );
  expect(limitation.closest("details")).not.toHaveAttribute("open");
  await userEvent.click(screen.getByText("Show details"));
  expect(limitation).toBeVisible();
  await userEvent.click(screen.getByText("Reported facts and evidence"));
  expect(screen.getByText("Form and description disagree.")).toBeVisible();
  expect(screen.getByText("Water depth is unknown.")).toBeVisible();
  await userEvent.click(screen.getByText("View original message"));
  expect(screen.getByText("TEST ONLY original message")).toBeVisible();
});
it.each([
  ["FIRST-02", "3", "Five people are upstairs", "Pls hlep, ada 5ppl"],
  [
    "FIRST-03",
    "Not provided",
    "We cannot tell how deep the water is",
    "Dua org tunggu",
  ],
  [
    "FIRST-04",
    "3",
    "A neighbour says the water outside is rising, but I cannot see it",
    "Kami 3 org. Jiran msg",
  ],
])(
  "shows %s as a controlled offline extraction with original evidence",
  async (id, detail, summary, original) => {
    const previous = window.location.href;
    window.history.replaceState(null, "", `?case=${id}`);
    try {
      render(<PanicReviewPreview />);
      expect(
        screen.getByText(
          `${id} · Controlled offline example · Model inference pending`,
        ),
      ).toBeVisible();
      const review = screen.getByRole("region", { name: "Case details" });
      expect(
        within(review).getAllByText(new RegExp(detail)).length,
      ).toBeGreaterThan(0);
      expect(
        within(
          screen.getByRole("region", { name: "Cleaned message" }),
        ).getByText(new RegExp(summary)),
      ).toBeVisible();
      expect(screen.getByText("Needs Admin review")).toBeVisible();
      expect(
        screen.getByRole("progressbar", { name: "Evidence coverage" }),
      ).toHaveAttribute("aria-valuenow", "0");
      if (id === "FIRST-03") {
        const depth = within(review).getByText("Water depth").parentElement!;
        expect(within(depth).getByText("Not sure")).toBeVisible();
      }
      await userEvent.click(screen.getByText("View original message"));
      expect(screen.getByText(new RegExp(original))).toBeVisible();
    } finally {
      window.history.replaceState(null, "", previous);
    }
  },
);
it("keeps the original FIRST-01 form depth beside a separate cleaned message", async () => {
  const previous = window.location.href;
  window.history.replaceState(null, "", "?case=FIRST-01");
  try {
    render(<PanicReviewPreview />);
    expect(
      screen.getByText(
        "FIRST-01 · Offline message extraction and app comparison",
      ),
    ).toBeVisible();
    const depth = screen.getByText("Water depth").parentElement!;
    expect(within(depth).getByText("Knee to waist")).toBeVisible();
    expect(within(depth).queryByText("Citizen message")).toBeNull();
    await userEvent.click(screen.getByText("View original message"));
    expect(screen.getByText(/Tolng, kami 4 org/)).toBeVisible();
  } finally {
    window.history.replaceState(null, "", previous);
  }
});
it("summarizes the mixed SOS discrepancies once without repeating the draft chat questions", async () => {
  const { description, people, emergency, water_level, extra_help } =
    fixture.report;
  const report = {
    description,
    people,
    emergency,
    waterLevel: water_level,
    extraHelp: extra_help,
  };
  render(
    <>
      <CaseDetails assessment={fixture.assessment} report={report} />
      <MessageReview assessment={fixture.assessment} report={report} />
    </>,
  );
  expect(
    within(screen.getByText("People needing help").parentElement!).getByText(
      String(people),
    ),
  ).toBeVisible();
  expect(screen.getByText(fixture.assessment.summary)).toBeVisible();
  for (const question of fixture.assessment.clarification_questions)
    expect(screen.queryByText(question)).toBeNull();
  await userEvent.click(screen.getByText("View original message"));
  expect(screen.getByText(description)).toBeVisible();
});
// Handles result for this feature.
function result(overrides: Record<string, unknown> = {}) {
  return {
    state: "succeeded",
    assessment_id: assessmentId,
    input_version: 1,
    assessment: {
      summary: "TEST ONLY household requests assistance.",
      reported_facts: [
        {
          field: "Reported need",
          value: "Evacuation",
          evidence_ids: ["report:description"],
          excerpts: ["TEST ONLY need evacuation"],
        },
      ],
      conflicts: [
        {
          field: "People",
          description: "Form and description disagree.",
          evidence_ids: ["report:description"],
          excerpts: ["TEST ONLY three people"],
        },
      ],
      unknowns: ["Water depth is unknown."],
      clarification_questions: ["How many people need help?"],
      context_assessment: [
        {
          statement: "No measured depth at the reported address.",
          evidence_ids: [],
        },
      ],
      resource_recommendations: [
        {
          resource: "Flotation equipment",
          reason: "Reported evacuation need.",
          evidence_ids: ["report:description"],
          excerpts: ["TEST ONLY need evacuation"],
          confirmation_needed: true,
        },
      ],
      limitations: ["TEST ONLY controlled output; no operational clearance."],
    },
    provenance: {
      provider: "openai",
      model: "TEST-model",
      schema_version: "1",
      prompt_version: "1",
      input_hash: "a".repeat(64),
      evidence_ids: ["report:description"],
      generated_at: "2026-11-23T18:00:00Z",
      duration_ms: 15,
      token_usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 },
    },
    evidence_bundle: { items: [], limitations: [] },
    resources_reviewed: false,
    evidence_stale: false,
    error_code: null,
    ...overrides,
  };
}

it("uses the submitted address rather than an AI landmark in Case details", () => {
  render(
    <CaseDetails
      assessment={fixture.assessment}
      report={{
        description: "TEST ONLY original landmark",
        people: 3,
        emergency: "Evacuation help",
        waterLevel: "Not sure",
        extraHelp: [],
        location: {
          address: "TEST ONLY typed address",
          confirmed: true,
          point: { lat: 3.0668354, lng: 101.6039037 },
        },
      }}
    />,
  );
  const location = screen.getByText("Location").parentElement!;
  expect(location).toHaveTextContent("TEST ONLY typed address");
  expect(location).not.toHaveTextContent("Latitude:");
  expect(location).not.toHaveTextContent("Citizen message:");
});

it("preserves the saved address when a legacy report has no coordinates", () => {
  render(
    <CaseDetails
      assessment={fixture.assessment}
      report={{
        description: "TEST ONLY original landmark",
        people: 3,
        emergency: "",
        waterLevel: "",
        extraHelp: [],
        location: { address: "TEST ONLY typed address", confirmed: true },
      }}
    />,
  );
  expect(screen.getByText("Location").parentElement).toHaveTextContent(
    "TEST ONLY typed address",
  );
});

it.each(["queued", "processing", "failed", "unavailable"])(
  "keeps coverage visible for %s assessments",
  async (state) => {
    rpc.mockImplementation(() => ({
      abortSignal: async () => ({ data: { state }, error: null }),
    }));
    render(<AssessmentPanel reference="TEST-coverage-state" />);
    expect(screen.getByText("0%")).toBeVisible();
    expect(
      await screen.findByRole("progressbar", { name: "Evidence coverage" }),
    ).toHaveAttribute("aria-valuenow", "0");
    expect(screen.getByText(/checks confirmed/)).toBeVisible();
  },
);
beforeEach(() => {
  rpc.mockReset();
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({ data: result(), error: null }),
  }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it.each(["failed", "succeeded"])(
  "automatically reads queued work through %s and stops after the terminal result",
  async (state) => {
    vi.useFakeTimers();
    let reads = 0;
    rpc.mockImplementation(() => ({
      abortSignal: async () => ({
        data:
          ++reads === 1
            ? { state: "queued" }
            : state === "succeeded"
              ? result()
              : { state },
        error: null,
      }),
    }));
    render(<AssessmentPanel reference="TEST-auto" />);
    await act(async () => {});
    expect(screen.getByText(/Assessment queued/)).toBeVisible();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(
      screen.getByText(
        state === "succeeded"
          ? "TEST ONLY household requests assistance."
          : /AI assessment unavailable/,
      ),
    ).toBeVisible();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
      window.dispatchEvent(new Event("online"));
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(reads).toBe(2);
  },
);

it("resumes pending assessment reads when a hidden or offline Admin returns", async () => {
  vi.useFakeTimers();
  const visibility = vi
    .spyOn(document, "visibilityState", "get")
    .mockReturnValue("visible");
  const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
  let reads = 0;
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({
      data: ++reads < 3 ? { state: "processing" } : result(),
      error: null,
    }),
  }));
  render(<AssessmentPanel reference="TEST-resume" />);
  await act(async () => {});
  visibility.mockReturnValue("hidden");
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(30_000);
  });
  expect(reads).toBe(1);
  visibility.mockReturnValue("visible");
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect(reads).toBe(2);
  online.mockReturnValue(false);
  await act(async () => {
    window.dispatchEvent(new Event("offline"));
    await vi.advanceTimersByTimeAsync(30_000);
  });
  expect(reads).toBe(2);
  online.mockReturnValue(true);
  await act(async () => {
    window.dispatchEvent(new Event("online"));
  });
  expect(
    screen.getByText("TEST ONLY household requests assistance."),
  ).toBeVisible();
});

it("cancels a timed-out read and ignores its eventual private result", async () => {
  vi.useFakeTimers();
  let finish!: (value: unknown) => void;
  let requestSignal!: AbortSignal;
  rpc.mockImplementationOnce(() => ({
    abortSignal: (signal: AbortSignal) => {
      requestSignal = signal;
      return new Promise((resolve) => {
        finish = resolve;
      });
    },
  }));
  render(<AssessmentPanel reference="TEST-timeout" />);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(12_000);
  });
  expect(requestSignal.aborted).toBe(true);
  expect(screen.getByText(/could not be loaded/i)).toBeVisible();
  await act(async () => finish({ data: result(), error: null }));
  expect(
    screen.queryByText("TEST ONLY household requests assistance."),
  ).toBeNull();
});

it("aborts an active assessment read and clears its timeout on unmount", async () => {
  vi.useFakeTimers();
  let requestSignal!: AbortSignal;
  rpc.mockImplementationOnce(() => ({
    abortSignal: (signal: AbortSignal) => {
      requestSignal = signal;
      return new Promise(() => {});
    },
  }));
  const view = render(<AssessmentPanel reference="TEST-cancel" />);
  view.unmount();
  expect(requestSignal.aborted).toBe(true);
  expect(vi.getTimerCount()).toBe(0);
});

it("shows separately labelled interpretations, source excerpts, conflicts, unknowns and provenance", async () => {
  render(<AssessmentPanel reference="TEST-case" />);
  expect(
    await screen.findByText("TEST ONLY household requests assistance."),
  ).toBeVisible();
  await userEvent.click(screen.getByText("Show details"));
  await userEvent.click(screen.getByText("Reported facts and evidence"));
  expect(screen.getByText("Form and description disagree.")).toBeVisible();
  expect(screen.getByText("Water depth is unknown.")).toBeVisible();
  expect(screen.queryByText("How many people need help?")).toBeNull();
  expect(
    screen.getAllByText("TEST ONLY need evacuation").length,
  ).toBeGreaterThan(0);
  await userEvent.click(screen.getByText("Generation details"));
  expect(screen.getByText(/TEST-model/)).toBeVisible();
  expect(
    screen.getByRole("heading", { name: "Cleaned message" }),
  ).toBeVisible();
  expect(rpc).toHaveBeenCalledWith("get_sos_ai_assessment", {
    p_reference: "TEST-case",
  });
});

it("requires explicit review acknowledgement and never treats SOS approval as review", async () => {
  let reviewed = false;
  rpc.mockImplementation((command: string) => ({
    abortSignal: async () => {
      if (command === "review_sos_ai_resources") {
        reviewed = true;
        return {
          data: {
            assessment_id: assessmentId,
            resources_reviewed: true,
            reviewed_at: "2026-11-23T18:01:00Z",
          },
          error: null,
        };
      }
      return { data: result({ resources_reviewed: reviewed }), error: null };
    },
  }));
  render(<AssessmentPanel reference="TEST-case" />);
  const button = await screen.findByRole("button", {
    name: "Confirm resource review",
  });
  await userEvent.type(
    screen.getByRole("textbox", { name: "Resource review note" }),
    "TEST ONLY reviewed suitability",
  );
  await userEvent.click(button);
  expect(
    await screen.findByText("Resources reviewed for this assessment."),
  ).toBeVisible();
  expect(rpc).toHaveBeenCalledWith("review_sos_ai_resources", {
    p_assessment_id: assessmentId,
    p_review_note: "TEST ONLY reviewed suitability",
  });
  expect(rpc.mock.calls.some(([command]) => /approve/.test(command))).toBe(
    false,
  );
});

it("does not confirm review after a mismatched server acknowledgement", async () => {
  rpc.mockImplementation((command: string) => ({
    abortSignal: async () =>
      command === "review_sos_ai_resources"
        ? {
            data: {
              assessment_id: "different",
              resources_reviewed: true,
              reviewed_at: "2026-11-23T18:01:00Z",
            },
            error: null,
          }
        : { data: result(), error: null },
  }));
  render(<AssessmentPanel reference="TEST-case" />);
  await userEvent.click(
    await screen.findByRole("button", { name: "Confirm resource review" }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Resource review could not be confirmed",
  );
  expect(
    screen.queryByText("Resources reviewed for this assessment."),
  ).toBeNull();
});

it.each(["queued", "processing", "failed", "unavailable"])(
  "renders %s honestly without sample recommendations",
  async (state) => {
    rpc.mockImplementation(() => ({
      abortSignal: async () => ({ data: { state }, error: null }),
    }));
    render(<AssessmentPanel reference="TEST-case" />);
    expect(
      await screen.findByText(
        state === "queued"
          ? /Assessment queued/
          : state === "processing"
            ? /Assessment processing/
            : /AI assessment unavailable/,
      ),
    ).toBeVisible();
    expect(screen.queryByText("Flotation equipment")).toBeNull();
  },
);

it("blocks stale recommendations from review and clears prior case data when reference changes", async () => {
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({
      data: result({ evidence_stale: true }),
      error: null,
    }),
  }));
  const { rerender } = render(<AssessmentPanel reference="TEST-case" />);
  await screen.findByText(/Evidence is outdated/);
  await userEvent.click(screen.getByText("Show details"));
  expect(screen.getByText(/Evidence is outdated/)).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Confirm resource review" }),
  ).toBeNull();
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({ data: null, error: { code: "42501" } }),
  }));
  rerender(<AssessmentPanel reference="TEST-denied" />);
  expect(
    screen.queryByText("TEST ONLY household requests assistance."),
  ).toBeNull();
  expect(await screen.findByText(/AI assessment unavailable/)).toBeVisible();
});

it("rejects malformed recommendation data instead of crashing or fabricating interpretation", async () => {
  const data = result();
  data.assessment.resource_recommendations[0].confirmation_needed = [
    42,
  ] as never;
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({ data, error: null }),
  }));
  render(<AssessmentPanel reference="TEST-case" />);
  expect(await screen.findByText(/AI assessment unavailable/)).toBeVisible();
  expect(screen.queryByText("Flotation equipment")).toBeNull();
});

it("refreshes a revised assessment without carrying forward its old review", async () => {
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({
      data: result({ resources_reviewed: true }),
      error: null,
    }),
  }));
  const { rerender } = render(
    <AssessmentPanel reference="TEST-case" revision={1} />,
  );
  await screen.findByText("Resources reviewed for this assessment.");
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({
      data: result({
        assessment_id: "00000000-0000-4000-8000-000000000002",
        input_version: 2,
      }),
      error: null,
    }),
  }));
  rerender(<AssessmentPanel reference="TEST-case" revision={2} />);
  expect(
    screen.queryByText("Resources reviewed for this assessment."),
  ).toBeNull();
  expect(
    await screen.findByRole("button", { name: "Confirm resource review" }),
  ).toBeVisible();
});

it("ignores late private data from a previous case", async () => {
  let finish!: (value: unknown) => void;
  rpc.mockImplementationOnce(() => ({
    abortSignal: () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  }));
  const { rerender } = render(<AssessmentPanel reference="TEST-old" />);
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({ data: { state: "queued" }, error: null }),
  }));
  rerender(<AssessmentPanel reference="TEST-new" />);
  await screen.findByText(/Assessment queued/);
  await act(async () => finish({ data: result(), error: null }));
  expect(
    screen.queryByText("TEST ONLY household requests assistance."),
  ).toBeNull();
});

it("keeps explicit resource review available after React StrictMode effect recovery", async () => {
  let reviewed = false;
  rpc.mockImplementation((command: string) => ({
    abortSignal: async (signal: AbortSignal) => {
      if (signal.aborted) throw Error("aborted");
      if (command === "review_sos_ai_resources") {
        reviewed = true;
        return {
          data: {
            assessment_id: assessmentId,
            resources_reviewed: true,
            reviewed_at: "2026-11-23T18:01:00Z",
          },
          error: null,
        };
      }
      return { data: result({ resources_reviewed: reviewed }), error: null };
    },
  }));
  render(
    <StrictMode>
      <AssessmentPanel reference="TEST-case" />
    </StrictMode>,
  );
  await userEvent.click(
    await screen.findByRole("button", { name: "Confirm resource review" }),
  );
  expect(
    await screen.findByText("Resources reviewed for this assessment."),
  ).toBeVisible();
});

it("labels older source readings as historical separately from the generation time", async () => {
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({
      data: result({
        evidence_bundle: {
          items: [
            {
              id: "TEST-river",
              kind: "river_level",
              source: "TEST ONLY station",
              observed_at: "2026-11-23T16:00:00Z",
              issued_at: null,
              fetched_at: "2026-11-23T17:00:00Z",
              valid_until: "2026-11-23T20:00:00Z",
              value: 2,
              unit: "m",
              scope: "TEST ONLY catchment",
              historical: true,
            },
          ],
          limitations: [],
        },
      }),
      error: null,
    }),
  }));
  render(<AssessmentPanel reference="TEST-case" />);
  await screen.findByText("TEST ONLY household requests assistance.");
  await userEvent.click(screen.getByText("Show details"));
  await userEvent.click(screen.getByText("Flood context and sources"));
  expect(screen.getByText("Historical reading")).toBeVisible();
  expect(screen.getByText(/Observed: 2026-11-23T16:00:00Z/)).toBeVisible();
});

it("rejects fabricated evidence identifiers before showing interpretations", async () => {
  const data = result();
  data.assessment.reported_facts[0].evidence_ids = ["unknown-source"];
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({ data, error: null }),
  }));
  render(<AssessmentPanel reference="TEST-case" />);
  expect(await screen.findByText(/AI assessment unavailable/)).toBeVisible();
  expect(
    screen.queryByText("TEST ONLY household requests assistance."),
  ).toBeNull();
});

it("compares v2 message facts with form selections and opens the exact supporting words", async () => {
  const response = result();
  response.provenance.prompt_version = "sos-v2";
  response.assessment.reported_facts = [
    {
      field: "people",
      value: "8",
      evidence_ids: ["report:description"],
      excerpts: ["8ppl"],
    },
    {
      field: "emergency",
      value: "Trapped by floodwater",
      evidence_ids: ["report:description"],
      excerpts: ["tfaped water"],
    },
  ];
  response.assessment.conflicts = [];
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({ data: response, error: null }),
  }));
  const report = {
    description: "Tolong 8ppl tfaped water",
    people: 6,
    emergency: "Trapped by floodwater",
    waterLevel: "Not sure",
    extraHelp: [],
  };
  render(<AssessmentPanel reference="TEST-8" report={report} />);
  expect(await screen.findByText("Cleaned message")).toBeVisible();
  expect(
    within(screen.getByRole("region", { name: "Case details" })).getAllByText(
      "Trapped by floodwater",
    ),
  ).toHaveLength(1);
  expect(
    within(screen.getByText("People needing help").parentElement!).getByText(
      "6",
    ),
  ).toBeVisible();
  expect(document.querySelector(".ai-original")).not.toBeVisible();
  await userEvent.click(screen.getByText("View original message"));
  expect(screen.getByText(report.description)).toBeVisible();
});

it("keeps the cleaned message visible beside adverse and missing evidence", async () => {
  const data = result({
    evidence_bundle: {
      items: [],
      limitations: [],
      checks: [
        {
          kind: "location",
          status: "discrepancy",
          detail: "Named town differs from the saved pin.",
          sources: ["Synthetic pin comparison"],
        },
      ],
    },
  });
  data.provenance.prompt_version = "sos-v2";
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({ data, error: null }),
  }));
  render(
    <AssessmentPanel
      reference="TEST-discrepancy"
      report={{
        description: "TEST ONLY",
        people: 2,
        emergency: "Evacuation",
        waterLevel: "Not sure",
        extraHelp: [],
      }}
    />,
  );
  expect(await screen.findByText("Cleaned message")).toBeVisible();
  expect(
    screen.getByText("TEST ONLY household requests assistance."),
  ).toBeVisible();
  await userEvent.click(
    screen.getByRole("button", { name: "At SOS submission" }),
  );
  await userEvent.click(screen.getByText("Show details"));
  expect(screen.getByText("Discrepancy to review")).toBeVisible();
  expect(screen.getAllByText("Unavailable")).toHaveLength(3);
  await userEvent.click(screen.getByText("Sources and dates"));
  expect(screen.getByText("Synthetic pin comparison")).toBeVisible();
});

it("omits an empty Volunteer suggestions container without inventing guidance", async () => {
  const data = result();
  data.assessment.resource_recommendations = [];
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({ data, error: null }),
  }));
  render(<AssessmentPanel reference="TEST-no-resources" />);
  await screen.findByText(data.assessment.summary);
  expect(
    screen.queryByRole("heading", { name: "Volunteer suggestions" }),
  ).toBeNull();
  expect(screen.queryByText(/No preparation suggestions/)).toBeNull();
});

it("retains extracted counts under evidence while the main card shows only the submitted count", async () => {
  const data = result();
  data.assessment.reported_facts = [
    {
      field: "people",
      value: "5",
      evidence_ids: ["report:description"],
      excerpts: ["5ppl"],
    },
  ];
  data.assessment.conflicts = [];
  rpc.mockImplementation(() => ({
    abortSignal: async () => ({ data, error: null }),
  }));
  render(
    <AssessmentPanel
      reference="TEST-original-count"
      report={{
        description: "TEST ONLY 5ppl need help",
        people: 3,
        emergency: "Evacuation help",
        waterLevel: "Not sure",
        extraHelp: [],
      }}
    />,
  );
  await screen.findByText(data.assessment.summary);
  await userEvent.click(
    screen.getByRole("button", { name: "At SOS submission" }),
  );
  expect(
    within(screen.getByRole("region", { name: "Case details" })).getByText("3"),
  ).toBeVisible();
  await userEvent.click(screen.getByText("Show details"));
  await userEvent.click(screen.getByText("Reported facts and evidence"));
  expect(screen.getByText("5")).toBeVisible();
  expect(
    within(screen.getByRole("region", { name: "Case details" })).queryByText(
      "5",
    ),
  ).toBeNull();
});
