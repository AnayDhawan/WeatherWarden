// Gas unit conversion ppb <-> ug/m3 at a reference T and P per agency: ppb = ug/m3 * Vm / MW, Vm = R T / P. We store ug/m3 (CO mg/m3), AQI gas tables use ppb or ppm.
// us-epa (25 C, 760 mm Hg) is verified: 40 CFR Part 50 Appendix A-2, checked 2026-11-26 (0.053 ppm NO2 = 100 ug/m3, 50.11(c)). eu-293k (20 C) and india-298k (25 C)
// are unverified, so callers using them must add the flag `unit-reference-unverified`.
export type Gas = "o3" | "no2" | "so2" | "co";

export type Reference = {
  id: string;
  tempC: number;
  pressureKpa: number;
  verified: boolean;
  source: string;
};

export const REFERENCES = {
  "us-epa": {
    id: "us-epa",
    tempC: 25,
    pressureKpa: 101.325,
    verified: true,
    source: "40 CFR Part 50 Appendix A-2, https://www.ecfr.gov/current/title-40/part-50 (checked 2026-11-26)",
  },
  "eu-293k": { id: "eu-293k", tempC: 20, pressureKpa: 101.325, verified: false, source: "VERIFY: EU Directive 2008/50/EC" },
  "india-298k": { id: "india-298k", tempC: 25, pressureKpa: 101.325, verified: false, source: "VERIFY: CPCB" },
} as const satisfies Record<string, Reference>;

/** g/mol, conventional atomic weights (C 12.011, N 14.007, O 15.999, S 32.06). */
export const MOLAR_MASS: Readonly<Record<Gas, number>> = {
  o3: 47.997,
  no2: 46.005,
  so2: 64.058,
  co: 28.01,
};

const R = 8.314462618; // J / (mol K)

/** Litres per mole of an ideal gas at the reference. */
export function molarVolume(ref: Reference): number {
  return (R * (ref.tempC + 273.15)) / ref.pressureKpa;
}

export function ugm3ToPpb(gas: Gas, ugm3: number, ref: Reference): number {
  return (ugm3 * molarVolume(ref)) / MOLAR_MASS[gas];
}

export function ppbToUgm3(gas: Gas, ppb: number, ref: Reference): number {
  return (ppb * MOLAR_MASS[gas]) / molarVolume(ref);
}
