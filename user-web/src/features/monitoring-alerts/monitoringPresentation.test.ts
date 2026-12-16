// Tests for monitoring Presentation.
import { expect, it } from "vitest";
import { planMonitoringNotices } from "./monitoringPresentation";
import type { MonitoringObservation } from "./monitoringAlerts";
const now = Date.parse("2026-12-09T01:00:00Z");
// Handles row for this feature.
const row = (
  id: string,
  severity: MonitoringObservation["severity"] = "warning",
): MonitoringObservation => ({
  id,
  stationId: id,
  kind: "water",
  severity,
  stationName: id,
  observedAt: new Date(now).toISOString(),
  value: 4,
  distanceKm: 1,
  area: "Klang",
});
it("first snapshot groups stations and unchanged refresh/reload stays quiet", () => {
  const first = planMonitoringNotices(
    [row("a"), row("b", "danger"), row("c")],
    undefined,
    now,
  );
  expect(first.notices).toHaveLength(1);
  expect(first.notices[0]).toMatchObject({ warningCount: 2, dangerCount: 1 });
  expect(
    planMonitoringNotices(
      [row("a"), row("b", "danger"), row("c")],
      first.state,
      now + 1000,
    ).notices,
  ).toEqual([]);
});
it("normal recovery rearms but warning crossings are limited for 60 minutes; danger escalates immediately", () => {
  let result = planMonitoringNotices([row("a")], undefined, now);
  result = planMonitoringNotices(
    [row("a", "normal")],
    result.state,
    now + 1000,
  );
  expect(result.notices).toEqual([]);
  result = planMonitoringNotices([row("a")], result.state, now + 2000);
  expect(result.notices).toEqual([]);
  result = planMonitoringNotices(
    [row("a", "danger")],
    result.state,
    now + 3000,
  );
  expect(result.notices).toHaveLength(1);
  result = planMonitoringNotices(
    [row("a", "normal")],
    result.state,
    now + 3603001,
  );
  expect(
    planMonitoringNotices([row("a")], result.state, now + 3603002).notices,
  ).toHaveLength(1);
});
it("missing or stale data never rearms an unchanged hazard", () => {
  const first = planMonitoringNotices([row("a", "danger")], undefined, now);
  const missing = planMonitoringNotices([], first.state, now + 1000);
  expect(
    planMonitoringNotices([row("a", "danger")], missing.state, now + 2000)
      .notices,
  ).toEqual([]);
});

it("a danger notice also suppresses new warnings for 60 minutes, without suppressing a new danger", () => {
  const first = planMonitoringNotices([row("a", "danger")], undefined, now);
  expect(
    planMonitoringNotices(
      [row("a", "danger"), row("b")],
      first.state,
      now + 1000,
    ).notices,
  ).toEqual([]);
  expect(
    planMonitoringNotices(
      [row("a", "danger"), row("b", "danger")],
      first.state,
      now + 1000,
    ).notices,
  ).toHaveLength(1);
});
