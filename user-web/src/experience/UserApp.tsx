import { Navigate, Route, Routes } from "react-router";
import { Provider } from "./Provider";
import { UserShell } from "./Shell";
import { Auth, Protected } from "./Auth";
import {
  AlertDetail,
  Alerts,
  Received,
  RequestDetail,
  SosForm,
  Track,
} from "./Citizen";
import { CitizenHome } from "./CitizenHome";
import {
  About,
  Chat,
  Contacts,
  Preparedness,
  Profile,
  Settings,
} from "./Secondary";
import {
  ApplicationStatus,
  MissionDetail,
  Missions,
  VolunteerApplication,
  VolunteerHome,
  VolunteerMore,
} from "./Volunteer";
import { MapView } from "./MapView";
import { Empty } from "./ui";
import "./experience.css";
import "./ios.css";

export default function UserApp() {
  return (
    <Provider>
      <Routes>
        <Route element={<UserShell />}>
          <Route index element={<CitizenHome />} />
          <Route path="map" element={<MapView />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="alerts/:id" element={<AlertDetail />} />
          <Route path="login" element={<Auth />} />
          <Route path="preparedness" element={<Preparedness />} />
          <Route path="contacts" element={<Contacts />} />
          <Route path="about" element={<About />} />
          <Route path="settings" element={<Settings />} />
          <Route element={<Protected />}>
            <Route path="profile" element={<Profile />} />
            <Route path="sos" element={<SosForm />} />
            <Route path="track" element={<Track />} />
            <Route path="requests/:id" element={<RequestDetail />} />
            <Route path="requests/:id/received" element={<Received />} />
            <Route path="chat/:id" element={<Chat />} />
          </Route>
          <Route path="citizen/home" element={<Navigate to="/" replace />} />
          <Route path="citizen/*" element={<Navigate to="/" replace />} />
        </Route>
        <Route path="volunteer" element={<UserShell role="volunteer" />}>
          <Route index element={<Navigate to="home" replace />} />
          <Route path="login" element={<Auth volunteer />} />
          <Route element={<Protected volunteer />}>
            <Route path="apply" element={<VolunteerApplication />} />
            <Route path="application-status" element={<ApplicationStatus />} />
            <Route path="profile" element={<Profile volunteer />} />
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
    </Provider>
  );
}
