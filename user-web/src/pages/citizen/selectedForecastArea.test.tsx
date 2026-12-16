// Tests for selected Forecast Area.
import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import {
  saveForecastArea,
  useSelectedForecastArea,
} from "./selectedForecastArea";
afterEach(() => localStorage.clear());
// Handles Selection for this feature.
function Selection() {
  return <output>{useSelectedForecastArea()}</output>;
}
it("updates all mounted consumers immediately after selecting a town", () => {
  localStorage.setItem("rescuflow:forecast-area", "Klang");
  render(
    <>
      <Selection />
      <Selection />
    </>,
  );
  expect(screen.getAllByText("Klang")).toHaveLength(2);
  act(() => saveForecastArea("Petaling Jaya"));
  expect(screen.getAllByText("Petaling Jaya")).toHaveLength(2);
});
it("reacts to another tab changing the saved selection", () => {
  localStorage.setItem("rescuflow:forecast-area", "Klang");
  render(<Selection />);
  act(() => {
    localStorage.setItem("rescuflow:forecast-area", "Shah Alam");
    window.dispatchEvent(
      new StorageEvent("storage", { key: "rescuflow:forecast-area" }),
    );
  });
  expect(screen.getByText("Shah Alam")).toBeVisible();
});
