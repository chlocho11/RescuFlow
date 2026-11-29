import { useEffect, useState } from "react";
import { supabase } from "../../../../user-web/src/lib/supabase";
import { count, list, object, text } from "./assessmentData";

type Check = { status: "one" | "multiple" | "none" | "unavailable"; candidates: { name: string; distance_m: number }[] };
export function parseLandmarkCheck(value: unknown): Check {
  const row = object(value);
  const status = row.status;
  if (status !== "one" && status !== "multiple" && status !== "none" && status !== "unavailable") throw Error("Invalid landmark status");
  const candidates = list(row.candidates, entry => {
    const item = object(entry);
    const name = text(item.name, 200).trim();
    const distance_m = count(item.distance_m);
    if (!name || distance_m > 500) throw Error("Invalid nearby candidate");
    return { name, distance_m };
  });
  if (status === "one" ? candidates.length !== 1 : status === "multiple" ? candidates.length < 2 : candidates.length > 0) throw Error("Invalid candidate count");
  return { status, candidates };
}

export function LandmarkReview({ check }: { check: Check }) {
  const headings = { one: "Possible match", multiple: "Possible nearby matches", none: "Landmark unconfirmed", unavailable: "Landmark check unavailable" };
  return <section className="ai-landmark" aria-label="Nearby landmark check">
    <h3>{headings[check.status]}</h3>
    {check.candidates.length ? <><p>Distance from the submitted pin</p>
      <ul>{check.candidates.map(place => <li key={place.name + ":" + place.distance_m}><strong>{place.name}</strong><span>{place.distance_m} m</span></li>)}</ul>
    </> : <p>{check.status === "none" ? "No matching branch within 500 m of the submitted pin." : "Use the Citizen’s description and submitted pin."}</p>}
  </section>;
}

export function SavedLandmarkReview({ reference }: { reference: string }) {
  const [check, setCheck] = useState<Check>();
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const { data, error } = await supabase.rpc("get_sos_landmark_check", { p_reference: reference })
          .abortSignal(AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]));
        if (error) throw error;
        if (!controller.signal.aborted) setCheck(parseLandmarkCheck(data));
      } catch {
        if (!controller.signal.aborted) setCheck({ status: "unavailable", candidates: [] });
      }
    }
    void load();
    return () => controller.abort();
  }, [reference]);
  return check ? <LandmarkReview check={check} /> : <p role="status">Checking nearby landmarks…</p>;
}
