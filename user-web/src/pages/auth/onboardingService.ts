// Logic and data helpers for onboarding Service.
import { auth } from "../../lib/firebase";
import { firebaseAccessToken } from "../../lib/firebaseAccess";
import { supabase } from "../../lib/supabase";
export type OnboardingInput = {
  fullName: string;
  phone: string;
  icNumber: string;
  contactEmail: string;
  organisation?: string;
  identityDocument?: File;
  certificate?: File;
};
export type RegistrationRecord = {
  fullName: string;
  phone: string;
  icNumber: string;
  contactEmail?: string;
  organisation?: string;
  status?: string;
  reviewReason?: string;
  volunteerId?: string;
  volunteerCode?: string;
  approvalAcknowledged?: boolean;
};
export interface OnboardingService {
  submit(
    uid: string,
    role: "citizen" | "volunteer",
    input: OnboardingInput,
    progress?: (uploaded: number) => void,
  ): Promise<void>;
  load?(
    uid: string,
    role: "citizen" | "volunteer",
  ): Promise<RegistrationRecord | null>;
}
// Handles require Owner for this feature.
function requireOwner(uid: string) {
  if (
    !auth.currentUser ||
    auth.currentUser.uid !== uid ||
    !auth.currentUser.emailVerified
  )
    throw new Error(
      "Sign in and verify your email before saving your details.",
    );
}
// Handles connect for this feature.
async function connect(uid: string) {
  requireOwner(uid);
  await firebaseAccessToken();
  requireOwner(uid);
}
// Handles command for this feature.
async function command(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("registration", {
    body,
  });
  if (error) {
    if (error.context instanceof Response) {
      const details = await error.context.json().catch(() => ({}));
      if (
        [400, 409, 412, 413].includes(error.context.status) &&
        typeof details.error === "string"
      )
        throw new Error(details.error);
    }
    throw new Error(
      "Registration could not be confirmed. Reload your status before retrying.",
    );
  }
  if (data?.saved !== true && data?.discarded !== true)
    throw new Error(
      "Registration could not be confirmed. Please reload your status.",
    );
}
// Handles onboarding Service for this feature.
export const onboardingService: OnboardingService = {
  async load(uid, role) {
    await connect(uid);
    const volunteer = role === "volunteer";
    const { data, error } = await supabase
      .from(volunteer ? "volunteer_applications" : "citizen_profiles")
      .select(
        volunteer
          ? "uid:firebase_uid,profile:profile_data,status:application_status,approval_acknowledged_at"
          : "uid:firebase_uid,profile:profile_data",
      )
      .eq("firebase_uid", uid)
      .maybeSingle();
    requireOwner(uid);
    if (error)
      throw new Error(
        "Your saved registration could not be loaded. Please retry.",
      );
    if (!data) return null;
    const row = data as unknown as {
      uid: string;
      profile: Record<string, unknown>;
      status?: string;
      approval_acknowledged_at?: string | null;
    };
    const profile = row.profile;
    if (
      row.uid !== uid ||
      profile.uid !== uid ||
      profile.schemaVersion !== 1 ||
      typeof profile.fullName !== "string" ||
      typeof profile.phone !== "string" ||
      typeof profile.icNumber !== "string"
    )
      throw new Error(
        "Your saved registration could not be read. Please contact support.",
      );
    return {
      fullName: profile.fullName,
      phone: profile.phone,
      icNumber: profile.icNumber,
      ...(volunteer
        ? {
            contactEmail:
              typeof profile.contactEmail === "string"
                ? profile.contactEmail
                : "",
            organisation:
              typeof profile.organisation === "string"
                ? profile.organisation
                : "",
            status: row.status,
            approvalAcknowledged: !!row.approval_acknowledged_at,
            reviewReason:
              typeof profile.reviewReason === "string"
                ? profile.reviewReason
                : undefined,
            volunteerId:
              typeof profile.volunteerId === "string"
                ? profile.volunteerId
                : undefined,
            volunteerCode:
              typeof profile.volunteerCode === "string" &&
              /^\d{4}$/.test(profile.volunteerCode)
                ? profile.volunteerCode
                : undefined,
          }
        : {}),
    };
  },
  async submit(uid, role, input, progress) {
    await connect(uid);
    const basic = {
      fullName: input.fullName,
      phone: input.phone,
      icNumber: input.icNumber,
    };
    if (role === "citizen") {
      await command({ action: "citizen", ...basic, expectedUid: uid });
      requireOwner(uid);
      return;
    }
    const files = [input.identityDocument, input.certificate];
    for (const file of files) {
      if (
        !file ||
        file.size === 0 ||
        file.size > 5242880 ||
        !["application/pdf", "image/jpeg", "image/png"].includes(file.type)
      )
        throw new Error(
          "Choose a PDF, JPEG or PNG for both documents, up to 5 MB each.",
        );
    }
    const attemptId = crypto.randomUUID();
    const paths = ["identity", "certificate"].map(
      (kind) => `${uid}/${attemptId}/${kind}`,
    );
    try {
      let completed = 0;
      const uploaded = await Promise.allSettled(
        paths.map(async (path, index) => {
          const result = await supabase.storage
            .from("registration-staging")
            .upload(path, files[index]!, {
              contentType: files[index]!.type,
              upsert: false,
            });
          if (!result.error) progress?.(++completed);
          return result;
        }),
      );
      if (
        uploaded.some(
          (result) => result.status === "rejected" || result.value.error,
        )
      )
        throw new Error(
          "Documents could not be uploaded. Please retry both files.",
        );
      requireOwner(uid);
      await command({
        action: "volunteer",
        ...basic,
        expectedUid: uid,
        contactEmail: input.contactEmail,
        organisation: input.organisation || "",
        attemptId,
      });
      requireOwner(uid);
    } catch (error) {
      if (auth.currentUser?.uid === uid) {
        await command({ action: "discard", expectedUid: uid, attemptId }).catch(
          () => {},
        );
        await supabase.storage
          .from("registration-staging")
          .remove(paths)
          .catch(() => {});
      }
      throw error;
    }
  },
};

// Handles read Volunteer Application Status for this feature.
export async function readVolunteerApplicationStatus(
  uid: string,
  signal: AbortSignal,
): Promise<string | null> {
  await connect(uid);
  const { data, error } = await supabase
    .from("volunteer_applications")
    .select("status:application_status")
    .eq("firebase_uid", uid)
    .abortSignal(signal)
    .maybeSingle();
  requireOwner(uid);
  if (error) throw error;
  return typeof data?.status === "string" ? data.status : null;
}

// Handles has Volunteer Workspace Access for this feature.
export async function hasVolunteerWorkspaceAccess(
  uid: string,
  signal: AbortSignal,
) {
  return (await readVolunteerApplicationStatus(uid, signal)) === "approved";
}

// Handles acknowledge Volunteer Approval for this feature.
export async function acknowledgeVolunteerApproval(uid: string) {
  await connect(uid);
  const { error } = await supabase.rpc("acknowledge_volunteer_approval", {
    p_expected_uid: uid,
  });
  requireOwner(uid);
  if (error) throw error;
}
