import {
Link,
Navigate,
Route,
Routes
} from "react-router";
import { Provider } from "../../../user-web/src/app/Provider";
import {
Empty
} from "../../../user-web/src/components/ui";
import { AlertDetail } from "../../../user-web/src/pages/citizen/AlertDetail";
import { Chat } from "../../../user-web/src/pages/common/Chat";
import { AdminActivity } from "../pages/AdminActivity";
import { AdminAlerts } from "../pages/AdminAlerts";
import { AdminEntry } from "../pages/AdminEntry";
import { AdminSettings } from "../pages/AdminSettings";
import { LiveOperations } from "../pages/LiveOperations";
import { LiveSos } from "../pages/LiveSos";
import { Overview } from "../pages/Overview";
import { Requests } from "../pages/Requests";
import { SosReview } from "../pages/SosReview";
import { SourceDetail } from "../pages/SourceDetail";
import { Sources } from "../pages/Sources";
import { VolunteerReview } from "../pages/VolunteerReview";
import { Volunteers } from "../pages/Volunteers";
import { AdminShell } from "./layouts/AdminShell";

export default function AdminApp() {
  return (
    <Provider>
      <Routes>
        <Route path="login" element={<AdminEntry />} />
        <Route path="sos" element={<LiveSos />} />
        <Route path="sos/:id" element={<LiveSos />} />
        <Route element={<AdminShell />}>
          <Route index element={<Navigate to="operations" replace />} />
          <Route path="overview" element={<Overview />} />
          <Route path="operations" element={<LiveOperations />} />
          <Route path="missions" element={<Requests missions />} />
          <Route path="missions/:id" element={<SosReview mission />} />
          <Route path="volunteers" element={<Volunteers />} />
          <Route path="volunteers/:id" element={<VolunteerReview />} />
          <Route path="alerts" element={<AdminAlerts />} />
          <Route path="alerts/:id" element={<div className="admin-alert-detail"><AlertDetail admin /></div>} />
          <Route path="sources" element={<Sources />} />
          <Route path="sources/:id" element={<SourceDetail />} />
          <Route path="activity" element={<AdminActivity />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="chat/:id" element={<div className="admin-chat-record"><Chat role="admin" /></div>} />
          <Route
            path="*"
            element={
              <Empty title="Page not found">
                <Link to="/operations">Open Live Operations</Link>
              </Empty>
            }
          />
        </Route>
      </Routes>
    </Provider>
  );
}
