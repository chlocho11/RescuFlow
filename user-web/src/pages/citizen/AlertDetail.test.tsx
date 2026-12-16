// Tests for Alert Detail.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it, vi } from "vitest";
import { AlertDetail } from "./AlertDetail";
import { Alerts } from "./Alerts";
import { createNotificationPreview } from "../../dev/previewNotifications";
vi.mock("../../app/context", () => ({
  useSession: () => ({ session: null }),
  useScenario: () => ({ requests: [], notifications: [] }),
}));
it("opens details, acknowledges read and retains read styling on return", async () => {
  const dataSource = createNotificationPreview(true);
  const markRead = vi.spyOn(dataSource, "markRead");
  render(
    <MemoryRouter initialEntries={["/alerts"]}>
      <Routes>
        <Route path="/alerts" element={<Alerts dataSource={dataSource} />} />
        <Route
          path="/alerts/:id"
          element={<AlertDetail dataSource={dataSource} />}
        />
      </Routes>
    </MemoryRouter>,
  );
  await userEvent.click(
    await screen.findByRole("link", { name: /Volunteer assigned/ }),
  );
  expect(
    await screen.findByText(/Check Track for the latest/),
  ).toBeInTheDocument();
  expect(markRead).toHaveBeenCalledWith(
    "preview-assigned",
    expect.objectContaining({ actorUid: undefined }),
  );
  expect(
    screen.queryByRole("link", { name: "View map" }),
  ).not.toBeInTheDocument();
  expect(screen.queryByText("Source")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("link", { name: "Back to Alerts" }));
  expect(
    await screen.findByRole("link", { name: /Volunteer assigned/ }),
  ).toHaveAttribute("data-unread", "false");
});
it("keeps details visible when saving read state fails", async () => {
  const dataSource = createNotificationPreview();
  dataSource.markRead = vi.fn().mockRejectedValue(new Error("Unavailable"));
  render(
    <MemoryRouter initialEntries={["/alerts/warning-usj"]}>
      <Routes>
        <Route
          path="/alerts/:id"
          element={<AlertDetail dataSource={dataSource} />}
        />
      </Routes>
    </MemoryRouter>,
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Read status could not be saved",
  );
  expect(
    screen.getByRole("heading", { name: "Heavy rain warning" }),
  ).toBeInTheDocument();
});

it("returns an alert opened from Home to Home", async () => {
  render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: "/alerts/warning-usj",
          state: { returnTo: "/?area=Shah+Alam", returnLabel: "Home" },
        },
      ]}
    >
      <Routes>
        <Route
          path="/alerts/:id"
          element={<AlertDetail dataSource={createNotificationPreview()} />}
        />
      </Routes>
    </MemoryRouter>,
  );
  expect(
    await screen.findByRole("link", { name: "Back to Home" }),
  ).toHaveAttribute("href", "/?area=Shah+Alam");
});
