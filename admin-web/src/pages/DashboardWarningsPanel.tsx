import { useEffect, useState } from "react";
import { Link } from "react-router";
import { classifyRainfall, classifyWaterLevel, type CitizenMapRecord } from "../../../user-web/src/components/maps/citizenMapData";
import { useLocalFloodRisk } from "../../../user-web/src/features/flood-risk/useLocalFloodRisk";
import { formatAdminDateTime } from "./adminDateTime";
import { loadDashboardWarnings } from "./dashboardWarnings";

type Data = Awaited<ReturnType<typeof loadDashboardWarnings>>;

export function DashboardWarningsPanel({ revision, demo }: { revision: number; demo: boolean }) {
  const [data, setData] = useState<Data>();
  const [now, setNow] = useState(Date.now);
  const risk = useLocalFloodRisk("Subang Jaya", !demo);
  useEffect(() => { if (!demo && revision > 0) risk.reload(); }, [revision, demo, risk.reload]);
  useEffect(() => {
    if (demo) return;
    const controller = new AbortController();
    let pending = false;
    const refresh = () => {
      if (pending || controller.signal.aborted || document.hidden) return;
      pending = true;
      void loadDashboardWarnings(controller.signal).then((next) => {
        if (!controller.signal.aborted) { setNow(Date.now()); setData(next); }
      }).finally(() => { pending = false; });
    };
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    const resume = () => { setNow(Date.now()); refresh(); };
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    return () => { controller.abort(); window.clearInterval(timer); document.removeEventListener("visibilitychange", resume); window.removeEventListener("online", resume); };
  }, [revision, demo]);
  useEffect(() => {
    const next = [data?.waterValidUntil, data?.rainfallValidUntil].filter((at): at is number => typeof at === "number" && at > now).sort((a, b) => a - b)[0];
    if (!next) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.max(1, next - Date.now()));
    return () => window.clearTimeout(timer);
  }, [data, now]);

  const readings = (kind: "water" | "rainfall") => {
    const values = data?.[kind];
    const validUntil = kind === "water" ? data?.waterValidUntil : data?.rainfallValidUntil;
    if (!data && !demo) return <p className="overview-warning-empty">Loading observations…</p>;
    if (!values || !validUntil || validUntil <= now) return <p className="overview-warning-empty">Recent data unavailable.</p>;
    if (!values.length) return <p className="overview-warning-empty">No current warnings.</p>;
    const severity = (record: CitizenMapRecord) => kind === "water" ? classifyWaterLevel(record.waterLevel!.levelM!, record.waterLevel!.thresholds!) : classifyRainfall(record.rainfall!.oneHourMm!).toLowerCase();
    const sorted = [...values].sort((a, b) => Number(severity(b) === "danger") - Number(severity(a) === "danger"));
    return <><ul className="overview-warning-list">{sorted.slice(0, 2).map((record) => {
      const reading = kind === "water" ? record.waterLevel! : record.rainfall!;
      const value = kind === "water" ? `${record.waterLevel!.levelM!.toFixed(2)} m` : `${record.rainfall!.oneHourMm!.toFixed(1)} mm / hour`;
      const level = severity(record);
      return <li key={record.id}><div><strong>{record.title}</strong><small>JPS · {value} · {formatAdminDateTime(reading.observedAt!)} MYT</small></div><span className="overview-warning-badge" data-level={level}>{level}</span></li>;
    })}</ul>{sorted.length > 2 && <p className="overview-warning-empty">{sorted.length - 2} more in Monitoring data.</p>}</>;
  };
  const level = risk.data?.level;
  return <section className="overview-monitoring overview-warnings">
    <header><div><h2>Warnings</h2><p>Current flood-related warnings</p></div>{!demo && <Link to="/monitoring">View data</Link>}</header>
    <div className="overview-warning-group"><h3>Flood risk</h3>
      {risk.status === "loading" && !demo ? <p className="overview-warning-empty">Checking flood risk…</p> : risk.status !== "ready" || level === "unavailable" || demo ? <p className="overview-warning-empty">Flood-risk data unavailable.</p> : level === "high" || level === "moderate" ? <ul className="overview-warning-list"><li><div><strong>{level === "high" ? "High" : "Moderate"} flood risk · {risk.data!.area}</strong><small>Local flood risk · {risk.data?.observedAt ? `${formatAdminDateTime(risk.data.observedAt)} MYT` : "Observation time unavailable"}</small></div><span className="overview-warning-badge" data-level={level === "high" ? "danger" : "warning"}>{level}</span></li></ul> : <p className="overview-warning-empty">No current elevated risk.</p>}
    </div>
    <div className="overview-warning-group"><h3>Water level</h3>{readings("water")}</div>
    <div className="overview-warning-group"><h3>Rainfall</h3>{readings("rainfall")}</div>
  </section>;
}
