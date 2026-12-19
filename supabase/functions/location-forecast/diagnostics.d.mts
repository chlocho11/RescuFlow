export function forecastFailure(category: "provider_http" | "database_http", status: number): Error & { category: string; status: number };
export function logForecastFailure(area: string, error: unknown, write?: (event: string, metadata: string) => void): void;
