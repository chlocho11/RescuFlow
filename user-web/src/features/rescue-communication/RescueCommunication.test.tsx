// Tests for Rescue Communication.
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";
import { RescueCommunication } from "./RescueCommunication";
import type { Conversation, ConversationSource } from "./conversationData";
const reference = "00000000-0000-4000-8000-000000000001";
// Handles current for this feature.
const current = (): Conversation => ({
  reference,
  status: "assigned",
  actorRole: "citizen",
  canSend: true,
  partner: { name: "TEST Volunteer", phone: "+60 12-345 6789" },
  messages: [],
  hasOlder: false,
});
const uid = vi.hoisted(() => ({ value: "citizen" }));

// Handles render Chat for this feature.

function renderChat(ui: React.ReactElement) {
  return render(ui, { wrapper: MemoryRouter });
}
it("sends a suggested question on tap, retries with the same ID and preserves a separate draft", async () => {
  const questions = [
    "How many people need help right now?",
    "What shop or sign can you see near you?",
  ];
  const send = vi
    .fn<ConversationSource["send"]>()
    .mockRejectedValueOnce(new Error("offline"))
    .mockImplementation(async (_, id, text) => ({
      id,
      text,
      senderRole: "volunteer",
      at: "2026-11-29T01:00:00Z",
    }));
  const source: ConversationSource = {
    load: async () => ({ ...current(), actorRole: "volunteer" }),
    send,
    questions: async () => questions,
  };
  renderChat(
    <RescueCommunication
      reference={reference}
      actorUid="assigned-volunteer"
      source={source}
      mode="chat"
    />,
  );
  const people = await screen.findByRole("button", { name: questions[0] });
  await userEvent.type(screen.getByRole("textbox"), "My draft");
  await userEvent.click(people);
  expect(await screen.findByRole("alert")).toHaveTextContent("retry");
  await userEvent.click(people);
  expect(send.mock.calls[0][1]).toBe(send.mock.calls[1][1]);
  expect(
    await screen.findByText(questions[0], { selector: "article p" }),
  ).toBeVisible();
  expect(screen.queryByRole("button", { name: questions[0] })).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: questions[1] }));
  expect(
    await screen.findByText(questions[1], { selector: "article p" }),
  ).toBeVisible();
  expect(screen.getByRole("textbox")).toHaveValue("My draft");
  expect(
    screen.queryByRole("group", { name: "Suggested questions" }),
  ).toBeNull();
});
it.each(["citizen", "completed"] as const)(
  "omits suggested questions for %s chat",
  async (role) => {
    const questions = vi.fn(async () => ["TEST question?"]);
    const data: Conversation =
      role === "citizen"
        ? current()
        : {
            ...current(),
            actorRole: "volunteer",
            status: "completed",
            canSend: false,
          };
    renderChat(
      <RescueCommunication
        reference={reference}
        actorUid="test"
        source={{ load: async () => data, send: vi.fn(), questions }}
        mode="chat"
      />,
    );
    await screen.findByRole("log");
    expect(questions).not.toHaveBeenCalled();
  },
);
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
it("opens real messages and safe phone link, preserving text and idempotency on uncertain retry", async () => {
  const send = vi
    .fn<ConversationSource["send"]>()
    .mockRejectedValueOnce(new Error("Unknown outcome"))
    .mockImplementation(async (_, __, text) => ({
      id: "TEST-message",
      senderRole: "citizen",
      text,
      at: "2026-11-22T00:00:00Z",
    }));
  const source = { load: vi.fn(async () => current()), send };
  renderChat(
    <RescueCommunication
      reference={reference}
      actorUid={uid.value}
      source={source}
      mode="chat"
    />,
  );
  expect(
    await screen.findByRole("link", { name: "Call Volunteer" }),
  ).toHaveAttribute("href", "tel:+60123456789");
  await userEvent.type(
    screen.getByRole("textbox", { name: "Message" }),
    "TEST ONLY check in",
  );
  await userEvent.click(screen.getByRole("button", { name: "Send message" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "could not be confirmed",
  );
  expect(screen.getByRole("textbox")).toHaveValue("TEST ONLY check in");
  await userEvent.click(screen.getByRole("button", { name: "Send message" }));
  await screen.findByText("TEST ONLY check in", { selector: "p" });
  expect(send.mock.calls[0][1]).toBe(send.mock.calls[1][1]);
  expect(screen.getByRole("textbox")).toHaveValue("");
});
it("becomes read-only on completion and removes phone actions", async () => {
  const source = {
    load: async () => ({
      ...current(),
      status: "completed" as const,
      canSend: false,
      partner: { name: "TEST Volunteer", phone: null },
    }),
    send: vi.fn(),
  };
  renderChat(
    <RescueCommunication
      reference={reference}
      actorUid="citizen"
      source={source}
      mode="chat"
    />,
  );
  expect(
    await screen.findByText("Mission completed · Read-only"),
  ).toBeInTheDocument();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByRole("link", { name: /Call/ })).toBeNull();
});
it("polls only while visible and never shows prior account data after an identity change", async () => {
  vi.useFakeTimers();
  const visibility = vi
    .spyOn(document, "visibilityState", "get")
    .mockReturnValue("visible");
  const source = { load: vi.fn(async () => current()), send: vi.fn() };
  const { rerender } = renderChat(
    <RescueCommunication
      reference={reference}
      actorUid="citizen"
      source={source}
      mode="chat"
    />,
  );
  await act(async () => {});
  expect(screen.getByText("TEST Volunteer")).toBeInTheDocument();
  visibility.mockReturnValue("hidden");
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  await act(async () => vi.advanceTimersByTimeAsync(15000));
  expect(source.load).toHaveBeenCalledTimes(1);
  rerender(
    <RescueCommunication
      reference={reference}
      actorUid={undefined}
      source={source}
      mode="chat"
    />,
  );
  expect(screen.queryByText("TEST Volunteer")).toBeNull();
});
it("shows an honest unavailable state rather than a fabricated chat on denial", async () => {
  renderChat(
    <RescueCommunication
      reference={reference}
      actorUid="citizen"
      source={{
        load: async () => {
          throw Error("denied");
        },
        send: vi.fn(),
      }}
      mode="chat"
    />,
  );
  expect(
    await screen.findByText(/Conversation unavailable/),
  ).toBeInTheDocument();
  expect(screen.queryByRole("textbox")).toBeNull();
});

it("recovers a pending send after polling failure and retry without changing its message key", async () => {
  vi.useFakeTimers();
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  let finish!: (value: Awaited<ReturnType<ConversationSource["send"]>>) => void;
  const source = {
    load: vi
      .fn()
      .mockResolvedValueOnce(current())
      .mockRejectedValueOnce(Error("offline"))
      .mockResolvedValue(current()),
    send: vi
      .fn<ConversationSource["send"]>()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      )
      .mockImplementation(async (_, __, text) => ({
        id: "TEST-message",
        senderRole: "citizen",
        text,
        at: "2026-11-22T00:00:00Z",
      })),
  };
  renderChat(
    <RescueCommunication
      reference={reference}
      actorUid="citizen"
      source={source}
      mode="chat"
    />,
  );
  await act(async () => {});
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "TEST retry" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  await act(async () => vi.advanceTimersByTimeAsync(5000));
  fireEvent.click(screen.getByRole("button", { name: "Retry conversation" }));
  await act(async () => {});
  expect(screen.getByRole("textbox")).toHaveValue("TEST retry");
  expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled();
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  await act(async () => {});
  expect(source.send.mock.calls[0][1]).toBe(source.send.mock.calls[1][1]);
  await act(async () =>
    finish({
      id: "TEST-message",
      senderRole: "citizen",
      text: "TEST retry",
      at: "2026-11-22T00:00:00Z",
    }),
  );
});

it("keeps an acknowledged message when an older in-flight poll finishes afterwards", async () => {
  vi.useFakeTimers();
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  let finishPoll!: (value: Conversation) => void;
  const saved = {
    id: "TEST-acknowledged",
    senderRole: "citizen" as const,
    text: "TEST ONLY acknowledged",
    at: "2026-11-23T00:00:00Z",
  };
  const source = {
    load: vi
      .fn<ConversationSource["load"]>()
      .mockResolvedValueOnce(current())
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishPoll = resolve;
          }),
      )
      .mockResolvedValue({ ...current(), messages: [saved] }),
    send: vi.fn<ConversationSource["send"]>().mockResolvedValue(saved),
  };
  renderChat(
    <RescueCommunication
      reference={reference}
      actorUid="citizen"
      source={source}
      mode="chat"
    />,
  );
  await act(async () => {});
  await act(async () => vi.advanceTimersByTimeAsync(5000));
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: saved.text },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  await act(async () => {});
  expect(screen.getByText(saved.text, { selector: "p" })).toBeInTheDocument();
  await act(async () =>
    finishPoll({
      ...current(),
      status: "completed",
      canSend: false,
      partner: { name: "TEST Volunteer", phone: null },
    }),
  );
  expect(screen.getByText(saved.text, { selector: "p" })).toBeInTheDocument();
  expect(screen.getByText("Mission completed · Read-only")).toBeInTheDocument();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByRole("link", { name: /Call/ })).toBeNull();
  await act(async () => vi.advanceTimersByTimeAsync(5000));
  expect(source.load).toHaveBeenCalledTimes(3);
  expect(screen.getByText(saved.text, { selector: "p" })).toBeInTheDocument();
});

it("does not overlap slow polls on reconnect and ignores late data from a previous account", async () => {
  vi.useFakeTimers();
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  let finishOld!: (value: Conversation) => void;
  const source = {
    load: vi
      .fn<ConversationSource["load"]>()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishOld = resolve;
          }),
      )
      .mockResolvedValue({
        ...current(),
        partner: { name: "TEST new partner", phone: null },
      }),
    send: vi.fn(),
  };
  const { rerender } = renderChat(
    <RescueCommunication
      reference={reference}
      actorUid="TEST old account"
      source={source}
      mode="chat"
    />,
  );
  act(() => {
    window.dispatchEvent(new Event("online"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await act(async () => vi.advanceTimersByTimeAsync(15000));
  expect(source.load).toHaveBeenCalledTimes(1);
  rerender(
    <RescueCommunication
      reference={reference}
      actorUid="TEST new account"
      source={source}
      mode="chat"
    />,
  );
  await act(async () => {});
  expect(screen.getByText("TEST new partner")).toBeInTheDocument();
  await act(async () => finishOld(current()));
  expect(screen.queryByText("TEST Volunteer")).toBeNull();
  expect(screen.getByText("TEST new partner")).toBeInTheDocument();
  expect(source.load.mock.calls[0][1].signal.aborted).toBe(true);
});

it("opens the dedicated Citizen chat from an assigned request without an inline conversation", async () => {
  const source = { load: async () => current(), send: vi.fn() };
  renderChat(
    <RescueCommunication
      reference={reference}
      actorUid="citizen"
      source={source}
    />,
  );
  const link = await screen.findByRole("link", { name: "Message" });
  expect(link).toHaveAttribute("href", `/chat/${reference}`);
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByRole("log")).toBeNull();
});

it("routes Volunteer chat separately and keeps completed history accessible", async () => {
  const source = {
    load: async () => ({
      ...current(),
      actorRole: "volunteer" as const,
      status: "completed" as const,
      canSend: false,
    }),
    send: vi.fn(),
  };
  renderChat(
    <RescueCommunication
      reference={reference}
      actorUid="volunteer"
      source={source}
      completed
    />,
  );
  expect(
    await screen.findByRole("link", { name: "View conversation" }),
  ).toHaveAttribute("href", `/volunteer/chat/${reference}`);
  expect(screen.queryByRole("link", { name: /Call/ })).toBeNull();
});

it("shows bubbles with Malaysia date separators and compact times without repeated sender labels", async () => {
  const source = {
    load: async () => ({
      ...current(),
      messages: [
        {
          id: "a",
          senderRole: "citizen" as const,
          text: "TEST first",
          at: "2026-11-22T15:59:00Z",
        },
        {
          id: "b",
          senderRole: "volunteer" as const,
          text: "TEST reply",
          at: "2026-11-22T16:01:00Z",
        },
        {
          id: "c",
          senderRole: "citizen" as const,
          text: "TEST last",
          at: "2026-11-22T16:02:00Z",
        },
      ],
    }),
    send: vi.fn(),
  };
  renderChat(
    <RescueCommunication
      reference={reference}
      actorUid="citizen"
      source={source}
      mode="chat"
    />,
  );
  expect(await screen.findByText("TEST reply")).toBeInTheDocument();
  expect(screen.getByText("22 Nov 2026")).toBeInTheDocument();
  expect(screen.getByText("23 Nov 2026")).toBeInTheDocument();
  expect(screen.queryByText("You")).toBeNull();
  expect(screen.queryByRole("button", { name: "Message" })).toBeNull();
  expect(screen.getByRole("link", { name: "Back to Track" })).toHaveAttribute(
    "href",
    "/track",
  );
  expect(screen.getByRole("textbox", { name: "Message" })).toHaveAttribute(
    "placeholder",
    "Message…",
  );
  expect(screen.getByRole("log")).toHaveTextContent("TEST first");
  expect(
    screen.getByRole("link", { name: "Call Volunteer" }),
  ).toBeInTheDocument();
});

it.each(["citizen", "volunteer"] as const)(
  "keeps the %s composer focused during sending and ready afterwards",
  async (actorRole) => {
    let acknowledge!: (
      message: Awaited<ReturnType<ConversationSource["send"]>>,
    ) => void;
    const source = {
      load: async () => ({ ...current(), actorRole }),
      send: vi.fn<ConversationSource["send"]>().mockImplementation(
        () =>
          new Promise((resolve) => {
            acknowledge = resolve;
          }),
      ),
    };
    renderChat(
      <RescueCommunication
        reference={reference}
        actorUid={actorRole}
        source={source}
        mode="chat"
      />,
    );
    const input = await screen.findByRole("textbox", { name: "Message" });
    await userEvent.type(input, "TEST focus");
    await userEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(input).toHaveFocus();
    expect(input).not.toBeDisabled();
    expect(input).toHaveAttribute("readonly");
    expect(
      screen.getByRole("button", { name: "Sending message" }),
    ).toBeDisabled();
    expect(source.send).toHaveBeenCalledTimes(1);
    await act(async () =>
      acknowledge({
        id: "TEST-focus",
        senderRole: actorRole,
        text: "TEST focus",
        at: "2026-11-23T00:00:00Z",
      }),
    );
    expect(input).toHaveFocus();
    expect(input).not.toHaveAttribute("readonly");
    expect(input).toHaveValue("");
  },
);

it("returns keyboard send focus to the composer after acknowledgement", async () => {
  let acknowledge!: (
    message: Awaited<ReturnType<ConversationSource["send"]>>,
  ) => void;
  const source = {
    load: async () => current(),
    send: vi.fn<ConversationSource["send"]>().mockImplementation(
      () =>
        new Promise((resolve) => {
          acknowledge = resolve;
        }),
    ),
  };
  renderChat(
    <RescueCommunication
      reference={reference}
      actorUid="citizen"
      source={source}
      mode="chat"
    />,
  );
  const input = await screen.findByRole("textbox", { name: "Message" });
  await userEvent.type(input, "TEST keyboard");
  await userEvent.tab();
  expect(screen.getByRole("button", { name: "Send message" })).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await act(async () =>
    acknowledge({
      id: "TEST-keyboard",
      senderRole: "citizen",
      text: "TEST keyboard",
      at: "2026-11-23T00:00:00Z",
    }),
  );
  expect(input).toHaveFocus();
});

it("does not steal focus when the user moves elsewhere during a send", async () => {
  let acknowledge!: (
    message: Awaited<ReturnType<ConversationSource["send"]>>,
  ) => void;
  const source = {
    load: async () => current(),
    send: vi.fn<ConversationSource["send"]>().mockImplementation(
      () =>
        new Promise((resolve) => {
          acknowledge = resolve;
        }),
    ),
  };
  renderChat(
    <>
      <RescueCommunication
        reference={reference}
        actorUid="citizen"
        source={source}
        mode="chat"
      />
      <button>Another control</button>
    </>,
  );
  const input = await screen.findByRole("textbox", { name: "Message" });
  await userEvent.type(input, "TEST pending");
  await userEvent.click(screen.getByRole("button", { name: "Send message" }));
  const other = screen.getByRole("button", { name: "Another control" });
  await userEvent.click(other);
  await act(async () =>
    acknowledge({
      id: "TEST-pending",
      senderRole: "citizen",
      text: "TEST pending",
      at: "2026-11-23T00:00:00Z",
    }),
  );
  expect(other).toHaveFocus();
});

it("retains text and composer focus when sending fails", async () => {
  const source = {
    load: async () => current(),
    send: vi
      .fn<ConversationSource["send"]>()
      .mockRejectedValue(Error("offline")),
  };
  renderChat(
    <RescueCommunication
      reference={reference}
      actorUid="citizen"
      source={source}
      mode="chat"
    />,
  );
  const input = await screen.findByRole("textbox", { name: "Message" });
  await userEvent.type(input, "TEST retry focus");
  await userEvent.click(screen.getByRole("button", { name: "Send message" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "could not be confirmed",
  );
  expect(input).toHaveValue("TEST retry focus");
  expect(input).toHaveFocus();
  expect(input).not.toHaveAttribute("readonly");
});
