import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import { Alerts } from "./Alerts";
vi.mock("../../app/context", () => ({ useSession: () => ({ session: null }), useScenario: () => ({ notifications: [], requests: [] }) }));
it("shows one mixed list with distinct types and explicit unread state", async () => {
  const dataSource = { load: vi.fn().mockResolvedValue({ status: "ready", records: [
    { id: "warning", kind: "warning", title: "Heavy rain warning", detail: "Low-lying areas affected.", at: "2026-10-26T02:00:00Z", read: false },
    { id: "rescue", kind: "rescue", title: "Volunteer assigned", detail: "Your request has an assigned Volunteer.", at: "2026-10-26T01:00:00Z", read: true },
  ] }), markRead: vi.fn() };
  render(<MemoryRouter><Alerts dataSource={dataSource} /></MemoryRouter>);
  const warning = await screen.findByRole("link", { name: /Heavy rain warning/ });
  expect(warning).toHaveAttribute("href", "/alerts/warning");
  expect(warning).toHaveAttribute("data-unread", "true");
  expect(screen.getByText("Flood & weather")).toBeInTheDocument();
  expect(screen.getByText("Rescue update")).toBeInTheDocument();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Flood & Weather" })).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", {name:"Updates"}));
  expect(screen.queryByText("Heavy rain warning")).toBeNull();
  expect(screen.getByText("Volunteer assigned")).toBeVisible();
  await userEvent.click(screen.getByRole("button", {name:"Warnings"}));
  expect(screen.getByText("Heavy rain warning")).toBeVisible();
  expect(screen.queryByText("Volunteer assigned")).toBeNull();
});
it("shows an unavailable state without manufacturing notifications", async () => {
  render(<MemoryRouter><Alerts dataSource={{ load: async () => ({ status: "unavailable", records: [] }), markRead: vi.fn() }} /></MemoryRouter>);
  expect(await screen.findByText("Notifications are unavailable.")).toBeInTheDocument();
  expect(screen.queryByText("Volunteer assigned")).not.toBeInTheDocument();
});

it("groups confirmed changes for one SOS under its latest update", async () => {
  const records = ["First update","Latest update"].map((title,index) => ({id:String(index),title,kind:"rescue" as const,detail:"Status",reference:"test-case",at:`2026-10-26T0${index}:00:00Z`,read:false}));
  render(<MemoryRouter><Alerts dataSource={{load:async () => ({status:"ready",records}),markRead:vi.fn()}}/></MemoryRouter>);
  expect(await screen.findByRole("link",{name:/Latest update/})).toBeVisible();
  expect(screen.getByText("Earlier updates (1)").closest("details")).not.toHaveAttribute("open");
  await userEvent.click(screen.getByText("Earlier updates (1)"));
  expect(screen.getByText("Earlier updates (1)").closest("details")).toHaveAttribute("open");
  expect(screen.getByRole("link",{name:/First update/})).toBeVisible();
});



it("keeps preview read receipts separate for different identities", async () => {
  const { createNotificationPreview } = await import("../../dev/previewNotifications");
  const source = createNotificationPreview(true);
  const signal = new AbortController().signal;
  await source.markRead("preview-assigned", { actorUid: "first", signal });
  expect((await source.load({ actorUid: "first", signal })).records.find(item => item.id === "preview-assigned")?.read).toBe(true);
  expect((await source.load({ actorUid: "second", signal })).records.find(item => item.id === "preview-assigned")?.read).toBe(false);
});
