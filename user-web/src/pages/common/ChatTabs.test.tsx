import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it, vi } from "vitest";
import { Chat } from "./Chat";

vi.mock("../../features/rescue-communication/RescueCommunication", () => ({ RescueCommunication: () => <div>Rescue conversation</div> }));
vi.mock("../../features/admin-mission-chat/AdminMissionChat", () => ({ AdminMissionChat: ({ channel }: { channel: string }) => <div>Admin channel: {channel}</div> }));

it.each(["citizen", "volunteer"] as const)("opens the separate Admin chat for %s", (role) => {
  render(<MemoryRouter initialEntries={["/chat/test"]}><Routes><Route path="/chat/:id" element={<Chat role={role} />} /></Routes></MemoryRouter>);
  expect(screen.getByText("Rescue conversation")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Admin" }));
  expect(screen.getByText(`Admin channel: ${role}`)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: role === "volunteer" ? "Citizen" : "Volunteer" }));
  expect(screen.getByText("Rescue conversation")).toBeVisible();
});
