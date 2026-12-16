// Tests for scenario.
import { describe, expect, it } from "vitest";
import {
  citizenNotifications,
  publicCases,
  seed,
  transition,
} from "../../../../dev-mocks/scenario";

describe("shared rescue scenario", () => {
  it("records a timestamped synthetic responder position separately from mission status", () => {
    let s = transition(seed(), {
      type: "claim",
      id: "RF-1025",
      volunteerId: "V-018",
    });
    s = transition(s, { type: "progress", id: "RF-1025", status: "En route" });
    expect(s.missionLocations["RF-1025"].time).toBeTruthy();
    expect(s.missionLocations["RF-1025"].synthetic).toBe(true);
  });
  it("keeps another Citizen’s rescue updates out of personal alerts", () => {
    const s = transition(seed(), {
      type: "claim",
      id: "RF-1025",
      volunteerId: "V-018",
    });
    expect(citizenNotifications(s)).toHaveLength(0);
  });
  it("carries one request through approval, assignment and completion", () => {
    let s = seed();
    s = transition(s, {
      type: "submit",
      description: "Air naik, empat orang di rumah",
      people: 4,
      area: "USJ 6, Subang Jaya",
      vulnerabilities: ["Older adult"],
      location: { lat: 3.048, lng: 101.587 },
    });
    expect(s.requests.find((r) => r.id === "RF-1024")?.status).toBe(
      "Under review",
    );
    expect(s.analyses["RF-1024"].state).toBe("pending");
    s = transition(s, {
      type: "review",
      id: "RF-1024",
      approve: true,
      note: "Confirmed details",
    });
    s = transition(s, { type: "claim", id: "RF-1024", volunteerId: "V-018" });
    expect(s.requests.find((r) => r.id === "RF-1024")?.volunteerId).toBe(
      "V-018",
    );
    s = transition(s, { type: "progress", id: "RF-1024", status: "En route" });
    s = transition(s, {
      type: "progress",
      id: "RF-1024",
      status: "Assistance in progress",
    });
    s = transition(s, { type: "progress", id: "RF-1024", status: "Completed" });
    expect(s.requests.find((r) => r.id === "RF-1024")?.status).toBe(
      "Completed",
    );
    expect(() =>
      transition(s, {
        type: "message",
        id: "RF-1024",
        author: "citizen",
        text: "Hello",
      }),
    ).toThrow(/read-only/);
  });
  it("rejects pending volunteers, duplicate claims and invalid progress", () => {
    let s = seed();
    expect(() =>
      transition(s, { type: "claim", id: "RF-1025", volunteerId: "V-019" }),
    ).toThrow(/approved/);
    s = transition(s, { type: "claim", id: "RF-1025", volunteerId: "V-018" });
    expect(() =>
      transition(s, { type: "claim", id: "RF-1025", volunteerId: "V-018" }),
    ).toThrow(/claimed/);
    expect(() =>
      transition(s, { type: "claim", id: "RF-1026", volunteerId: "V-018" }),
    ).toThrow(/active mission/);
    expect(() =>
      transition(s, { type: "progress", id: "RF-1025", status: "Completed" }),
    ).toThrow(/transition/);
    expect(() => transition(s, { type: "cancel", id: "RF-1025" })).toThrow(
      /assignment/,
    );
  });
  it("projects only approved public-safe case fields", () => {
    const cases = publicCases(seed());
    expect(cases.some((c) => c.id === "RF-1024")).toBe(false);
    expect(cases[0]).not.toHaveProperty("description");
    expect(cases[0]).not.toHaveProperty("location");
    expect(cases[0]).not.toHaveProperty("vulnerabilities");
  });
  it("never projects a private address into a public area label", () => {
    let s = seed();
    s = transition(s, {
      type: "submit",
      description: "Need help",
      people: 2,
      area: "Unit 12, No 8 Jalan Example, Subang Jaya",
      vulnerabilities: [],
      location: { lat: 3.048, lng: 101.587 },
    });
    s = transition(s, {
      type: "review",
      id: "RF-1024",
      approve: true,
      note: "",
    });
    expect(publicCases(s).find((r) => r.id === "RF-1024")?.area).toBe(
      "Subang Jaya area",
    );
  });
});
