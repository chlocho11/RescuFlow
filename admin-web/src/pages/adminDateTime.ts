// Logic and data helpers for admin Date Time.
const adminDateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Kuala_Lumpur",
});

// Handles format Admin Date Time for this feature.
export function formatAdminDateTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? adminDateTime.format(date) : "—";
}

const adminTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Kuala_Lumpur",
});

// Handles format Admin Time for this feature.
export function formatAdminTime(value: string) {
  return adminTime.format(new Date(value));
}
