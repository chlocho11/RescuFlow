import { Navigate,Route,Routes } from "react-router";
import { lazy, Suspense } from "react";
import { MapView } from "../components/maps/MapView";
import { Empty } from "../components/ui";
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
import { MissionDetail } from "../pages/volunteer/MissionDetail";
import { Missions } from "../pages/volunteer/Missions";
import { VolunteerHome } from "../pages/volunteer/VolunteerHome";
import { VolunteerMore } from "../pages/volunteer/VolunteerMore";
import { Protected } from "./Protected";
import { GoogleProvider } from "./GoogleProvider";
import { UserShell } from "./layouts/UserShell";

const SosForm = lazy(() => import("../pages/citizen/SosForm").then(module => ({ default: module.SosForm })));
const AccountPage = lazy(() => import("../pages/auth/Account").then(module => ({ default: module.Account })));
function Account({ volunteer = false }: { volunteer?: boolean }) {
  return <Suspense fallback={<p role="status">Loading registration…</p>}><AccountPage volunteer={volunteer} /></Suspense>;
}
const Track = lazy(() => import("../pages/citizen/Track").then(module => ({ default: module.Track })));
const DevelopmentPreview = import.meta.env.DEV ? lazy(() => import("../dev/DevelopmentPreview")) : null;

const PhoneAuthTest = import.meta.env.DEV
  ? lazy(() => import("../pages/auth/PhoneAuthTest").then((module) => ({ default: module.PhoneAuthTest })))
  : null;













export default function UserApp() {
  return (
    <GoogleProvider>
      <Routes>
        {DevelopmentPreview && <Route path="/dev/preview/:screen?" element={<Suspense fallback={<p role="status">Loading preview…</p>}><DevelopmentPreview /></Suspense>} />}
        {PhoneAuthTest && <Route path="/dev/phone-auth" element={
          <Suspense fallback={<p role="status">Loading authentication test…</p>}><PhoneAuthTest /></Suspense>
        } />}
        <Route path="access" element={<ChooseRole />} />
        <Route path="login" element={<Auth />} />
        <Route path="signup" element={<Auth key="signup" />} />
        <Route path="reset-password" element={<Auth key="reset" />} />
        <Route path="account" element={<Account key="citizen-onboarding" />} />
        <Route path="profile" element={<Account key="citizen-onboarding" />} />
        <Route path="volunteer/login" element={<Auth volunteer />} />
        <Route path="volunteer/signup" element={<Auth key="volunteer-signup" volunteer />} />
        <Route path="volunteer/reset-password" element={<Auth key="volunteer-reset" volunteer />} />
        <Route path="volunteer/account" element={<Account key="volunteer-onboarding" volunteer />} />
        <Route path="volunteer/profile" element={<Account key="volunteer-onboarding" volunteer />} />
        <Route path="volunteer/apply" element={<Account key="volunteer-onboarding" volunteer />} />
        <Route element={<UserShell />}>
          <Route index element={<CitizenHome />} />
          <Route path="map" element={<MapView />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="alerts/:id" element={<AlertDetail />} />
          <Route path="preparedness" element={<Preparedness />} />
          <Route path="contacts" element={<Contacts />} />
          <Route path="alarm" element={<EmergencyAlarm />} />
          <Route path="about" element={<About />} />
          <Route path="settings" element={<Settings />} />
          <Route element={<Protected />}>
            <Route path="sos" element={<Suspense fallback={<p role="status">Loading request form…</p>}><SosForm /></Suspense>} />
            <Route path="track" element={<Suspense fallback={<p role="status">Loading requests…</p>}><Track /></Suspense>} />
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
          <Route element={<Protected volunteer />}>
            <Route path="application-status" element={<Account volunteer />} />
            <Route path="settings" element={<Settings />} />
            <Route path="more" element={<VolunteerMore />} />
            <Route element={<Protected volunteer operational />}>
              <Route path="home" element={<VolunteerHome />} />
              <Route path="missions" element={<Missions />} />
              <Route path="missions/:id" element={<MissionDetail />} />
              <Route path="map" element={<MapView role="volunteer" />} />
              <Route path="activity" element={<Missions activity />} />
              <Route path="chat/:id" element={<Chat role="volunteer" />} />
            </Route>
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
