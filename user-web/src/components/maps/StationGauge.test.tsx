// Tests for Station Gauge.
import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { StationGauge } from "./StationGauge";
import type { CitizenMapRecord } from "./citizenMapData";

const reading: NonNullable<CitizenMapRecord["waterLevel"]> = {
  levelM: 4,
  thresholds: { alertM: 2, warningM: 3, dangerM: 4 },
  condition: "danger",
  observedAt: null,
  retrievedAt: null,
  district: "Klang",
};

it("exposes each status directly on the gauge instead of depending on its parent card colour", () => {
  const { container, rerender } = render(<StationGauge reading={reading} />);
  for (const condition of [
    "normal",
    "alert",
    "warning",
    "danger",
    "unknown",
  ] as const) {
    rerender(<StationGauge reading={{ ...reading, condition }} />);
    expect(container.querySelector(".station-gauge")).toHaveAttribute(
      "data-condition",
      condition,
    );
  }
});

it("keeps a missing reading neutral even if its incoming status is danger", () => {
  const { container } = render(
    <StationGauge reading={{ ...reading, levelM: null }} />,
  );
  expect(container.querySelector(".station-gauge")).toHaveAttribute(
    "data-condition",
    "unknown",
  );
  expect(container.querySelector(".station-gauge-fill")).toBeNull();
});
