// UI component for User App.
import { Link, Navigate, Route, Routes } from "react-router";
import { lazy, Suspense } from "react";
import { MapView } from "../components/maps/MapView";
import { Empty } from "../components/ui";
import { LocationLoading } from "../components/LocationLoading";
import { ChooseRole } from "../pages/auth/ChooseRole";
import { Auth } from "../pages/auth/Auth";
import { AlertDetail } from "../pages/citizen/AlertDetail";
import { Alerts } from "../pages/citizen/Alerts";
import { CitizenHome } from "../pages/citizen/CitizenHome";
import { Received } from "../pages/citizen/Received";
import { RequestDetail } from "../pages/citizen/RequestDetail";
import { About } from "../pages/common/About";
import { Chat } from "../pages/common/Chat";
import { EmergencyAlarm } from "../pages/common/EmergencyAlarm";
import { Contacts } from "../pages/common/Contacts";
import { Preparedness } from "../pages/common/Preparedness";
import { Settings } from "../pages/common/Settings";
import {
  LegacyMissionRedirect,
  LiveMissions,
} from "../pages/volunteer/LiveMissions";
import { VolunteerHome } from "../pages/volunteer/VolunteerHome";
import { VolunteerMap } from "../pages/volunteer/VolunteerMap";
import { HomeGuide } from "../features/guides/HomeGuide";
import { useSession } from "./context";
import { Protected } from "./Protected";
import { GoogleProvider } from "./GoogleProvider";
import { UserShell } from "./layouts/UserShell";

const SosForm = lazy(() =>
  import("../pages/citizen/SosForm").then((module) => ({
    default: module.SosForm,
  })),
);
const AccountPage = lazy(() =>
  import("../pages/auth/Account").then((module) => ({
    default: module.Account,
  })),
);
// Handles Account for this feature.
function Account({ volunteer = false }: { volunteer?: boolean }) {
  return (
    <Suspense
      fallback={<LocationLoading>Loading registration…</LocationLoading>}
    >
      <AccountPage volunteer={volunteer} />
    </Suspense>
  );
}
const Track = lazy(() =>
  import("../pages/citizen/Track").then((module) => ({
    default: module.Track,
  })),
);
const DevelopmentPreview = import.meta.env.DEV
  ? lazy(() => import("../dev/DevelopmentPreview"))
  : null;

const PhoneAuthTest = import.meta.env.DEV
  ? lazy(() =>
      import("../pages/auth/PhoneAuthTest").then((module) => ({
        default: module.PhoneAuthTest,
      })),
    )
  : null;

// Handles Guided Home for this feature.

function GuidedHome({ volunteer = false }: { volunteer?: boolean }) {
  const { session, authReady } = useSession();
  const role = volunteer
    ? "volunteer"
    : session?.role === "citizen"
      ? "citizen"
      : "guest";
  const guide = authReady !== false && (
    <HomeGuide
      key={role + (session?.uid ?? "")}
      role={role}
      uid={session?.uid}
    />
  );
  return (
    <>
      {!volunteer && session?.role === "volunteer" && (
        <section className="application-home-link">
          <Link to="/volunteer/application-status">
            View Volunteer application status
          </Link>
        </section>
      )}
      {volunteer ? (
        <>
          {guide}
          <VolunteerHome />
        </>
      ) : (
        <>
          <CitizenHome />
          {guide}
        </>
      )}
    </>
  );
}

export default function UserApp() {
  return (
    <GoogleProvider>
      <Routes>
        {DevelopmentPreview && (
          <Route
            path="/dev/preview/:screen?"
            element={
              <Suspense fallback={<p role="status">Loading preview…</p>}>
                <DevelopmentPreview />
              </Suspense>
            }
          />
        )}
        {PhoneAuthTest && (
          <Route
            path="/dev/phone-auth"
            element={
              <Suspense
                fallback={<p role="status">Loading authentication test…</p>}
              >
                <PhoneAuthTest />
              </Suspense>
            }
          />
        )}
        <Route path="access" element={<ChooseRole />} />
        <Route path="login" element={<Auth />} />
        <Route path="signup" element={<Auth key="signup" />} />
        <Route path="reset-password" element={<Auth key="reset" />} />
        <Route path="account" element={<Account key="citizen-onboarding" />} />
        <Route path="profile" element={<Account key="citizen-onboarding" />} />
        <Route path="volunteer/login" element={<Auth volunteer />} />
        <Route
          path="volunteer/signup"
          element={<Auth key="volunteer-signup" volunteer />}
        />
        <Route
          path="volunteer/reset-password"
          element={<Auth key="volunteer-reset" volunteer />}
        />
        <Route
          path="volunteer/account"
          element={<Account key="volunteer-onboarding" volunteer />}
        />
        <Route
          path="volunteer/profile"
          element={<Account key="volunteer-onboarding" volunteer />}
        />
        <Route
          path="volunteer/apply"
          element={<Account key="volunteer-onboarding" volunteer />}
        />
        <Route element={<UserShell />}>
          <Route index element={<GuidedHome />} />
          <Route path="map" element={<MapView />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="alerts/:id" element={<AlertDetail />} />
          <Route path="preparedness" element={<Preparedness />} />
          <Route path="contacts" element={<Contacts />} />
          <Route path="alarm" element={<EmergencyAlarm />} />
          <Route path="about" element={<About />} />
          <Route path="settings" element={<Settings />} />
          <Route element={<Protected />}>
            <Route
              path="sos"
              element={
                <Suspense
                  fallback={
                    <LocationLoading>Loading request form…</LocationLoading>
                  }
                >
                  <SosForm />
                </Suspense>
              }
            />
            <Route
              path="track"
              element={
                <Suspense
                  fallback={
                    <LocationLoading>Loading requests…</LocationLoading>
                  }
                >
                  <Track />
                </Suspense>
              }
            />
            <Route path="requests/:id" element={<RequestDetail />} />
            <Route path="requests/:id/received" element={<Received />} />
            <Route path="chat/:id" element={<Chat />} />
          </Route>
          <Route path="citizen/home" element={<Navigate to="/" replace />} />
          <Route path="citizen/*" element={<Navigate to="/" replace />} />
        </Route>
        <Route path="volunteer" element={<UserShell role="volunteer" />}>
          <Route path="alarm" element={<EmergencyAlarm />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="alerts/:id" element={<AlertDetail />} />
          <Route path="contacts" element={<Contacts />} />
          <Route path="preparedness" element={<Preparedness />} />
          <Route path="about" element={<About />} />
          <Route index element={<Navigate to="home" replace />} />
          <Route element={<Protected volunteer operational />}>
            <Route path="application-status" element={<Account volunteer />} />
            <Route path="settings" element={<Settings />} />
            <Route
              path="more"
              element={<Navigate to="/volunteer/settings" replace />}
            />
            <Route path="home" element={<GuidedHome volunteer />} />
            <Route path="missions" element={<LiveMissions />} />
            <Route path="missions/:id" element={<LegacyMissionRedirect />} />
            <Route path="map" element={<VolunteerMap />} />
            <Route
              path="activity"
              element={<LegacyMissionRedirect activity />}
            />
            <Route path="chat/:id" element={<Chat role="volunteer" />} />
          </Route>
        </Route>
        <Route element={<UserShell />}>
          <Route
            path="*"
            element={
              <Empty title="Page not found">
                <a href="/">Return Home</a>
              </Empty>
            }
          />
        </Route>
      </Routes>
    </GoogleProvider>
  );
}
