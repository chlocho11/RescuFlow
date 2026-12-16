// Logic and data helpers for onboarding Firebase.
import { doc, getDocFromServer } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { deleteObject, ref, uploadBytes } from "firebase/storage";
import { auth } from "../../lib/firebase";
import { db, functions, storage } from "../../lib/registrationFirebase";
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
};
export interface OnboardingService {
  submit(
    uid: string,
    role: "citizen" | "volunteer",
    input: OnboardingInput,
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
// Handles message for this feature.
function message(error: unknown) {
  const code =
    error && typeof error === "object" && "code" in error ? error.code : "";
  if (code === "functions/already-exists")
    return "An application already exists. Reload this page to view its status.";
  if (code === "functions/aborted")
    return "A submission is already processing. Wait briefly, then reload to check its status.";
  if (
    code === "functions/invalid-argument" ||
    code === "functions/failed-precondition"
  )
    return error instanceof Error
      ? error.message
      : "Check your details and documents.";
  return "Unable to save registration. Check your connection and try again. No success has been confirmed.";
}
// Handles onboarding Service for this feature.
export const onboardingService: OnboardingService = {
  async load(uid, role) {
    requireOwner(uid);
    const snapshot = await getDocFromServer(
      doc(
        db,
        role === "citizen" ? "citizenProfiles" : "volunteerApplications",
        uid,
      ),
    );
    requireOwner(uid);
    if (!snapshot.exists()) return null;
    const data = snapshot.data();
    if (
      data.uid !== uid ||
      data.schemaVersion !== 1 ||
      typeof data.fullName !== "string" ||
      typeof data.phone !== "string" ||
      typeof data.icNumber !== "string"
    )
      throw new Error(
        "Your saved registration could not be read. Please contact support.",
      );
    return {
      fullName: data.fullName,
      phone: data.phone,
      icNumber: data.icNumber,
      ...(role === "volunteer"
        ? {
            contactEmail: data.contactEmail,
            organisation: data.organisation,
            status: data.status,
            reviewReason: data.reviewReason,
            volunteerId: data.volunteerId,
          }
        : {}),
    };
  },
  async submit(uid, role, input) {
    requireOwner(uid);
    await auth.currentUser!.getIdToken(true);
    requireOwner(uid);
    const basic = {
      fullName: input.fullName,
      phone: input.phone,
      icNumber: input.icNumber,
    };
    if (role === "citizen") {
      try {
        await httpsCallable(
          functions,
          "submitCitizenProfile",
        )({ ...basic, expectedUid: uid });
        requireOwner(uid);
      } catch (error) {
        throw new Error(message(error));
      }
      return;
    }
    const files = [input.identityDocument, input.certificate];
    for (const file of files) {
      if (
        !file ||
        file.size === 0 ||
        file.size > 5 * 1024 * 1024 ||
        !["application/pdf", "image/jpeg", "image/png"].includes(file.type)
      )
        throw new Error(
          "Choose a PDF, JPEG or PNG for both documents, up to 5 MB each.",
        );
    }
    const attemptId = crypto.randomUUID();
    const paths = ["identity", "certificate"].map((kind) =>
      ref(storage, `volunteerDocuments/${uid}/${attemptId}/${kind}`),
    );
    try {
      // Await every upload before finalisation or cleanup; never leave a late upload racing cleanup.
      const results = await Promise.allSettled(
        paths.map((path, index) =>
          uploadBytes(path, files[index]!, { contentType: files[index]!.type }),
        ),
      );
      if (results.some((result) => result.status === "rejected"))
        throw new Error("Upload failed");
      requireOwner(uid);
      await httpsCallable(
        functions,
        "submitVolunteerApplication",
      )({
        ...basic,
        expectedUid: uid,
        contactEmail: input.contactEmail,
        organisation: input.organisation || "",
        attemptId,
      });
      requireOwner(uid);
    } catch (error) {
      if (auth.currentUser?.uid === uid) {
        await httpsCallable(
          functions,
          "discardVolunteerUploadAttempt",
        )({ expectedUid: uid, attemptId }).catch(() => {});
      }
      // Rules deny deleting submitted documents if finalisation succeeded but the response was lost.
      await Promise.allSettled(paths.map((path) => deleteObject(path)));
      throw new Error(message(error));
    }
  },
};
