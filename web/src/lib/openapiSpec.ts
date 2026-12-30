// The OpenAPI 3.1 description of the public v1 API, as plain data with no imports. Served at /docs/api/openapi.json.
// openapiSpec.test.ts checks it against the route folders and against real answers, so it cannot drift from the code.

type Schema = Record<string, unknown>;

const str: Schema = { type: "string" };
const num: Schema = { type: "number" };
const int: Schema = { type: "integer" };
const bool: Schema = { type: "boolean" };
const strings: Schema = { type: "array", items: str };
const ref = (name: string): Schema => ({ $ref: `#/components/schemas/${name}` });
const obj = (properties: Record<string, Schema>, required: string[] = []): Schema => ({ type: "object", properties, required, additionalProperties: false });
const iso = (description: string): Schema => ({ type: "string", format: "date-time", description });

const schemas: Record<string, Schema> = {
  Attribution: { type: "array", items: str, description: "The credit line of every source behind the answer. Show these wherever the data is shown." },
  SceneCondition: obj(
    {
      sky: { type: "string", enum: ["clear", "partly", "cloudy", "overcast"] },
      precip: { type: "string", enum: ["none", "rain", "snow", "sleet"], description: "`sleet` covers freezing drizzle and freezing rain." },
      intensity: { type: "integer", enum: [0, 1, 2, 3], description: "0 none, 1 light, 2 moderate, 3 heavy. 0 whenever `precip` is `none`." },
      fog: bool,
      storm: bool,
      flags: strings,
    },
    ["sky", "precip", "intensity", "fog", "storm", "flags"]
  ),
  Now: obj(
    {
      tempC: { ...num, description: "Degrees Celsius." },
      feelsC: { ...num, description: "Feels-like, degrees Celsius." },
      rhPct: { ...num, description: "Relative humidity, percent." },
      windKmh: { ...num, description: "Wind speed, km/h." },
      gustKmh: { ...num, description: "Wind gust, km/h." },
      windDirDeg: { ...num, description: "Direction the wind comes from, degrees." },
      precipMmH: { ...num, description: "Precipitation rate, mm per hour." },
      code: { ...int, description: "WMO weather interpretation code." },
      isDay: bool,
      sunrise: iso("Sunrise, UTC."),
      sunset: iso("Sunset, UTC."),
      condition: ref("SceneCondition"),
      temp: obj(
        {
          n: { ...int, description: "Independent stations or sources behind `tempC`." },
          spreadC: { ...num, description: "Highest minus lowest contributing value, degrees Celsius." },
          ageMin: { ...num, description: "Age of the newest contributing observation, minutes." },
          method: { ...str, description: "Method id, e.g. `obs-median/1` or `model-fill/best_match`." },
          flags: strings,
          nearestStationKm: { ...num, description: "Km from the city reference point to the nearest station behind `tempC`. Absent when it is modelled." },
        },
        ["n", "spreadC", "ageMin", "method", "flags"]
      ),
      basis: obj({ temp: { type: "string", enum: ["observed", "modelled"] }, wind: { type: "string", enum: ["observed", "modelled"] }, rh: { type: "string", enum: ["observed", "modelled"] } }, ["temp", "wind"]),
    },
    ["tempC", "windKmh", "windDirDeg", "code", "isDay", "sunrise", "sunset", "condition", "temp"]
  ),
  HourlyItem: obj(
    {
      t: iso("Start of the hour, UTC."),
      tempC: num,
      code: { ...int, description: "WMO weather interpretation code." },
      precipProb: { ...num, description: "Chance of precipitation, percent." },
      windKmh: num,
      tempLo: { ...num, description: "Lower end of the 80 % band, when the evaluation harness has one." },
      tempHi: { ...num, description: "Upper end of the 80 % band, when the evaluation harness has one." },
    },
    ["t", "tempC", "code", "windKmh"]
  ),
  DailyItem: obj(
    { date: { ...str, description: "City-local date, YYYY-MM-DD." }, hiC: num, loC: num, code: { ...int, description: "WMO weather interpretation code." } },
    ["date", "hiC", "loC", "code"]
  ),
  Aq: obj(
    {
      pm25: { ...num, description: "PM2.5, ug/m3." },
      pm10: { ...num, description: "PM10, ug/m3." },
      o3: { ...num, description: "Ozone, ug/m3." },
      no2: { ...num, description: "Nitrogen dioxide, ug/m3." },
      so2: { ...num, description: "Sulphur dioxide, ug/m3." },
      co: { ...num, description: "Carbon monoxide, mg/m3." },
      stationsUsed: int,
      nearestStationKm: num,
      ageMin: { ...num, description: "Age of the newest reading, minutes." },
      kind: { type: "string", enum: ["observed", "modelled", "none"], description: "Whether the values are station readings, model output, or absent." },
      usAqi: ref("AqiValue"),
      local: ref("LocalAqiValue"),
    },
    ["stationsUsed", "ageMin", "kind"]
  ),
  AqiValue: obj({ value: num, band: str, pollutant: str, method: { ...str, description: "Method and table version, e.g. `us-aqi/2024-05`." } }, ["value", "band", "pollutant", "method"]),
  LocalAqiValue: obj({ scale: str, value: num, band: str, method: str }, ["scale", "value", "band", "method"]),
  Wbgt: obj(
    {
      sunC: { ...num, description: "Wet bulb globe temperature in the sun, degrees Celsius." },
      shadeC: { ...num, description: "Wet bulb globe temperature in the shade, degrees Celsius." },
      band: str,
      method: str,
      kind: { type: "string", enum: ["estimated", "observed"] },
    },
    ["sunC", "shadeC", "band", "method", "kind"]
  ),
  Provenance: obj(
    {
      id: { ...str, description: "Source id, as listed on /sources." },
      role: { ...str, description: "What the source contributed, e.g. `temp-obs` or `aq-model`." },
      license: str,
      attribution: str,
      fetchedAt: iso("When the source was called, UTC."),
      ok: bool,
      note: { ...str, description: "Free-form: stale age, skipped, circuit open, and so on." },
    },
    ["id", "role", "license", "attribution", "fetchedAt", "ok"]
  ),
  Snapshot: obj(
    {
      schema: { type: "integer", const: 1 },
      city: str,
      asOf: iso("Time the newest data describes, UTC."),
      generatedAt: iso("Time the snapshot was built, UTC."),
      tz: str,
      now: ref("Now"),
      hourly: { type: "array", items: ref("HourlyItem") },
      daily: { type: "array", items: ref("DailyItem") },
      aq: ref("Aq"),
      wbgt: ref("Wbgt"),
      uv: { ...num, description: "UV index, unitless." },
      provenance: { type: "array", items: ref("Provenance") },
      accuracy: obj({ ref: str }, ["ref"]),
      attribution: ref("Attribution"),
    },
    ["schema", "city", "asOf", "generatedAt", "tz", "now", "hourly", "daily", "aq", "provenance", "attribution"]
  ),
  Hourly: obj({ schema: { type: "integer", const: 1 }, city: str, asOf: str, generatedAt: str, tz: str, hourly: { type: "array", items: ref("HourlyItem") }, attribution: ref("Attribution") }, ["schema", "city", "asOf", "generatedAt", "tz", "hourly", "attribution"]),
  Daily: obj({ schema: { type: "integer", const: 1 }, city: str, asOf: str, generatedAt: str, tz: str, daily: { type: "array", items: ref("DailyItem") }, attribution: ref("Attribution") }, ["schema", "city", "asOf", "generatedAt", "tz", "daily", "attribution"]),
  AqAnswer: obj(
    {
      schema: { type: "integer", const: 1 },
      city: str,
      asOf: str,
      generatedAt: str,
      tz: str,
      source: { ...str, description: "`blend` or the one source id asked for." },
      localIndex: { type: ["string", "null"], enum: ["cpcb", "eaqi", "daqi", null], description: "The national index this city's country has, or null. It appears as `aq.local`." },
      aq: ref("Aq"),
      attribution: ref("Attribution"),
    },
    ["schema", "city", "asOf", "generatedAt", "tz", "source", "localIndex", "aq", "attribution"]
  ),
  AccuracyAnswer: obj(
    { schema: { type: "integer", const: 1 }, city: str, status: { type: "string", enum: ["not-validated"], description: "The only value until the evaluation harness publishes results." }, accuracy: { type: "null" }, attribution: ref("Attribution") },
    ["schema", "city", "status", "accuracy", "attribution"]
  ),
  WardAnswer: obj(
    {
      schema: { type: "integer", const: 1 },
      city: str,
      asOf: str,
      generatedAt: str,
      tz: str,
      ward: obj({ id: str, name: str, areas: strings }, ["id", "name", "areas"]),
      basis: { type: "string", enum: ["city"], description: "`city`: every value is the whole city's. No ward-level values exist yet." },
      modelled: { ...bool, description: "True when any value shown is a model value, not a station reading." },
      temperature: obj(
        {
          tempC: num,
          feelsC: num,
          kind: { type: "string", enum: ["observed", "modelled"] },
          method: str,
          n: int,
          ageMin: num,
          nearestStationKm: { type: ["number", "null"], description: "Km from the city reference point to the nearest station behind `tempC`; null when it is modelled." },
        },
        ["tempC", "kind", "method", "n", "ageMin", "nearestStationKm"]
      ),
      wind: obj({ windKmh: num, gustKmh: num, windDirDeg: num, kind: { type: "string", enum: ["observed", "modelled"] } }, ["windKmh", "windDirDeg", "kind"]),
      humidity: { oneOf: [{ type: "null" }, obj({ rhPct: num, kind: { type: "string", enum: ["observed", "modelled"] } }, ["rhPct", "kind"])] },
      aq: ref("Aq"),
      condition: ref("SceneCondition"),
      provenance: { type: "array", items: ref("Provenance") },
      attribution: ref("Attribution"),
    },
    ["schema", "city", "asOf", "generatedAt", "tz", "ward", "basis", "modelled", "temperature", "wind", "humidity", "aq", "condition", "provenance", "attribution"]
  ),
  CityItem: obj({ slug: str, name: str, country: str, countryCode: str, tz: str, lat: num, lon: num, wards: { ...int, description: "Wards with a page; 0 when the city has none yet." } }, ["slug", "name", "country", "countryCode", "tz", "lat", "lon", "wards"]),
  Cities: obj({ schema: { type: "integer", const: 1 }, cities: { type: "array", items: ref("CityItem") }, attribution: ref("Attribution") }, ["schema", "cities", "attribution"]),
  Error: obj({ error: { ...str, description: "A short code: `unknown-city`, `unknown-ward`, `bad-source`, `no-live-data`, `rate-limited`, `bad-api-key`." }, allowed: { ...strings, description: "With `bad-source`: the values `source` accepts." }, attribution: ref("Attribution") }, ["error", "attribution"]),
  NoLiveData: obj({ error: { type: "string", const: "no-live-data" }, reason: str, sources: { type: "array", items: ref("Provenance"), description: "Every source tried and why it failed." }, attribution: ref("Attribution") }, ["error", "reason", "sources", "attribution"]),
  RateLimited: obj({ error: { type: "string", const: "rate-limited" }, retryAfterSeconds: int, limitPerMinute: int, attribution: ref("Attribution") }, ["error", "retryAfterSeconds", "limitPerMinute", "attribution"]),
};

const jsonBody = (schema: string): Schema => ({ "application/json": { schema: ref(schema) } });
const hdr = (description: string, schema: Schema = str): Schema => ({ description, schema });

const headers: Record<string, Schema> = {
  CacheControl: hdr("Edge cache time. Data answers: 10 minutes fresh, then up to 15 minutes stale while it refreshes. `/cities` and `/accuracy`: 1 hour."),
  Cors: hdr("Always `*`."),
  Attribution: hdr("Link to the page that lists every source and its licence."),
  Policy: hdr("The rate limit, e.g. `120;w=60`: 120 requests in a 60 second window. Absent while the limit is off."),
  Cache: hdr("`miss`, `fresh` or `stale` in the server's own cache."),
  CacheAge: hdr("Seconds since the server built the answer.", int),
  RetryAfter: hdr("Seconds to wait before trying again.", int),
};

const okHeaders = {
  "Cache-Control": { $ref: "#/components/headers/CacheControl" },
  "Access-Control-Allow-Origin": { $ref: "#/components/headers/Cors" },
  "X-WW-Attribution": { $ref: "#/components/headers/Attribution" },
  "X-WW-Cache": { $ref: "#/components/headers/Cache" },
  "X-WW-Cache-Age": { $ref: "#/components/headers/CacheAge" },
  "RateLimit-Policy": { $ref: "#/components/headers/Policy" },
};

const responses: Record<string, Schema> = {
  NotFound: { description: "Unknown city or ward, or a malformed slug.", content: jsonBody("Error") },
  BadSource: { description: "`source` is not `blend` or an air quality source id. The body lists the allowed ones in `allowed`.", content: jsonBody("Error") },
  RateLimited: {
    description: "More than 120 requests a minute from one client, or 600 with an API key. Not cached.",
    headers: { "Retry-After": { $ref: "#/components/headers/RetryAfter" }, "RateLimit-Policy": { $ref: "#/components/headers/Policy" }, "RateLimit-Limit": hdr("The limit, requests per minute.", int), "RateLimit-Remaining": hdr("Always 0 on a 429.", int), "RateLimit-Reset": hdr("Seconds until the window resets.", int) },
    content: jsonBody("RateLimited"),
  },
  NoLiveData: { description: "Every source failed and no recent snapshot exists. No numbers are sent. Retry after the `Retry-After` seconds.", headers: { "Retry-After": { $ref: "#/components/headers/RetryAfter" } }, content: jsonBody("NoLiveData") },
};

const slugParam: Schema = { name: "slug", in: "path", required: true, description: "City slug from `/cities`, e.g. `new-york-city`.", schema: { type: "string", pattern: "^[a-z0-9]+(-[a-z0-9]+)*$" } };

function cityOp(operationId: string, summary: string, schema: string, extra: Schema = {}): Schema {
  return {
    get: {
      operationId,
      summary,
      parameters: [slugParam, ...((extra.parameters as Schema[] | undefined) ?? [])],
      responses: {
        "200": { description: "OK", headers: okHeaders, content: jsonBody(schema) },
        ...((extra.responses as Schema | undefined) ?? {}),
        "404": { $ref: "#/components/responses/NotFound" },
        "429": { $ref: "#/components/responses/RateLimited" },
        "503": { $ref: "#/components/responses/NoLiveData" },
      },
    },
  };
}

export function buildSpec(baseUrl: string, aqSources: readonly string[] = []): Schema {
  return {
    openapi: "3.1.0",
    info: {
      title: "WeatherWarden API",
      version: "1.0.0",
      description:
        "Read-only weather, air quality and heat data for 16 cities. No key is needed; `Authorization: Bearer <key>` raises the rate limit, and an unknown or revoked key answers 401. Open CORS, cached at the edge. Every answer lists the sources it used in `attribution`; show them. Data keeps each source's licence (see /sources); the code is Apache-2.0.",
      license: { name: "Apache-2.0", url: "https://www.apache.org/licenses/LICENSE-2.0" },
    },
    servers: [{ url: `${baseUrl}/api/v1` }],
    paths: {
      "/cities": {
        get: {
          operationId: "listCities",
          summary: "The cities the API covers",
          responses: { "200": { description: "OK", headers: okHeaders, content: jsonBody("Cities") }, "429": { $ref: "#/components/responses/RateLimited" } },
        },
      },
      "/city/{slug}": cityOp("getCity", "The whole snapshot for one city", "Snapshot"),
      "/city/{slug}/hourly": cityOp("getHourly", "The hourly forecast", "Hourly"),
      "/city/{slug}/daily": cityOp("getDaily", "Daily highs and lows", "Daily"),
      "/city/{slug}/aq": cityOp("getAirQuality", "Raw concentrations and the air quality index", "AqAnswer", {
        parameters: [{ name: "source", in: "query", required: false, description: "Use one station source instead of the blend. If that source has no fresh station near the city, the answer falls back to the air quality model and `aq.kind` is `modelled` with `stationsUsed` 0. Model sources are not accepted.", schema: { type: "string", enum: ["blend", ...aqSources] } }],
        responses: { "400": { $ref: "#/components/responses/BadSource" } },
      }),
      "/city/{slug}/accuracy": cityOp("getAccuracy", "Accuracy summary (not validated yet)", "AccuracyAnswer"),
      "/city/{slug}/ward/{ward}": {
        get: {
          operationId: "getWard",
          summary: "A ward, with values for the whole city",
          parameters: [slugParam, { name: "ward", in: "path", required: true, description: "Ward id from the ward page URL, e.g. `F-S`.", schema: { type: "string", pattern: "^[A-Za-z0-9-]+$" } }],
          responses: {
            "200": { description: "OK", headers: okHeaders, content: jsonBody("WardAnswer") },
            "404": { $ref: "#/components/responses/NotFound" },
            "429": { $ref: "#/components/responses/RateLimited" },
            "503": { $ref: "#/components/responses/NoLiveData" },
          },
        },
      },
    },
    components: { schemas, responses, headers },
  };
}
