// The WeatherWarden REST API as one function. It reads only the public endpoints.

const DEFAULT_BASE_URL = "https://weather-warden.vercel.app";
const TIMEOUT_MS = 20_000;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

export type Get = (path: string) => Promise<Record<string, unknown>>;

export function apiGet(fetchImpl: typeof fetch = fetch, env: Record<string, string | undefined> = process.env): Get {
  const base = (env.WEATHERWARDEN_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
  const headers: Record<string, string> = { accept: "application/json" };
  // Optional: a developer key raises the rate limit.
  if (env.WEATHERWARDEN_API_KEY) headers.authorization = `Bearer ${env.WEATHERWARDEN_API_KEY}`;

  return async (path) => {
    const res = await fetchImpl(`${base}/api/v1${path}`, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) throw new ApiError(typeof body.error === "string" ? body.error : res.statusText, res.status);
    return body;
  };
}
