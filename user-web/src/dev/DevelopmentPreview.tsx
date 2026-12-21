// UI component for Development Preview.
import { FloodRiskPreview } from "./FloodRiskPreview";
import { VolunteerMissionsPreview } from "./VolunteerMissionsPreview";
import { VolunteerQuestionsPreview } from "./VolunteerQuestionsPreview";
import { MissionPreparationPreview } from "./MissionPreparationPreview";
import { NotificationsPreview } from "./NotificationsPreview";
import { HomeGuide } from "../features/guides/HomeGuide";
import { Settings } from "../pages/common/Settings";
import { VolunteerUpdates } from "../pages/volunteer/VolunteerUpdates";
import { HomePreview } from "./VolunteerHomePreview";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import type {
  ProfileContact,
  ProfileContactSource,
} from "../pages/common/profileContact";
import { Account } from "../pages/auth/Account";
import { SosForm } from "../pages/citizen/SosForm";
import type { SosInput } from "../pages/citizen/sosModel";
import type {
  SosReceipt,
  SosSubmissionService,
} from "../pages/citizen/sosService";
import { Track } from "../pages/citizen/Track";
import { canRequestCancellation } from "../pages/citizen/trackingData";
import type { TrackingSource } from "../pages/citizen/trackingData";
import {
  fromPreviewSubmission,
  previewTrackingRecords,
} from "./previewTracking";
import { BottomNavigation } from "../components/navigation/BottomNavigation";
import { Alerts } from "../pages/citizen/Alerts";
import { AlertDetail } from "../pages/citizen/AlertDetail";
import { createNotificationPreview } from "./previewNotifications";
export type PreviewSubmission = { input: SosInput; receipt: SosReceipt };
export default function DevelopmentPreview() {
  const { screen } = useParams();
  const [params] = useSearchParams();
  const [weatherExample] = useState(() => createNotificationPreview());
  const [notifications, setNotifications] = useState(() =>
    createNotificationPreview(true),
  );
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);
  const [submissions, setSubmissions] = useState<PreviewSubmission[]>([]);
  const [requests, setRequests] = useState(previewTrackingRecords);
  const [version, setVersion] = useState(0);
  const [citizenContact, setCitizenContact] = useState<ProfileContact>();
  const [volunteerContact, setVolunteerContact] = useState<ProfileContact>();
  const contactSource = useMemo<ProfileContactSource>(
    () => ({
      async read() {
        return citizenContact || null;
      },
    }),
    [citizenContact],
  );
  const receipts = useRef(new Map<string, SosReceipt>());
  const submissionService = useMemo<SosSubmissionService>(
    () => ({
      async submit(input, command) {
        if (command.signal.aborted) throw new Error("Preview cancelled");
        const prior = receipts.current.get(command.submissionKey);
        if (prior) return prior;
        const receipt = {
          reference: `PREVIEW-${receipts.current.size + 1}`,
          receivedAt: new Date().toISOString(),
        };
        receipts.current.set(command.submissionKey, receipt);
        setSubmissions((previous) => [{ input, receipt }, ...previous]);
        setRequests((previous) => [
          fromPreviewSubmission(input, receipt),
          ...previous,
        ]);
        return receipt;
      },
    }),
    [],
  );
  const dataSource = useMemo<TrackingSource>(
    () => ({
      async load() {
        return { status: "ready", records: requests };
      },
      async cancel(reference, context) {
        if (context.signal.aborted) throw new Error("Preview closed");
        const record = requests.find((item) => item.reference === reference);
        if (!record || !canRequestCancellation(record.status))
          throw new Error(
            "This request can no longer be cancelled before assignment.",
          );
        const updated = {
          ...record,
          status: "Cancelled" as const,
          history: [
            ...record.history,
            { label: "Cancelled", at: new Date().toISOString() },
          ],
        };
        setRequests((previous) =>
          previous.map((item) =>
            item.reference === reference ? updated : item,
          ),
        );
        return updated;
      },
    }),
    [requests],
  );
  if (screen === "volunteer-questions") return <VolunteerQuestionsPreview />;
  if (screen === "flood-risk") return <FloodRiskPreview />;
  if (screen === "notifications") return <NotificationsPreview />;
  if (screen === "mission-preparation") return <MissionPreparationPreview />;
  return (
    <div className="rf-preview-root">
      <aside className="rf-preview-notice">
        <span>Development preview · No real submissions</span>{" "}
        <Link to="/dev/preview">Screens</Link>
        <button
          type="button"
          onClick={() => {
            receipts.current.clear();
            setNotifications(createNotificationPreview(true));
            setSubmissions([]);
            setCitizenContact(undefined);
            setVolunteerContact(undefined);
            setRequests(previewTrackingRecords());
            setVersion((value) => value + 1);
          }}
        >
          Reset
        </button>
        <Link className="rf-preview-exit" to="/">
          Exit
        </Link>
      </aside>
      <div key={version}>
        {screen === "citizen-settings" || screen === "volunteer-settings" ? (
          <div className="rf-app">
            <main className="rf-main">
              <Settings
                previewRole={
                  screen === "volunteer-settings" ? "volunteer" : "citizen"
                }
              />
            </main>
          </div>
        ) : screen === "volunteer-alerts" ? (
          <div className="rf-app rf-volunteer">
            <Alerts
              preview
              dataSource={weatherExample}
              volunteerPreview={
                <VolunteerUpdates
                  preview={{
                    application: "approved",
                    missions: {
                      status: "ready",
                      available: true,
                      activeMission: {
                        reference: "DEMO-RESCUE",
                        title: "Flood evacuation",
                        area: "Subang Jaya",
                        people: 2,
                        status: "En route",
                        history: [],
                      },
                      dashboard: {
                        waiting: 1,
                        ongoing: 1,
                        completed: 0,
                        cases: [],
                      },
                    },
                  }}
                />
              }
            />
            <BottomNavigation volunteer preview />
          </div>
        ) : screen === "volunteer-missions" ? (
          <VolunteerMissionsPreview key={version} />
        ) : screen === "volunteer-home" || screen === "citizen-home" ? (
          <>
            <HomePreview
              volunteer={screen === "volunteer-home"}
              key={`${version}:${params.get("mission")}`}
              active={params.get("mission") !== "none"}
            />
            {params.get("guide") === "replay" && (
              <HomeGuide
                role={screen === "volunteer-home" ? "volunteer" : "citizen"}
                uid={`preview-${screen}`}
              />
            )}
          </>
        ) : screen === "profile" ? (
          <Account
            preview
            previewContact={citizenContact}
            onPreviewContactSave={setCitizenContact}
          />
        ) : screen === "volunteer-profile" ? (
          <Account
            preview
            volunteer
            previewContact={volunteerContact}
            onPreviewContactSave={setVolunteerContact}
          />
        ) : screen === "sos" || screen === "track" || screen === "alerts" ? (
          <div className="rf-app rf-citizen rf-preview-app">
            {screen === "alerts" ? (
              params.get("id") ? (
                <AlertDetail
                  preview
                  notificationId={params.get("id")!}
                  dataSource={notifications}
                />
              ) : (
                <Alerts preview dataSource={notifications} />
              )
            ) : screen === "sos" ? (
              <SosForm
                preview
                submissionService={submissionService}
                contactSource={contactSource}
              />
            ) : (
              <Track preview dataSource={dataSource} />
            )}
            <BottomNavigation preview />
          </div>
        ) : (
          <section className="access-page">
            <header>
              <h1>Screen previews</h1>
              <p>Browse without signing in. No account is created.</p>
            </header>
            <div className="access-form">
              <Link
                className="access-google"
                to="/dev/preview/volunteer-missions"
              >
                Volunteer mission workflow
              </Link>
              <Link className="access-google" to="/dev/preview/volunteer-home">
                Volunteer Home · active mission
              </Link>
              <Link
                className="access-google"
                to="/dev/preview/volunteer-home?mission=none"
              >
                Volunteer Home · available
              </Link>
              <Link className="access-google" to="/dev/preview/alerts">
                Notifications
              </Link>
              <Link className="access-google" to="/dev/preview/sos">
                SOS submission
              </Link>
              <Link className="access-google" to="/dev/preview/track">
                Rescue tracking
              </Link>
              <Link className="access-google" to="/dev/preview/profile">
                Citizen profile
              </Link>
              <Link
                className="access-google"
                to="/dev/preview/volunteer-profile"
              >
                Volunteer application
              </Link>
            </div>
            {!!submissions.length && (
              <p>
                {submissions.length} request preview(s) in memory. Leaving this
                preview resets them.
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
