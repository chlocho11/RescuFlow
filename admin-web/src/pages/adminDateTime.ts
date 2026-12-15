const adminDateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  hourCycle: "h23", timeZone: "Asia/Kuala_Lumpur",
});

export function formatAdminDateTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? adminDateTime.format(date) : "—";
}

const adminTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit", minute: "2-digit", second: "2-digit",
  hourCycle: "h23", timeZone: "Asia/Kuala_Lumpur",
});

export function formatAdminTime(value: string) {
  return adminTime.format(new Date(value));
}
