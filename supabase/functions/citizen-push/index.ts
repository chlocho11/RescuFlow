import { createClient } from "npm:@supabase/supabase-js@2.118.0";
import webPush from "npm:web-push@3.6.7";
import { deliverAppPushBatch } from "./appPush.ts";

const messages: Record<string, string> = {
  approved: "Your SOS was approved.",
  assigned: "A volunteer accepted your SOS.",
  en_route: "Your volunteer is en route.",
  assistance_in_progress: "Assistance is in progress.",
  completed: "Your rescue mission was marked completed.",
  rejected: "Your SOS was not approved. Open RescuFlow for the review note.",
};

Deno.serve(async request => {
  const workerSecret = Deno.env.get("CITIZEN_PUSH_WORKER_SECRET");
  if (!workerSecret || request.method !== "POST" || request.headers.get("Authorization") !== `Bearer ${workerSecret}`) {
    return new Response(null, { status: 401 });
  }
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const subject = Deno.env.get("CITIZEN_PUSH_VAPID_SUBJECT");
  const publicKey = Deno.env.get("CITIZEN_PUSH_VAPID_PUBLIC_KEY");
  const privateKey = Deno.env.get("CITIZEN_PUSH_VAPID_PRIVATE_KEY");
  if (!url || !key || !subject || !publicKey || !privateKey) return new Response(null, { status: 503 });
  const db = createClient(url, key, { auth: { persistSession: false } });
  // Activate only after the shared notification migrations and sender are approved.
  const appPushEnabled = Deno.env.get("APP_NOTIFICATION_PUSH_ENABLED") === "true";
  const { data: jobs, error } = await db.rpc("claim_citizen_push_batch");
  if (error) return new Response(null, { status: 503 });

  await Promise.all((jobs ?? []).map(async (job: { id: number; device_id: string; status: string }) => {
    const { data: device, error: readError } = await db.from("citizen_push_devices")
      .select(appPushEnabled ? "endpoint:push_endpoint,p256dh:push_public_key,auth_key:push_auth_secret,app_role" : "endpoint:push_endpoint,p256dh:push_public_key,auth_key:push_auth_secret").eq("push_device_id", job.device_id).maybeSingle();
    if (readError || !device) return;
    if (appPushEnabled && device.app_role !== "citizen") return;
    const body = messages[job.status];
    if (!body) return;
    try {
      await webPush.sendNotification(
        { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth_key } },
        JSON.stringify({ body, tag: `rescuflow-sos-${job.id}` }),
        { TTL: 300, timeout: 8_000, vapidDetails: { subject, publicKey, privateKey } },
      );
      await db.from("citizen_push_queue").delete().eq("push_delivery_id", job.id);
    } catch (issue) {
      const status = (issue as { statusCode?: number } | null)?.statusCode;
      if (status === 404 || status === 410) await db.from("citizen_push_devices").delete().eq("push_device_id", job.device_id);
    }
  }));

  // Weather shares the existing minute sender, but uses separate persistent
  // delivery receipts so SOS queue semantics remain unchanged.
  const { data: weatherJobs, error: weatherError } = await db.rpc("claim_citizen_weather_push_batch");
  if (weatherError) return new Response(null, { status: 503 });
  await Promise.all((weatherJobs ?? []).map(async (job: { id: number; device_id: string; area: string; title: string; valid_to: string; expires_at: string }) => {
    if (!Number.isFinite(Date.parse(job.expires_at)) || Date.parse(job.expires_at) <= Date.now()) return;
    const { data: device, error: readError } = await db.from("citizen_push_devices")
      .select(appPushEnabled ? "endpoint:push_endpoint,p256dh:push_public_key,auth_key:push_auth_secret,app_role" : "endpoint:push_endpoint,p256dh:push_public_key,auth_key:push_auth_secret").eq("push_device_id", job.device_id).maybeSingle();
    if (readError || !device) return;
    const { data: current, error: currentError } = await db.rpc("citizen_weather_push_is_current", { p_id: job.id, p_area: job.area });
    if (currentError || current !== true) return;
    const ttl = Math.min(300, Math.floor((Date.parse(job.expires_at) - Date.now()) / 1000));
    if (ttl <= 0) return;
    const until = new Intl.DateTimeFormat("en-MY", { timeZone: "Asia/Kuala_Lumpur", hour: "numeric", minute: "2-digit" }).format(new Date(job.valid_to));
    try {
      await webPush.sendNotification(
        { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth_key } },
        JSON.stringify({ kind: "weather", area: job.area, ...(appPushEnabled ? { role: device.app_role } : {}), body: `${job.area}: ${job.title}. Valid until ${until} MYT.`,
          tag: `rescuflow-weather-${job.id}`, expiresAt: job.expires_at }),
        { TTL: ttl, timeout: 8_000, vapidDetails: { subject, publicKey, privateKey } },
      );
      await db.from("citizen_weather_push_deliveries").update({ delivered_at: new Date().toISOString() }).eq("weather_delivery_id", job.id);
    } catch (issue) {
      const status = (issue as { statusCode?: number } | null)?.statusCode;
      if (status === 404 || status === 410) await db.from("citizen_push_devices").delete().eq("push_device_id", job.device_id);
    }
  }));
  if (appPushEnabled) {
    try {
      await deliverAppPushBatch({
        now: Date.now,
        claim: async () => {
          const { data, error } = await db.rpc("claim_app_notification_push_batch");
          if (error) throw new Error("Shared notification claim unavailable");
          return data;
        },
        loadDevice: async id => {
          const { data, error } = await db.from("citizen_push_devices")
            .select("endpoint:push_endpoint,p256dh:push_public_key,auth_key:push_auth_secret").eq("push_device_id", id).maybeSingle();
          if (error) throw new Error("Shared notification device unavailable");
          return data;
        },
        current: async (id, expectedJob) => {
          const expected = expectedJob as {kind?: string; details?: unknown; expires_at?: string};
          const localWeather = expected.kind === 'flood_risk' || expected.kind === 'rain_forecast';
          const { data, error } = await db.rpc(localWeather ? "app_notification_push_payload_is_current" : "app_notification_push_is_current",
            localWeather ? {p_id:id,p_details:expected.details,p_expires_at:expected.expires_at} : {p_id:id});
          if (error) throw new Error("Shared notification eligibility unavailable");
          return data === true;
        },
        send: (device, payload, ttl) => webPush.sendNotification(
          { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth_key } },
          JSON.stringify(payload),
          { TTL: ttl, timeout: 8_000, vapidDetails: { subject, publicKey, privateKey } },
        ),
        delivered: async id => {
          const { error } = await db.from("app_notification_deliveries")
            .update({ delivered_at: new Date().toISOString() }).eq("notification_delivery_id", id).is("delivered_at", null);
          if (error) throw new Error("Shared notification receipt unavailable");
        },
        removeDevice: async id => {
          const { error } = await db.from("citizen_push_devices").delete().eq("push_device_id", id);
          if (error) throw new Error("Shared notification cleanup unavailable");
        },
      });
    } catch {
      return new Response(null, { status: 503 });
    }
  }
  return new Response(null, { status: 204 });
});
