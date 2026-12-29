// A small client for the public WeatherWarden API. Types of every field: /docs/api/openapi.json.

export type Options = {
  baseUrl?: string;
  /** Optional developer key, raises the rate limit. */
  apiKey?: string;
  fetch?: typeof fetch;
};

export type Answer = Record<string, unknown> & { attribution: string[] };

export class WeatherWardenError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    readonly retryAfterSeconds?: number
  ) {
    super(`WeatherWarden API answered ${status}: ${code}`);
    this.name = "WeatherWardenError";
  }
}

export class WeatherWarden {
  private readonly base: string;
  private readonly headers: Record<string, string> = { accept: "application/json" };
  private readonly fetch: typeof fetch;

  constructor(options: Options = {}) {
    this.base = `${(options.baseUrl ?? "https://weather-warden.vercel.app").replace(/\/+$/, "")}/api/v1`;
    if (options.apiKey) this.headers.authorization = `Bearer ${options.apiKey}`;
    this.fetch = options.fetch ?? ((input, init) => fetch(input, init));
  }

  private async get(path: string): Promise<Answer> {
    const res = await this.fetch(this.base + path, { headers: this.headers });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const code = typeof body.error === "string" ? body.error : res.statusText;
      throw new WeatherWardenError(code, res.status, Number(res.headers.get("retry-after")) || undefined);
    }
    return body as Answer;
  }

  private one(slug: string, rest = "") {
    return this.get(`/city/${encodeURIComponent(slug)}${rest}`);
  }

  cities() {
    return this.get("/cities");
  }

  city(slug: string) {
    return this.one(slug);
  }

  hourly(slug: string) {
    return this.one(slug, "/hourly");
  }

  daily(slug: string) {
    return this.one(slug, "/daily");
  }

  airQuality(slug: string, source?: string) {
    return this.one(slug, source ? `/aq?source=${encodeURIComponent(source)}` : "/aq");
  }

  accuracy(slug: string) {
    return this.one(slug, "/accuracy");
  }

  ward(slug: string, ward: string) {
    return this.one(slug, `/ward/${encodeURIComponent(ward)}`);
  }
}
