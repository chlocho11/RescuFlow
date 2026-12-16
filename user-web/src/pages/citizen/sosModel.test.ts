// Tests for sos Model.
import { expect, it } from "vitest";
import { emptySosInput, validateSos, validPoint } from "./sosModel";
it("never assumes a confirmed location or emergency from a sample", () => {
  const draft = emptySosInput();
  expect(draft.location.point).toBeUndefined();
  expect(draft.people).toBe("");
  expect(validateSos(draft)).toMatch(/confirm/);
});
it("rejects invalid coordinates and fractional people counts", () => {
  expect(validPoint({ lat: NaN, lng: 101 })).toBe(false);
  expect(validPoint({ lat: 91, lng: 101 })).toBe(false);
  const input = {
    ...emptySosInput(),
    location: { point: { lat: 3, lng: 101 }, address: "", confirmed: true },
    emergency: "Evacuation help",
    waterLevel: "Not sure",
    description: "Need help leaving",
    people: 1.5,
  };
  expect(validateSos(input)).toMatch(/number of people/);
  input.people = 2;
  expect(validateSos(input)).toBeNull();
});
