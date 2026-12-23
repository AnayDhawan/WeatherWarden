import { afterEach, describe, expect, it, vi } from "vitest";
import { findMyWard, lookupWard, requestLocation } from "./findWard";
import type { LocateFailureKind } from "./findWard";

/**
 * Temporarily replaces navigator.geolocation. jsdom has no geolocation at all,
 * so every stub must be configurable for the next stub (or the delete below)
 * to replace it.
 */
function stubGeolocation(impl: Geolocation["getCurrentPosition"]): () => void {
  const original = Object.getOwnPropertyDescriptor(navigator, "geolocation");
  Object.defineProperty(navigator, "geolocation", {
    value: { getCurrentPosition: impl },
    configurable: true,
  });
  return () => {
    if (original) Object.defineProperty(navigator, "geolocation", original);
    else delete (navigator as { geolocation?: unknown }).geolocation;
  };
}

/** Removes any geolocation stub so the "no API at all" state is real. */
function removeGeolocationStub() {
  const descriptor = Object.getOwnPropertyDescriptor(navigator, "geolocation");
  if (descriptor) delete (navigator as { geolocation?: unknown }).geolocation;
}

function positionError(code: number): GeolocationPositionError {
  // GeolocationPositionError is not constructible in jsdom; its shape is what
  // matters (the module reads only `code`).
  return { code, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as unknown as GeolocationPositionError;
}

function okPosition(lat = 19.076, lng = 72.877): GeolocationPosition {
  return {
    coords: {
      latitude: lat,
      longitude: lng,
      accuracy: 20,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
    },
    timestamp: Date.now(),
  } as GeolocationPosition;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("requestLocation", () => {
  it("resolves coordinates when the browser returns a fix", async () => {
    const restore = stubGeolocation((onOk) => onOk(okPosition(19.076, 72.877)));
    try {
      await expect(requestLocation()).resolves.toEqual({ lat: 19.076, lng: 72.877 });
    } finally {
      restore();
    }
  });

  it("fails with kind 'unsupported' when there is no geolocation API", async () => {
    removeGeolocationStub(); // jsdom ships no geolocation; exercise that state.
    await expect(requestLocation()).rejects.toEqual({ kind: "unsupported" });
  });

  it("maps each position-error code to the right failure kind", async () => {
    const expectations: Array<[number, LocateFailureKind]> = [
      [1, "denied"],
      [2, "unavailable"],
      [3, "timeout"],
    ];
    for (const [code, kind] of expectations) {
      removeGeolocationStub();
      const restore = stubGeolocation((_ok, onErr) => onErr!(positionError(code)));
      try {
        await expect(requestLocation()).rejects.toEqual({ kind });
      } finally {
        restore();
      }
    }
  });
});

describe("lookupWard", () => {
  const answer = (body: object, status = 200) => vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));

  it("POSTs the position rounded to 3 decimals and returns the answer", async () => {
    vi.stubGlobal("fetch", answer({ schema: 1, level: "ward", city: "mumbai", ward: { id: "L", name: "L" } }));
    await expect(lookupWard(19.07612345, 72.87698765)).resolves.toMatchObject({ level: "ward", ward: { id: "L" } });
    const [url, init] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/locate");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({ lat: 19.076, lon: 72.877 });
  });

  it("outside every covered city is an answer, not a failure", async () => {
    vi.stubGlobal("fetch", answer({ schema: 1, level: "none", city: null, ward: null, nearest: { city: "mumbai", distanceKm: 120 } }));
    await expect(lookupWard(18.52, 73.86)).resolves.toMatchObject({ level: "none", nearest: { city: "mumbai" } });
  });

  it("fails with kind 'lookup' on an error status, a malformed answer and a network failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 503 })));
    await expect(lookupWard(19.076, 72.877)).rejects.toEqual({ kind: "lookup" });
    vi.stubGlobal("fetch", answer({ level: "galaxy" }));
    await expect(lookupWard(19.076, 72.877)).rejects.toEqual({ kind: "lookup" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    await expect(lookupWard(19.076, 72.877)).rejects.toEqual({ kind: "lookup" });
  });
});

describe("findMyWard", () => {
  it("runs geolocation then the lookup", async () => {
    const restore = stubGeolocation((onOk) => onOk(okPosition(19.0596, 72.8295)));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ level: "ward", city: "mumbai", ward: { id: "H-W", name: "H/W" } }), { status: 200 })));
    try {
      await expect(findMyWard()).resolves.toMatchObject({ ward: { id: "H-W" } });
      expect(JSON.parse(vi.mocked(fetch).mock.calls[0][1]!.body as string)).toEqual({ lat: 19.06, lon: 72.83 });
    } finally {
      restore();
    }
  });

  it("does not look up when the location fails", async () => {
    removeGeolocationStub();
    const restore = stubGeolocation((_ok, onErr) => onErr!(positionError(1)));
    vi.stubGlobal("fetch", vi.fn());
    try {
      await expect(findMyWard()).rejects.toEqual({ kind: "denied" });
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      restore();
    }
  });
});
