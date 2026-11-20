import { Link, Navigate, Route, Routes } from "react-router";
import { AdminAlerts } from "../pages/AdminAlerts";
import { LiveSos } from "../pages/LiveSos";
import { LiveVolunteers } from "../pages/LiveVolunteers";
import { AdminShell } from "./layouts/AdminShell";

export default function AdminApp() {
  return <Routes>
    <Route element={<AdminShell />}>
      <Route index element={null} />
      <Route path="login" element={null} />
      <Route path="operations/:id?" element={<LiveSos mode="operations" />} />
      <Route path="sos/:id?" element={<LiveSos mode="queue" />} />
      <Route path="missions/:id?" element={<LiveSos mode="missions" />} />
      <Route path="volunteers/:id?" element={<LiveVolunteers />} />
      <Route path="alerts" element={<AdminAlerts />} />
      <Route path="overview" element={<LiveSos mode="dashboard" />} />
      <Route path="sources/*" element={<Navigate to="/alerts" replace />} />
      <Route path="*" element={<div className="admin-content"><h1>Page not found</h1><Link to="/operations">Open Live Ops</Link></div>} />
    </Route>
  </Routes>;
}
