// UI component for Admin App.
import { Link, Navigate, Route, Routes } from "react-router";
import { lazy, Suspense } from "react";
import { AdminAlerts } from "../pages/AdminAlerts";
import { LiveSos } from "../pages/LiveSos";
import { LiveVolunteers } from "../pages/LiveVolunteers";
import { AdminShell } from "./layouts/AdminShell";
import { AdminMonitoring } from "../features/monitoring/AdminMonitoring";

const PanicReviewPreview = import.meta.env.DEV
  ? lazy(() => import("../dev/PanicReviewPreview"))
  : null;
const MonitoringPreview = import.meta.env.DEV
  ? lazy(() => import("../dev/MonitoringPreview"))
  : null;

const DashboardPreview = import.meta.env.DEV
  ? lazy(() => import("../dev/DashboardPreview"))
  : null;

export default function AdminApp() {
  return (
    <Routes>
      {MonitoringPreview && (
        <Route
          path="dev/monitoring"
          element={
            <Suspense fallback={<p>Loading preview…</p>}>
              <MonitoringPreview />
            </Suspense>
          }
        />
      )}
      {DashboardPreview && (
        <Route
          path="dev/overview"
          element={
            <Suspense fallback={<p>Loading overview…</p>}>
              <DashboardPreview />
            </Suspense>
          }
        />
      )}
      {PanicReviewPreview && (
        <Route
          path="dev/panic-review"
          element={
            <Suspense fallback={<p>Loading review…</p>}>
              <PanicReviewPreview />
            </Suspense>
          }
        />
      )}
      <Route element={<AdminShell />}>
        <Route index element={null} />
        <Route path="login" element={null} />
        <Route path="operations/:id?" element={<LiveSos mode="operations" />} />
        <Route path="sos/:id?" element={<LiveSos mode="queue" />} />
        <Route path="missions/:id?" element={<LiveSos mode="missions" />} />
        <Route path="volunteers/:id?" element={<LiveVolunteers />} />
        <Route path="alerts" element={<AdminAlerts />} />
        <Route path="monitoring" element={<AdminMonitoring />} />
        <Route path="overview" element={<LiveSos mode="dashboard" />} />
        <Route
          path="sources/*"
          element={<Navigate to="/monitoring" replace />}
        />
        <Route
          path="*"
          element={
            <div className="admin-content">
              <h1>Page not found</h1>
              <Link to="/operations">Open Live Dispatch</Link>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
