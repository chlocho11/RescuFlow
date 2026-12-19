// Only bounded operational metadata is logged. Never log exception messages/bodies.
export function forecastFailure(category, status) {
  return Object.assign(new Error("Forecast refresh failed"), { category, status });
}
export function logForecastFailure(area, error, write = console.warn) {
  const permitted = ["provider_http", "database_http"];
  const category = permitted.includes(error?.category) ? error.category
    : ["TimeoutError", "AbortError"].includes(error?.name) ? "timeout"
    : error?.name === "TypeError" ? "network" : "invalid_response";
  const status = Number.isInteger(error?.status) && error.status >= 400 && error.status <= 599 ? error.status : undefined;
  write("forecast_refresh_failed", JSON.stringify({ area, category, ...(status && { status }) }));
}
