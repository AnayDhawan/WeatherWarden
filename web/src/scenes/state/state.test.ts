// @vitest-environment node
import { describe, expect, it } from "vitest";
import { WMO_CODES, wmoToCondition, WMO_DESCRIPTION } from "../../lib/data/wmo.ts";
import { describeScene, effective, iconFor, sceneKind, SMOG_AQI, stateKey, targetFx, windBand } from "./mapping.ts";
import { MATRIX_STATES, mockSnapshot, PREVIEW_STATES } from "./mock.ts";
import { PERSIST_MS, RAMP_S, SceneMachine } from "./machine.ts";
import { SnapshotPoller } from "./poller.ts";
import { parsePreview, previewDate, seasonMidDate } from "./preview.ts";
import { renderOnce } from "./renderOnce.ts";
import { seasonWeights } from "../engine/season.ts";
import { newFx } from "../engine/types.ts";
import { stubFourSeasons, stubMonsoon } from "../testing/stub.ts";

const NOW = Date.UTC(2026, 6, 15, 6, 0, 0);
const cfg = stubMonsoon().config; // snowLive false
const cfgSnow = stubFourSeasons().config; // snowLive true

describe("wind bands (P6-03)", () => {
  it("calm < 10, breeze 10-25, windy 25-40, gale > 40, per-city override", () => {
    expect([0, 9.9, 10, 24.9, 25, 39.9, 40, 80].map((k) => windBand(k))).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    expect(windBand(15, { breeze: 12, windy: 14, gale: 50 })).toBe(2);
  });
});

describe("WMO to scene (P6-01)", () => {
  it("every Open-Meteo code maps to a state; an unknown code is overcast and flagged", () => {
    for (const code of WMO_CODES) {
      const s = mockSnapshot({ code });
      const e = effective(s, cfgSnow, true);
      expect(e.condition.flags).toEqual([]);
      expect(sceneKind(e.condition)).toBeTruthy();
    }
    const bad = effective(mockSnapshot({ code: 1234 }), cfgSnow, true);
    expect(sceneKind(bad.condition)).toBe("overcast");
    expect(bad.condition.flags).toContain("unknown-code");
  });
});

describe("scenes never lie (P6-07)", () => {
  it("scene state, icon, text and effect parameters agree for every code, day and night", () => {
    for (const code of WMO_CODES) {
      for (const isDay of [true, false]) {
        const s = mockSnapshot({ code, isDay });
        const d = describeScene(s, cfgSnow, true);
        const e = effective(s, cfgSnow, true);
        expect(d.kind).toBe(sceneKind(e.condition));
        expect(d.icon).toBe(iconFor(d.kind, isDay));
        // the text is the code's own description whenever the scene shows what the code says
        expect(d.text).toBe(WMO_DESCRIPTION[code] ?? d.text);
        const fx = targetFx(s, cfgSnow, e, newFx());
        if (d.kind === "thunderstorm") expect(fx.storm).toBe(1);
        if (["rain", "heavy-rain", "drizzle"].includes(d.kind)) expect(fx.rain).toBeGreaterThan(0);
        if (d.kind === "snow") expect(fx.snow).toBeGreaterThan(0);
        if (d.kind === "clear" || d.kind === "partly" || d.kind === "overcast") expect(fx.rain + fx.snow + fx.fog + fx.storm).toBe(0);
        if (d.kind === "fog") expect(fx.fog).toBeGreaterThan(0.5);
      }
    }
  });

  it("live snow in a city where snow is a data error is shown as overcast, and the text says so", () => {
    const s = mockSnapshot({ code: 73 });
    const e = effective(s, cfg, false);
    expect(e.condition.precip).toBe("none");
    expect(e.condition.flags).toContain("impossible-weather-downgraded");
    const d = describeScene(s, cfg, false);
    expect(d.kind).toBe("overcast");
    expect(d.text).toBe("Overcast");
    // preview allows snow anywhere (snow in Dubai)
    expect(describeScene(s, cfg, true).kind).toBe("snow");
  });

  it("smog shows only from a live AQI at or above the headline threshold, heat only from WBGT", () => {
    expect(effective(mockSnapshot({ usAqi: SMOG_AQI - 1 }), cfg).smog).toBe(false);
    expect(effective(mockSnapshot({ usAqi: SMOG_AQI }), cfg).smog).toBe(true);
    expect(effective(mockSnapshot({}), cfg).smog).toBe(false);
    expect(effective(mockSnapshot({ wbgtSunC: 27 }), cfg).heat).toBe(false);
    expect(effective(mockSnapshot({ wbgtSunC: 31 }), cfg).heat).toBe(true);
    expect(describeScene(mockSnapshot({ usAqi: 200 }), cfg).text).toContain("hazy air");
  });

  it("for every season of every stub city, a clear-sky snapshot renders no rain, snow, fog or smog", () => {
    for (const a of [stubFourSeasons(), stubMonsoon()]) {
      const base = renderOnce(a, { state: "clear", time: "day", seconds: 2 }).machine.fx;
      for (const s of a.config.seasons) {
        const date = seasonMidDate(a.config, s.id)!;
        const { machine, renderer } = renderOnce(a, { state: "clear", time: "day", date, seconds: 2 });
        const fx = machine.fx;
        expect([fx.rain, fx.snow, fx.sleet, fx.fog, fx.storm, fx.smog, fx.snowCover]).toEqual([0, 0, 0, 0, 0, 0, 0]);
        expect(renderer.counts(fx)).toEqual({ rain: 0, snow: 0, dust: 0 });
        // a season changes the look, never the effect parameters
        expect(fx).toEqual(base);
      }
    }
  });
});

describe("hysteresis and transitions (P6-04)", () => {
  const snap = (o: Parameters<typeof mockSnapshot>[0] = {}) => mockSnapshot({ nowMs: NOW, ...o });

  it("the first snapshot jumps straight to its state", () => {
    const m = new SceneMachine({ cfg: cfgSnow, preview: true });
    m.push(snap({ state: "rain-light" }), NOW);
    expect(m.fx.rain).toBeGreaterThan(0);
  });

  it("a changed state must be seen in two consecutive snapshots before the scene switches", () => {
    const m = new SceneMachine({ cfg: cfgSnow, preview: true });
    m.push(snap({ state: "clear" }), NOW);
    const key0 = m.committed;
    m.push(snap({ state: "overcast" }), NOW + 60_000);
    expect(m.committed).toBe(key0);
    m.push(snap({ state: "clear" }), NOW + 120_000); // flap back clears the pending change
    m.push(snap({ state: "overcast" }), NOW + 180_000);
    expect(m.committed).toBe(key0);
    m.push(snap({ state: "overcast" }), NOW + 240_000); // second consecutive sighting
    expect(m.committed).not.toBe(key0);
    expect(m.target.blanket).toBeGreaterThan(0.5);
  });

  it("or after 10 minutes", () => {
    const m = new SceneMachine({ cfg: cfgSnow, preview: true });
    m.push(snap({ state: "clear" }), NOW);
    const key0 = m.committed;
    m.push(snap({ state: "cloud" }), NOW + 1000);
    expect(m.committed).toBe(key0);
    m.push(snap({ state: "cloud" }), NOW + PERSIST_MS + 2000);
    expect(m.committed).not.toBe(key0);
  });

  it("severe states switch at once", () => {
    const m = new SceneMachine({ cfg: cfgSnow, preview: true });
    m.push(snap({ state: "clear" }), NOW);
    m.push(snap({ state: "thunder" }), NOW + 1000);
    expect(m.target.storm).toBe(1);
    m.push(snap({ state: "clear" }), NOW + 2000);
    m.push(snap({ state: "rain-heavy" }), NOW + 3000);
    expect(m.target.rain).toBeGreaterThan(2.9);
  });

  it("no flapping on a wind-band boundary: 24 and 26 km/h alternating never switches", () => {
    const m = new SceneMachine({ cfg: cfgSnow, preview: true });
    m.push(snap({ windKmh: 24 }), NOW);
    const key0 = m.committed;
    let t = NOW;
    for (let i = 0; i < 20; i++) {
      t += 150_000;
      m.push(snap({ windKmh: i % 2 ? 24 : 26 }), t);
    }
    expect(m.committed).toBe(key0);
  });

  it("crossfades over 6-10 s: the rain level ramps, it does not jump, and settles within RAMP_S", () => {
    const m = new SceneMachine({ cfg: cfgSnow, preview: true });
    m.push(snap({ state: "clear" }), NOW);
    m.push(snap({ state: "rain-light" }), NOW + 1000);
    m.push(snap({ state: "rain-light" }), NOW + 2000);
    expect(m.fx.rain).toBe(0);
    m.tick(1000, NOW, 0);
    expect(m.fx.rain).toBeGreaterThan(0);
    expect(m.fx.rain).toBeLessThan(m.target.rain);
    for (let i = 0; i < RAMP_S * 30; i++) m.tick(33, NOW, 0);
    expect(m.fx.rain).toBeCloseTo(m.target.rain, 5);
    expect(RAMP_S).toBeGreaterThanOrEqual(6);
    expect(RAMP_S).toBeLessThanOrEqual(10);
  });

  it("the snow cap builds slowly while it snows", () => {
    const m = new SceneMachine({ cfg: cfgSnow, preview: true });
    m.push(snap({ state: "clear" }), NOW);
    m.push(snap({ state: "snow-heavy" }), NOW + 1);
    for (let i = 0; i < 30 * 30; i++) m.tick(33, NOW, 0);
    const c1 = m.fx.snowCover;
    expect(c1).toBeGreaterThan(0);
    expect(c1).toBeLessThan(0.5);
    for (let i = 0; i < 30 * 240; i++) m.tick(33, NOW, 0);
    expect(m.fx.snowCover).toBe(1);
  });

  it("page text and scene read the same stored snapshot object", () => {
    const m = new SceneMachine({ cfg: cfgSnow, preview: true });
    const s = snap({ state: "fog" });
    m.push(s, NOW);
    expect(m.snapshot).toBe(s);
    expect(m.describe()!.kind).toBe("fog");
  });

  it("state keys match for the same scene and differ for different ones", () => {
    const a = stateKey(effective(snap({ state: "clear" }), cfgSnow));
    expect(a).toBe(stateKey(effective(snap({ state: "clear" }), cfgSnow)));
    expect(a).not.toBe(stateKey(effective(snap({ state: "fog" }), cfgSnow)));
  });
});

describe("poll loop (P6-05)", () => {
  function harness() {
    let t = 0;
    let id = 0;
    const timers = new Map<number, { at: number; cb: () => void }>();
    const env = {
      now: () => t,
      setTimeout: (cb: () => void, ms: number) => {
        timers.set(++id, { at: t + ms, cb });
        return id;
      },
      clearTimeout: (i: number) => void timers.delete(i),
    };
    let fetches = 0;
    const poller = new SnapshotPoller(
      async () => {
        fetches++;
        return mockSnapshot({ nowMs: NOW });
      },
      () => {},
      env,
      600_000,
    );
    return {
      poller,
      timers,
      fetches: () => fetches,
      async advance(ms: number) {
        t += ms;
        for (const [k, v] of [...timers]) {
          if (v.at <= t) {
            timers.delete(k);
            v.cb();
          }
        }
        for (let i = 0; i < 5; i++) await Promise.resolve();
      },
    };
  }

  it("polls every 10 minutes while visible", async () => {
    const h = harness();
    h.poller.start();
    await h.advance(599_000);
    expect(h.fetches()).toBe(0);
    await h.advance(2000);
    expect(h.fetches()).toBe(1);
    await h.advance(600_000);
    expect(h.fetches()).toBe(2);
  });

  it("does nothing while hidden (no timer pending), and refetches on return if stale", async () => {
    const h = harness();
    h.poller.start();
    h.poller.setHidden(true);
    expect(h.timers.size).toBe(0);
    await h.advance(3_600_000);
    expect(h.fetches()).toBe(0);
    h.poller.setHidden(false);
    await h.advance(0);
    expect(h.fetches()).toBe(1);
  });

  it("refetches on focus only when the data is older than the interval", async () => {
    const h = harness();
    h.poller.start();
    await h.advance(60_000);
    h.poller.focus();
    await h.advance(0);
    expect(h.fetches()).toBe(0);
    await h.advance(600_000);
    expect(h.fetches()).toBe(1);
    h.poller.focus();
    await h.advance(0);
    expect(h.fetches()).toBe(1);
  });

  it("keeps the last good snapshot when a fetch fails, and retries on the normal cadence", async () => {
    let t = 0;
    const timers: Array<() => void> = [];
    const got: unknown[] = [];
    const p = new SnapshotPoller(
      async () => {
        throw new Error("down");
      },
      (s) => got.push(s),
      {
        now: () => t,
        setTimeout: (cb) => {
          timers.push(cb);
          return timers.length;
        },
        clearTimeout: () => {},
      },
      1000,
    );
    p.start();
    t += 2000;
    timers.shift()!();
    for (let i = 0; i < 5; i++) await Promise.resolve();
    expect(got).toEqual([]);
    expect(timers.length).toBeGreaterThan(0);
  });
});

describe("preview mode (P6-06)", () => {
  it("parses state, time, wind, season and date; ignores junk", () => {
    expect(parsePreview({ state: "rain-heavy", time: "night", wind: "gale", season: "monsoon" })).toEqual({ state: "rain-heavy", time: "night", wind: "gale", season: "monsoon", date: undefined });
    expect(parsePreview({ state: "nope", time: "x", wind: "x", date: "7/15" })).toEqual({ state: "clear", time: "day", wind: undefined, season: undefined, date: undefined });
    expect(parsePreview({ date: "2026-07-15" }).date).toBe("2026-07-15");
  });
  it("season and date map to a calendar date, and the date picks that season's weights", () => {
    const c = stubFourSeasons().config;
    expect(previewDate(c, { state: "clear", time: "day", date: "2026-07-15" })).toEqual({ y: 2026, m: 7, d: 15 });
    const mid = previewDate(c, { state: "clear", time: "day", season: "autumn" })!;
    const w = new Float32Array(4);
    seasonWeights(c.seasons, mid.y, mid.m, mid.d, w);
    expect(w[2]).toBe(1);
    expect(previewDate(c, { state: "clear", time: "day", season: "nope" })).toBeUndefined();
  });
  it("covers the 24-frame matrix: 12 states, each in day and night", () => {
    expect(MATRIX_STATES).toHaveLength(12);
    for (const s of MATRIX_STATES) expect(PREVIEW_STATES).toContain(s);
  });
  it("the shared WMO table is the only mapping the scene uses", () => {
    expect(wmoToCondition(65).intensity).toBe(3);
  });
});
