// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadCityData, RECORDED_AT } from "./snapshots";
import { guarded } from "../api/v1";
import { GET } from "../../app/api/cron/snapshot/route";
vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe("explicit offline weather demonstration",()=>{
  it("uses recorded data even when a store and service exist, never uses network",async()=>{
    vi.stubEnv("WW_DEMO_MODE","1");
    vi.stubEnv("UPSTASH_REDIS_REST_URL","https://example.invalid");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN","test");
    const network=vi.fn(()=>{throw Error("unexpected network");});vi.stubGlobal("fetch",network);
    const a=await loadCityData("berlin"),b=await loadCityData("berlin");
    expect(a.status).toBe("ok");expect(a.clock).toBe(RECORDED_AT);expect(a.replay).toBe(true);
    expect(b).toEqual(a);expect(network).not.toHaveBeenCalled();
  });
  it("blocks live API and cron writes before any access",async()=>{
    vi.stubEnv("WW_DEMO_MODE","1");vi.stubEnv("CRON_SECRET","demo-test");
    const make=vi.fn();const request=new Request("https://example.invalid",{headers:{authorization:"Bearer demo-test"}});
    expect((await guarded(request,make)).status).toBe(503);expect(make).not.toHaveBeenCalled();
    expect((await GET(request)).status).toBe(503);
  });
});
