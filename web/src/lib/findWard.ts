// Browser side of "where am I": ask for the position on a tap, round it, and ask POST /api/locate which ward or city it is in.
// Failures are typed so the caller can word each one; this file holds no copy.

export type LocateFailureKind = "unsupported" | "denied" | "unavailable" | "timeout" | "lookup";

export interface LocateFailure {
  kind: LocateFailureKind;
}

export type LocateAnswer =
  | { level: "ward"; city: string; ward: { id: string; name: string } }
  | { level: "city"; city: string; ward: null }
  | { level: "none"; city: null; ward: null; nearest: { city: string; distanceKm: number } };

export function isLocateFailure(value: unknown): value is LocateFailure {
  return typeof value === "object" && value !== null && "kind" in value && typeof (value as LocateFailure).kind === "string";
}

function positionErrorKind(error: GeolocationPositionError): LocateFailure {
  // GeolocationPositionError codes are 1 (denied), 2 (unavailable), 3 (timeout).
  if (error.code === 1) return { kind: "denied" };
  if (error.code === 3) return { kind: "timeout" };
  return { kind: "unavailable" };
}

export interface LatLng {
  lat: number;
  lng: number;
}

/** Called from a click handler only, so the permission prompt belongs to a user gesture. A cached fix up to 5 minutes old is fine. */
export function requestLocation(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      reject({ kind: "unsupported" } satisfies LocateFailure);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
      (error) => reject(positionErrorKind(error)),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 }
    );
  });
}

/** 3 decimals is about 110 m: enough for a ward, and the exact fix never leaves the device. */
const round3 = (x: number) => Math.round(x * 1000) / 1000;

/** POST /api/locate. Outside every covered city is an answer (level "none"), not a failure. */
export async function lookupWard(lat: number, lng: number): Promise<LocateAnswer> {
  let res: Response;
  try {
    res = await fetch("/api/locate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lat: round3(lat), lon: round3(lng) }) });
  } catch {
    throw { kind: "lookup" } satisfies LocateFailure;
  }
  if (!res.ok) throw { kind: "lookup" } satisfies LocateFailure;
  const data = (await res.json().catch(() => null)) as (LocateAnswer & { schema?: number }) | null;
  if (!data || !["ward", "city", "none"].includes(data.level)) throw { kind: "lookup" } satisfies LocateFailure;
  return data;
}

/** The whole flow: a location fix, then the lookup. Rejects with a {@link LocateFailure}. */
export async function findMyWard(): Promise<LocateAnswer> {
  const { lat, lng } = await requestLocation();
  return lookupWard(lat, lng);
}
