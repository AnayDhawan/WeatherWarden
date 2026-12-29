// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const user = { id: "u1", email: "a@example.com" };
const state: { user: typeof user | null; row: object | null; written: unknown; deleted: string[] } = { user, row: null, written: null, deleted: [] };

vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], set: () => {}, delete: () => {} }) }));
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: { getUser: async () => ({ data: { user: state.user } }), signOut: async () => ({}) },
    from: () => ({
      select: () => ({ eq: () => ({ data: [], maybeSingle: async () => ({ data: state.row, error: null }) }) }),
      upsert: async (row: unknown) => ((state.written = row), { error: null }),
    }),
  }),
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ auth: { admin: { deleteUser: async (id: string) => (state.deleted.push(id), { error: null }) } } }) }));

import { DELETE } from "./route";
import { GET as exportGET } from "./export/route";
import { GET, PUT } from "./settings/route";

const req = (method = "GET", body?: object, origin?: string) =>
  new Request("http://site/api/account", { method, body: body ? JSON.stringify(body) : undefined, headers: origin ? { origin } : {} });

beforeEach(() => {
  Object.assign(state, { user, row: null, written: null, deleted: [] });
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://supabase");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");
});
afterEach(() => vi.unstubAllEnvs());

describe("account routes", () => {
  it("answer 503 without Supabase and 401 signed out", async () => {
    state.user = null;
    expect((await GET(req())).status).toBe(401);
    expect((await exportGET(req())).status).toBe(401);
    expect((await DELETE(req("DELETE"))).status).toBe(401);
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect((await GET(req())).status).toBe(503);
  });

  it("store only known settings, under the signed-in user", async () => {
    const res = await PUT(req("PUT", { version: 1, settings: { units: "imperial", location: "secret" } }));
    expect(res.status).toBe(200);
    expect(state.written).toMatchObject({ user_id: "u1", schema_version: 1, settings: { units: "imperial" } });
    expect(JSON.stringify(state.written)).not.toContain("secret");
    expect((await PUT(req("PUT", { nonsense: true }))).status).toBe(400);
  });

  it("export the user's own row", async () => {
    state.row = { user_id: "u1", settings: { units: "metric" }, schema_version: 1 };
    const res = await exportGET(req());
    expect(res.headers.get("Content-Disposition")).toContain("attachment");
    expect(await res.json()).toEqual({ email: "a@example.com", user_settings: state.row, api_keys: [] });
  });

  it("delete the signed-in user, but not for another site", async () => {
    expect((await DELETE(req("DELETE", undefined, "http://evil"))).status).toBe(403);
    expect(state.deleted).toEqual([]);
    expect((await DELETE(req("DELETE", undefined, "http://site"))).status).toBe(200);
    expect(state.deleted).toEqual(["u1"]);
  });
});
