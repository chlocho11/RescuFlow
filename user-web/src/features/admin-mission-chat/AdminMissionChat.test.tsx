import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AdminMissionChat } from "./AdminMissionChat";
import { MissionContact } from "../../../../admin-web/src/pages/MissionContact";

const api = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("../../lib/supabase", () => ({ supabase: { rpc: api.rpc } }));
const reference = "test-reference";
const id = "1d917e87-75aa-400b-8313-33a35ba8f632";
afterEach(() => vi.clearAllMocks());
it("retries an unconfirmed send with the same id and keeps channels distinct", async () => {
  const send = vi.fn().mockResolvedValueOnce({ error: {} }).mockResolvedValueOnce({ data: { id, senderRole: "admin", text: "Hello", at: "2026-12-21T00:00:00Z" }, error: null });
  api.rpc.mockImplementation((name: string) => name === "admin_mission_chat_read" ? { abortSignal: async () => ({ data: { reference, channel: "citizen", actorRole: "admin", canSend: true, messages: [] }, error: null }) } : send());
  render(<AdminMissionChat reference={reference} channel="citizen" currentRole="admin" />);
  fireEvent.change(await screen.findByLabelText("Message"), { target: { value: "Hello" } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  expect(await screen.findByRole("alert")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  await waitFor(() => expect(screen.getByText("Hello")).toBeVisible());
  const calls = api.rpc.mock.calls.filter(([name]) => name === "admin_mission_chat_send");
  expect(calls[0][1].p_client_id).toBe(calls[1][1].p_client_id);
  expect(calls[0][1].p_channel).toBe("citizen");
});
it("does not display a response for the wrong channel", async () => {
  api.rpc.mockReturnValue({ abortSignal: async () => ({ data: { reference, channel: "citizen", actorRole: "admin", canSend: true, messages: [] }, error: null }) });
  render(<AdminMissionChat reference={reference} channel="volunteer" currentRole="admin" />);
  expect(await screen.findByRole("alert")).toHaveTextContent("unavailable");
  expect(screen.queryByLabelText("Message")).toBeNull();
});

it("keeps both mission conversations visible and sends to the selected channel", async () => {
  api.rpc.mockImplementation((name: string, args: Record<string, string>) => {
    if (name === "admin_mission_chat_read") {
      return {
        abortSignal: async () => {
          return {
            data: {
              reference,
              channel: args.p_channel,
              actorRole: "admin",
              canSend: true,
              messages: [],
            },
            error: null,
          };
        },
      };
    }

    return Promise.resolve({
      data: {
        id:
          args.p_channel === "citizen"
            ? "1d917e87-75aa-400b-8313-33a35ba8f632"
            : "2d917e87-75aa-400b-8313-33a35ba8f632",
        senderRole: "admin",
        text: args.p_text,
        at: "2026-12-21T00:00:00Z",
      },
      error: null,
    });
  });

  render(<MissionContact reference={reference} />);

  const citizen = screen.getByRole("region", {
    name: "citizen conversation",
  });
  const volunteer = screen.getByRole("region", {
    name: "volunteer conversation",
  });

  expect(screen.queryByRole("button", { name: "Citizen" })).toBeNull();
  fireEvent.change(await within(citizen).findByLabelText("Message"), {
    target: { value: "Citizen update" },
  });
  fireEvent.click(within(citizen).getByRole("button", { name: "Send" }));
  fireEvent.change(await within(volunteer).findByLabelText("Message"), {
    target: { value: "Volunteer update" },
  });
  fireEvent.click(within(volunteer).getByRole("button", { name: "Send" }));

  await waitFor(() => {
    expect(within(citizen).getByText("Citizen update")).toBeVisible();
    expect(within(volunteer).getByText("Volunteer update")).toBeVisible();
  });
  expect(
    api.rpc.mock.calls
      .filter(([name]) => name === "admin_mission_chat_send")
      .map(([, args]) => args.p_channel),
  ).toEqual(["citizen", "volunteer"]);
});
