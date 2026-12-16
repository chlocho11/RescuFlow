// Tests for Report Photos.
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ReportPhotos } from "./ReportPhotos";
it("keeps a named placeholder when an uploaded image cannot be loaded", () => {
  render(
    <ReportPhotos
      photos={[
        { name: "example.jpg", url: "https://example.invalid/photo.jpg" },
      ]}
    />,
  );
  fireEvent.error(screen.getByRole("img", { name: "Photo 1: example.jpg" }));
  expect(screen.getByText("Photo unavailable")).toBeInTheDocument();
  expect(screen.getByText("example.jpg")).toBeInTheDocument();
});
it("does not fabricate photos for a submission without media", () => {
  render(<ReportPhotos photos={[]} />);
  expect(screen.getByText("No photos attached.")).toBeInTheDocument();
  expect(screen.queryByRole("img")).not.toBeInTheDocument();
});
