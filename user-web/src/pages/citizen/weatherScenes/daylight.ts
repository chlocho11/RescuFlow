// Logic and data helpers for daylight.
/** Apparent sunrise/sunset for the selected coordinates (NOAA solar equations).
 * https://gml.noaa.gov/grad/solcalc/solareqns.PDF
 */
// Handles is Malaysian Daylight for this feature.
export function isMalaysianDaylight(
  now: number,
  point: { lat: number; lng: number },
) {
  const local = new Date(now + 8 * 3_600_000);
  const year = local.getUTCFullYear();
  const yearStart = Date.UTC(year, 0, 1);
  // Handles days In Year for this feature.
  const daysInYear = (Date.UTC(year + 1, 0, 1) - yearStart) / 86_400_000;
  // Handles days Since Jan1 for this feature.
  const daysSinceJan1 = (local.getTime() - yearStart) / 86_400_000;
  // Handles gamma for this feature.
  const gamma = (2 * Math.PI * (daysSinceJan1 - 0.5)) / daysInYear;
  const { sin, cos } = Math;
  const equationOfTime =
    229.18 *
    (0.000075 +
      0.001868 * cos(gamma) -
      0.032077 * sin(gamma) -
      0.014615 * cos(2 * gamma) -
      0.040849 * sin(2 * gamma));
  const declination =
    0.006918 -
    0.399912 * cos(gamma) +
    0.070257 * sin(gamma) -
    0.006758 * cos(2 * gamma) +
    0.000907 * sin(2 * gamma) -
    0.002697 * cos(3 * gamma) +
    0.00148 * sin(3 * gamma);
  const radians = Math.PI / 180;
  const latitude = point.lat * radians;
  const minutesMYT =
    local.getUTCHours() * 60 +
    local.getUTCMinutes() +
    local.getUTCSeconds() / 60;
  // Handles hour Angle for this feature.
  const hourAngle =
    ((minutesMYT + equationOfTime + 4 * point.lng - 480) / 4 - 180) * radians;
  return (
    sin(latitude) * sin(declination) +
      cos(latitude) * cos(declination) * cos(hourAngle) >=
    cos(90.833 * radians)
  );
}
