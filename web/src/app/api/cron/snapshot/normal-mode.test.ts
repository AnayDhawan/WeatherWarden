// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";
import { getSnapshotService } from "@/lib/data/snapshot/server";
import { replayService } from "@/lib/ww/snapshots";
import { revalidatePath } from "next/cache";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/data/snapshot/server", () => ({ getSnapshotService: vi.fn() }));
vi.mock("@/lib/ww/config", async (importOriginal) => {
  const config = await importOriginal<typeof import("@/lib/ww/config")>();
  return { ...config, loadCities: () => config.loadCities().filter((city) => city.slug === "berlin") };
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("normal cron operation", () => {
  it("builds and stores a snapshot with WW_DEMO_MODE unset", async () => {
    vi.stubEnv("WW_DEMO_MODE", undefined);
    vi.stubEnv("CRON_SECRET", "test-secret");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://store.example.invalid");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");
    expect(process.env.WW_DEMO_MODE).toBeUndefined();

    // Real route, job and store logic; recorded weather service and simulated Redis transport.
    vi.mocked(getSnapshotService).mockReturnValue(replayService());
    const network = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "https://store.example.invalid/get/ww:snapshot:berlin") {
        return Response.json({ result: null });
      }
      if (url === "https://store.example.invalid" && init?.method === "POST") {
        return Response.json({ result: "OK" });
      }
      throw new Error("unexpected request");
    });
    vi.stubGlobal("fetch", network);

    const res = await GET(new Request("http://x/api/cron/snapshot?wait=1", {
      headers: { authorization: "Bearer test-secret" },
    }));

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ built: ["berlin"], changed: ["berlin"], degraded: [], failed: [] });
    expect(getSnapshotService).toHaveBeenCalledOnce();
    expect(network).toHaveBeenCalledTimes(2);
    const command = JSON.parse(String(network.mock.calls[1][1]?.body));
    expect(command.slice(0, 2)).toEqual(["SET", "ww:snapshot:berlin"]);
    expect(JSON.parse(command[2]).snapshot).toBeDefined();
    expect(command.slice(3)).toEqual(["EX", 7200]);
    expect(revalidatePath).toHaveBeenCalledWith("/berlin");
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard");
  });
});
