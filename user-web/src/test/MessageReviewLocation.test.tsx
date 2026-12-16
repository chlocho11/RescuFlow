// Tests for Message Review Location.
import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { CaseDetails } from "../../../admin-web/src/features/ai/MessageReview";
import fixture from "../../../dev-mocks/coverage-synthetic-review.json";

it.each([false, true])(
  "keeps the original submitted address when message landmark exists: %s",
  (landmark) => {
    const assessment = structuredClone(fixture.assessment.assessment);
    if (landmark)
      assessment.reported_facts.push({
        field: "location_clue",
        value: "near shop M",
        evidence_ids: ["report:description"],
        excerpts: [],
      });
    render(
      <CaseDetails
        assessment={assessment}
        report={{
          ...fixture.original,
          location: {
            address: "TEST ONLY confirmed rescue address",
            confirmed: true,
            point: { lat: 3.041582, lng: 101.442338 },
          },
        }}
      />,
    );
    const location = within(
      screen.getByRole("region", { name: "Case details" }),
    ).getByText("Location").parentElement!;
    expect(location).toHaveTextContent("TEST ONLY confirmed rescue address");
    expect(location).not.toHaveTextContent("Latitude:");
    expect(within(location).queryByText("Unknown")).toBeNull();
    expect(location).not.toHaveTextContent("near shop M");
  },
);

it("shows the submitted address without claiming a separate location verification", () => {
  render(
    <CaseDetails
      assessment={fixture.assessment.assessment}
      report={{
        ...fixture.original,
        location: {
          address: "TEST ONLY unconfirmed address",
          confirmed: false,
        },
      }}
    />,
  );
  const location = within(
    screen.getByRole("region", { name: "Case details" }),
  ).getByText("Location").parentElement!;
  expect(
    within(location).getByText("TEST ONLY unconfirmed address"),
  ).toBeVisible();
  expect(location).not.toHaveTextContent("near shop M");
});
