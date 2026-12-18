import { selangorWarnings } from "./petaling-warnings.ts";

const districtId = "Ds057";
const forecastUrl = "https://api.data.gov.my/weather/forecast/?contains=Ds057@location__location_id&limit=20";
const warningsUrl = "https://api.data.gov.my/weather/warning/?limit=100";
const malaysiaDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kuala_Lumpur" });

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
  const secret = Deno.env.get("WEATHER_REFRESH_SECRET");
  if (!secret || request.headers.get("Authorization") !== `Bearer ${secret}`) {
    return new Response(null, { status: 401 });
  }

  const results = await Promise.allSettled([refreshForecast(), refreshWarnings()]);
  const errors = results.flatMap(result => result.status === "rejected" ? [String(result.reason)] : []);
  return errors.length ? new Response(errors.join("\n"), { status: 502 }) : new Response(null, { status: 204 });
});

async function refreshForecast() {
  let stage = "provider fetch";
  try {
    const upstream = await fetch(forecastUrl, { signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) throw new Error(`HTTP ${upstream.status}`);
    stage = "provider validation";
    const rows: {
      location?: { location_id?: string };
      date?: string;
      summary_forecast?: string;
    }[] = await upstream.json();
    const now = new Date();
    const today = malaysiaDate.format(now);
    const daily = new Map<string, string>();
    for (const row of rows) {
      if (row.location?.location_id === districtId && typeof row.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(row.date) && row.date >= today &&
        typeof row.summary_forecast === "string" && row.summary_forecast.trim()) {
        daily.set(row.date, row.summary_forecast.trim());
      }
    }
    if (!daily.has(today)) throw new Error("Missing today's Petaling entry");

    const forecast = [...daily].sort(([a], [b]) => a.localeCompare(b))
      .slice(0, 7).map(([date, condition]) => ({ date, condition }));
    stage = "database write";
    await saveWeather({ district_id: districtId, forecast_data: forecast, forecast_fetched_at: now.toISOString() }, "POST");
  } catch {
    throw new Error(`Forecast refresh failed during ${stage}`);
  }
}

async function refreshWarnings() {
  let stage = "provider fetch";
  try {
    const upstream = await fetch(warningsUrl, { signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) throw new Error(`HTTP ${upstream.status}`);
    stage = "provider validation";
    const now = new Date();
    const selangor = selangorWarnings(await upstream.json(), now.getTime());
    const warnings = selangor.filter(warning => warning.districts.includes("Petaling"))
      .map(({ title, detail, issuedAt, validFrom, validTo }) => ({ title, detail, issuedAt, validFrom, validTo }));
    stage = "database write";
    await saveWeather({ warning_data: warnings, selangor_warning_data: selangor, warnings_fetched_at: now.toISOString() }, "PATCH");
  } catch {
    throw new Error(`Weather warning refresh failed during ${stage}`);
  }
}

async function saveWeather(payload: object, method: "POST" | "PATCH") {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const query = method === "PATCH" ? `?district_id=eq.${districtId}&select=district_id` : "";
  const saved = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/weather_forecasts${query}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: method === "PATCH" ? "return=representation" : "resolution=merge-duplicates",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000),
  });
  if (!saved.ok || (method === "PATCH" && (await saved.json()).length !== 1)) {
    throw new Error("Weather storage failed");
  }
}
