import { useEffect, useState } from "react";
import { supabase } from "../../../user-web/src/lib/supabase";

/** Reviewer-only projection; unavailable until the trusted RPC is deployed. */
export function useMissionVolunteerNames(references: string[]) {
  const key = JSON.stringify([...new Set(references)].sort());
  const [result, setResult] = useState<{ key: string; names: Record<string, string> }>({ key: "", names: {} });
  useEffect(() => {
    const ids = JSON.parse(key) as string[];
    if (!ids.length || ids.length > 100) { setResult({ key, names: {} }); return; }
    const controller = new AbortController();
    void supabase.rpc("admin_mission_volunteer_names", { p_references: ids }).abortSignal(controller.signal).then(({ data, error }) => {
      if (controller.signal.aborted) return;
      const names: Record<string, string> = {};
      if (!error && Array.isArray(data)) for (const row of data) {
        if (typeof row.reference === "string" && ids.includes(row.reference) && typeof row.volunteer_name === "string" && row.volunteer_name.trim()) names[row.reference] = row.volunteer_name.trim();
      }
      setResult({ key, names });
    }, () => { if (!controller.signal.aborted) setResult({ key, names: {} }); });
    return () => controller.abort();
  }, [key]);
  return result.key === key ? result.names : {};
}
