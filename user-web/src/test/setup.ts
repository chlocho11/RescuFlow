// Logic and data helpers for setup.
import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(cleanup);

// UI tests must not contact the live registration backend.
vi.mock("../pages/auth/onboardingService", () => ({
  hasVolunteerWorkspaceAccess: vi.fn(async () => false),
  acknowledgeVolunteerApproval: vi.fn(async () => {
    throw new Error("Approval acknowledgement unavailable.");
  }),
  onboardingService: {
    load: vi.fn(async () => null),
    submit: vi.fn(async () => {
      throw new Error(
        "Saving is currently unavailable. Your details and documents have not been stored.",
      );
    }),
  },
}));

Object.defineProperty(window, "scrollTo", { value: () => {}, writable: true });
Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
  value: function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  },
  configurable: true,
});
Object.defineProperty(HTMLDialogElement.prototype, "close", {
  value: function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  },
  configurable: true,
});
