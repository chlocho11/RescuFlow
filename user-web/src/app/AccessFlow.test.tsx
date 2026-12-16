// Tests for Access Flow.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, expect, it, vi } from "vitest";
import UserApp from "./UserApp";
import * as registration from "../pages/auth/onboardingService";
const { onboardingService } = registration;
const api = vi.hoisted(() => ({
  observeIdentity: vi.fn(),
  googleSignIn: vi.fn(),
  emailSignIn: vi.fn(),
  emailSignUp: vi.fn(),
  resetPassword: vi.fn(),
  sendVerification: vi.fn(),
  refreshIdentity: vi.fn(),
  firebaseSignOut: vi.fn(),
}));
vi.mock("../lib/googleAuth", async () => ({
  ...(await vi.importActual("../lib/googleAuth")),
  ...api,
}));
// Handles open for this feature.
function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <UserApp />
    </MemoryRouter>,
  );
}
beforeEach(() => {
  vi.clearAllMocks();
  api.observeIdentity.mockImplementation((next) => {
    next(null);
    return () => {};
  });
});
it("asks guests to sign in for Track and returns Home when dismissed", async () => {
  open("/track");
  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByRole("link", { name: "Sign up" })).toHaveAttribute(
    "href",
    expect.stringContaining("returnTo=%2Ftrack"),
  );
  await userEvent.click(
    within(dialog).getByRole("button", { name: "Not now" }),
  );
  expect(dialog).not.toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: "Home", hidden: true }),
  ).toBeInTheDocument();
});
it("preserves the protected intent through role selection", async () => {
  open("/access?returnTo=%2Fsos");
  expect(
    screen.getByRole("heading", { name: "Choose your role" }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("radio", { name: /Citizen/ }));
  await userEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(await screen.findByLabelText("Email")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute(
    "href",
    expect.stringContaining("returnTo=%2Fsos"),
  );
});
it("uses Firebase email sign-in with the entered credentials", async () => {
  open("/login");
  await userEvent.type(screen.getByLabelText("Email"), "citizen@example.test");
  await userEvent.type(
    screen.getByLabelText("Password", { exact: true }),
    "A-test-passphrase",
  );
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(api.emailSignIn).toHaveBeenCalledWith(
    "citizen@example.test",
    "A-test-passphrase",
  );
});
it("does not create an account when passwords differ", async () => {
  open("/signup");
  await userEvent.type(screen.getByLabelText("Email"), "citizen@example.test");
  await userEvent.type(
    screen.getByLabelText("Password", { exact: true }),
    "A-test-passphrase",
  );
  await userEvent.type(
    screen.getByLabelText("Confirm password"),
    "Different-passphrase",
  );
  await userEvent.click(screen.getByRole("button", { name: "Create account" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Passwords do not match");
  expect(api.emailSignUp).not.toHaveBeenCalled();
});
it("collects Citizen IC without inheriting a sample profile or storing it locally", async () => {
  api.observeIdentity.mockImplementation((next) => {
    next({
      uid: "uid-1",
      email: "person@example.test",
      displayName: "",
      emailVerified: true,
      providerData: [],
    });
    return () => {};
  });
  const spy = vi.spyOn(Storage.prototype, "setItem");
  open("/account");
  expect(await screen.findByLabelText("IC number")).toHaveValue("");
  expect(screen.getByLabelText("Full name")).toHaveValue("");
  expect(screen.getByLabelText("Contact phone number")).toHaveValue("");
  expect(screen.queryByText(/Unverified/)).not.toBeInTheDocument();
  expect(spy).not.toHaveBeenCalled();
  spy.mockRestore();
});

it("uses Firebase password recovery without exposing the account existence", async () => {
  open("/reset-password");
  await userEvent.type(screen.getByLabelText("Email"), "citizen@example.test");
  await userEvent.click(
    screen.getByRole("button", { name: "Send reset link" }),
  );
  expect(api.resetPassword).toHaveBeenCalledWith("citizen@example.test");
  expect(await screen.findByRole("status")).toHaveTextContent(
    "If an account is eligible",
  );
});
it("requires email verification before collecting profile information", async () => {
  api.observeIdentity.mockImplementation((next) => {
    next({
      uid: "new-user",
      email: "person@example.test",
      emailVerified: false,
      providerData: [{ providerId: "password" }],
    });
    return () => {};
  });
  open("/account");
  expect(
    await screen.findByRole("heading", { name: "Verify your email" }),
  ).toBeInTheDocument();
  expect(screen.queryByLabelText("IC number")).not.toBeInTheDocument();
  await userEvent.click(
    screen.getByRole("button", { name: "Resend verification email" }),
  );
  expect(api.sendVerification).toHaveBeenCalledOnce();
});
it("does not report an unconnected profile as saved", async () => {
  api.observeIdentity.mockImplementation((next) => {
    next({
      uid: "uid-1",
      email: "person@example.test",
      displayName: "",
      emailVerified: true,
      providerData: [],
    });
    return () => {};
  });
  open("/account");
  await userEvent.type(
    await screen.findByLabelText("Full name"),
    "Simulated Citizen",
  );
  await userEvent.type(
    screen.getByLabelText("Contact phone number"),
    "+60000000000",
  );
  await userEvent.type(screen.getByLabelText("IC number"), "SIMULATED-IC");
  await userEvent.click(
    screen.getByRole("button", { name: "Save and continue" }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "have not been stored",
  );
  expect(screen.queryByText("Your profile was saved.")).not.toBeInTheDocument();
});

it("refreshes verified Firebase identity before showing the IC form", async () => {
  api.observeIdentity.mockImplementation((next) => {
    next({
      uid: "new-user",
      email: "person@example.test",
      emailVerified: false,
      providerData: [{ providerId: "password" }],
    });
    return () => {};
  });
  api.refreshIdentity.mockResolvedValue({
    uid: "new-user",
    email: "person@example.test",
    emailVerified: true,
    providerData: [{ providerId: "password" }],
  });
  open("/account");
  await userEvent.click(
    await screen.findByRole("button", { name: "I have verified my email" }),
  );
  expect(await screen.findByLabelText("IC number")).toBeInTheDocument();
});
it.each([
  ["/sos", "Request rescue"],
  ["/track", "Track"],
])(
  "opens %s for a signed-in Citizen without phone verification",
  async (path, heading) => {
    api.observeIdentity.mockImplementation((next) => {
      next({
        uid: "uid-1",
        email: "person@example.test",
        displayName: "",
        emailVerified: true,
        providerData: [],
      });
      return () => {};
    });
    open(path);
    expect(
      await screen.findByRole("heading", { name: heading }, { timeout: 10000 }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Request received")).not.toBeInTheDocument();
  },
);
it("continues from the saved Citizen profile to the requested screen", async () => {
  api.observeIdentity.mockImplementation((next) => {
    next({
      uid: "uid-1",
      email: "person@example.test",
      displayName: "",
      emailVerified: true,
      providerData: [],
    });
    return () => {};
  });
  const load = vi.spyOn(onboardingService, "load").mockResolvedValue({
    fullName: "Citizen Example",
    phone: "+60000000000",
    icNumber: "EXAMPLE",
  });
  try {
    open("/account?returnTo=%2Fsos");
    expect(
      screen.queryByRole("heading", { name: "Profile saved" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/phone number remains unverified/i),
    ).not.toBeInTheDocument();

    expect(
      await screen.findByRole("heading", { name: "Request rescue" }),
    ).toBeInTheDocument();
  } finally {
    load.mockRestore();
  }
});
it("collects Volunteer IC and actual document selections without granting mission access", async () => {
  api.observeIdentity.mockImplementation((next) => {
    next({
      uid: "uid-1",
      email: "person@example.test",
      emailVerified: true,
      providerData: [],
    });
    return () => {};
  });
  open("/volunteer/apply");
  expect(await screen.findByLabelText("IC number")).toHaveValue("");
  expect(screen.getByLabelText("Identity document")).toHaveAttribute(
    "type",
    "file",
  );
  expect(
    screen.getByLabelText("Volunteer / rescue certification"),
  ).toBeRequired();
  expect(
    screen.getByText("Approval is required before accessing missions."),
  ).toBeInTheDocument();
});

it("keeps pending blocked then opens Home immediately when approval is refreshed", async () => {
  api.observeIdentity.mockImplementation((next) => {
    next({
      uid: "uid-volunteer",
      email: "volunteer@example.test",
      emailVerified: true,
      providerData: [],
    });
    return () => {};
  });
  const application = {
    fullName: "Volunteer Example",
    phone: "+60000000000",
    icNumber: "EXAMPLE",
  };
  const load = vi
    .spyOn(onboardingService, "load")
    .mockResolvedValueOnce({ ...application, status: "pending" })
    .mockResolvedValue({
      ...application,
      status: "approved",
      volunteerId: "V-EXAMPLE",
      volunteerCode: "1024",
    });
  const access = vi
    .spyOn(registration, "hasVolunteerWorkspaceAccess")
    .mockResolvedValue(true);
  try {
    open("/volunteer/application-status");
    const progress = await screen.findByRole(
      "region",
      { name: "Application progress" },
      { timeout: 10000 },
    );
    expect(
      within(progress).getByText("Awaiting Admin review"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Continue to Volunteer Home" }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Refresh status" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Volunteer Home" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Application progress" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Volunteer ID: 1024")).not.toBeInTheDocument();
  } finally {
    load.mockRestore();
    access.mockRestore();
  }
});

it.each(["Google", "email/password"])(
  "opens Home on first and later approved %s sign-ins without acknowledgement",
  async (method) => {
    const identity = {
      uid: "uid-volunteer",
      email: "volunteer@example.test",
      emailVerified: true,
      providerData: [
        { providerId: method === "Google" ? "google.com" : "password" },
      ],
    };
    let observe: (value: typeof identity | null) => void = () => {};
    api.observeIdentity.mockImplementation((next) => {
      observe = next;
      next(null);
      return () => {};
    });
    const signIn = vi
      .spyOn(api, method === "Google" ? "googleSignIn" : "emailSignIn")
      .mockImplementation(async () => observe(identity));
    const acknowledged = false;
    const load = vi
      .spyOn(onboardingService, "load")
      .mockImplementation(async () => ({
        fullName: "Volunteer Example",
        phone: "+60000000000",
        icNumber: "EXAMPLE",
        status: "approved",
        volunteerCode: "1024",
        approvalAcknowledged: acknowledged,
      }));
    const access = vi
      .spyOn(registration, "hasVolunteerWorkspaceAccess")
      .mockResolvedValue(true);
    const save = vi
      .spyOn(registration, "acknowledgeVolunteerApproval")
      .mockRejectedValue(
        new Error("Legacy acknowledgement must not be needed"),
      );
    // Handles submit Login for this feature.
    async function submitLogin() {
      if (method === "Google") {
        await userEvent.click(
          screen.getByRole("button", { name: "Continue with Google" }),
        );
      } else {
        await userEvent.type(screen.getByLabelText("Email"), identity.email);
        await userEvent.type(
          screen.getByLabelText("Password", { exact: true }),
          "A-test-passphrase",
        );
        await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
      }
    }
    try {
      const first = open("/volunteer/login");
      await submitLogin();
      expect(
        await screen.findByRole("heading", { name: "Volunteer Home" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "Application approved" }),
      ).not.toBeInTheDocument();
      expect(screen.queryByText("Volunteer ID: 1024")).not.toBeInTheDocument();
      expect(save).not.toHaveBeenCalled();
      first.unmount();

      open("/volunteer/login");
      await submitLogin();
      expect(
        await screen.findByRole("heading", { name: "Volunteer Home" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "Application approved" }),
      ).not.toBeInTheDocument();
      expect(save).not.toHaveBeenCalled();
      await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
      await userEvent.click(
        await screen.findByRole("link", { name: "Application & credentials" }),
      );
      expect(
        await screen.findByRole("heading", { name: "Volunteer Home" }),
      ).toBeInTheDocument();
      expect(screen.queryByText("Volunteer ID: 1024")).not.toBeInTheDocument();
    } finally {
      signIn.mockReset();
      load.mockRestore();
      access.mockRestore();
      save.mockRestore();
    }
  },
  20000,
);

it.each(["/access", "/login", "/signup", "/track", "/sos"])(
  "omits the skip-login shortcut on %s",
  (path) => {
    open(path);
    expect(
      screen.queryByRole("link", { name: /Skip login/i }),
    ).not.toBeInTheDocument();
  },
);

it("opens the direct development preview without creating a Firebase session", async () => {
  open("/dev/preview");
  // This route loads the preview module lazily; allow cold compilation on Windows.
  expect(
    await screen.findByRole(
      "heading",
      { name: "Screen previews" },
      { timeout: 10000 },
    ),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("link", { name: "Citizen profile" }));
  expect(await screen.findByLabelText("IC number")).toHaveValue("");
  expect(api.googleSignIn).not.toHaveBeenCalled();
}, 20000);

it("uses contact saved in the Citizen profile preview without saving IC or creating an identity", async () => {
  open("/dev/preview/profile");
  await userEvent.type(
    await screen.findByLabelText("Full name"),
    "Profile Contact Example",
  );
  await userEvent.type(
    screen.getByLabelText("Contact phone number"),
    "+60000000000",
  );
  await userEvent.type(screen.getByLabelText("IC number"), "PREVIEW-ID-ONLY");
  await userEvent.click(
    screen.getByRole("button", { name: "Save and continue" }),
  );
  expect(
    await screen.findByRole("heading", { name: "Profile saved" }),
  ).toBeInTheDocument();
  expect(
    screen.getByText("Preview only · no account changes"),
  ).toBeInTheDocument();
  await userEvent.click(
    screen.getByRole("link", { name: "Continue to SOS preview" }),
  );
  expect(
    await screen.findByText("Profile Contact Example"),
  ).toBeInTheDocument();
  expect(screen.getByText("+60000000000")).toBeInTheDocument();
  expect(screen.queryByDisplayValue("PREVIEW-ID-ONLY")).not.toBeInTheDocument();
  expect(api.googleSignIn).not.toHaveBeenCalled();
});

it("opens the alarm as a guest without asking for sign-in or playing audio", async () => {
  open("/alarm");
  expect(
    await screen.findByRole("heading", { name: "Emergency alarm" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Sound alarm" }),
  ).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(api.googleSignIn).not.toHaveBeenCalled();
});

it("preserves Profile through guest role selection", async () => {
  open("/profile");
  expect(
    await screen.findByRole("heading", { name: "Choose your role" }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(await screen.findByLabelText("Email")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute(
    "href",
    expect.stringContaining("returnTo=%2Fprofile"),
  );
});

it("keeps Volunteer navigation on Preparedness without an Emergency contacts link", async () => {
  open("/volunteer/preparedness");
  expect(
    await screen.findByRole("heading", { name: "Preparedness" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("navigation", { name: "Volunteer navigation" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("link", { name: "Emergency contacts" }),
  ).not.toBeInTheDocument();
});

it.each([
  ["pending", "Application submitted"],
  ["rejected", "Application not approved"],
])("keeps %s Volunteers out of Home after sign-in", async (status, heading) => {
  api.observeIdentity.mockImplementation((next) => {
    next({
      uid: "uid-volunteer",
      email: "volunteer@example.test",
      emailVerified: true,
      providerData: [],
    });
    return () => {};
  });
  const load = vi.spyOn(onboardingService, "load").mockResolvedValue({
    fullName: "Volunteer Example",
    phone: "+60000000000",
    icNumber: "EXAMPLE",
    status,
  });
  try {
    open("/volunteer/login");
    expect(
      await screen.findByRole("heading", { name: heading }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Volunteer Home" }),
    ).not.toBeInTheDocument();
  } finally {
    load.mockRestore();
  }
});
it("shows a recoverable error rather than Home when application loading fails", async () => {
  api.observeIdentity.mockImplementation((next) => {
    next({
      uid: "uid-volunteer",
      email: "volunteer@example.test",
      emailVerified: true,
      providerData: [],
    });
    return () => {};
  });
  const load = vi
    .spyOn(onboardingService, "load")
    .mockRejectedValue(new Error("Read failed"));
  try {
    open("/volunteer/login");
    expect(
      await screen.findByRole("button", { name: "Retry loading" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Volunteer Home" }),
    ).not.toBeInTheDocument();
  } finally {
    load.mockRestore();
  }
});
it.each([
  ["/volunteer/missions", "Missions"],
  ["https://example.test/steal", "Volunteer Home"],
])(
  "preserves only safe approved Volunteer destination %s",
  async (intent, heading) => {
    api.observeIdentity.mockImplementation((next) => {
      next({
        uid: "uid-volunteer",
        email: "volunteer@example.test",
        emailVerified: true,
        providerData: [],
      });
      return () => {};
    });
    const load = vi.spyOn(onboardingService, "load").mockResolvedValue({
      fullName: "Volunteer Example",
      phone: "+60000000000",
      icNumber: "EXAMPLE",
      status: "approved",
      approvalAcknowledged: false,
    });
    const access = vi
      .spyOn(registration, "hasVolunteerWorkspaceAccess")
      .mockResolvedValue(true);
    try {
      open("/volunteer/login?returnTo=" + encodeURIComponent(intent));
      expect(
        await screen.findByRole("heading", { name: heading }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "Application approved" }),
      ).not.toBeInTheDocument();
    } finally {
      load.mockRestore();
      access.mockRestore();
    }
  },
);
