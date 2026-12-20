// Liljegren WBGT (Liljegren et al. 2008, doi 10.1080/15459620802310770), ported by hand from ECMWF thermofeel `liljegren.py` (Apache-2.0), verified against
// its expected values (liljegren.test.ts, docs/DATA_SOURCES.md). Kelvin inside the solvers, degrees C at the API, pressure hPa, wind m/s, radiation W/m2.

const STEFANB = 5.6696e-8;
const CP = 1003.5;
const M_AIR = 28.97;
const M_H2O = 18.015;
const R_GAS = 8314.34;
const R_AIR = R_GAS / M_AIR;
const PR = CP / (CP + 1.25 * R_AIR);
const RATIO = (CP * M_AIR) / M_H2O;
const EMIS_WICK = 0.95;
const ALB_WICK = 0.4;
const D_WICK = 0.007;
const L_WICK = 0.0254;
const EMIS_GLOBE = 0.95;
const ALB_GLOBE = 0.05;
const D_GLOBE = 0.0508;
const EMIS_SFC = 0.999;
const ALB_SFC = 0.45;
/** cos(89.5 deg): below this the sun is treated as down. */
const CZA_MIN = 0.00873;
const MIN_SPEED = 0.13;
const CONVERGENCE = 0.02;
const MAX_ITER = 500;
/** KNMI minimum 10 m wind, m/s. */
export const MIN_WIND_10M = 0.62;

// Pasquill-Gifford stability lookup: rows = wind bins, columns = radiation/night bins.
const LSRDT: ReadonlyArray<ReadonlyArray<number>> = [
  [1, 1, 2, 4, 0, 5, 6, 0],
  [1, 2, 3, 4, 0, 5, 6, 0],
  [2, 2, 3, 4, 0, 4, 4, 0],
  [3, 3, 4, 4, 0, 0, 0, 0],
  [3, 4, 4, 4, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
];
const URBAN_EXP = [0.15, 0.15, 0.2, 0.25, 0.3, 0.3];

/** Saturation vapour pressure over water, hPa (Buck 1981). */
export function esat(tk: number): number {
  const y = (tk - 273.15) / (tk - 32.18);
  return 1.004 * 6.1121 * Math.exp(17.502 * y);
}

function dewPointK(e: number): number {
  const z = Math.log(e / (6.1121 * 1.004));
  return 273.15 + (240.97 * z) / (17.502 - z);
}

function viscosity(tk: number): number {
  const sigma = 3.617;
  const tr = tk / 97.0;
  const omega = ((tr - 2.9) / 0.4) * -0.034 + 1.048;
  return (2.6693e-6 * Math.sqrt(M_AIR * tk)) / (sigma * sigma * omega);
}

function thermalCond(tk: number): number {
  return (CP + 1.25 * R_AIR) * viscosity(tk);
}

function diffusivity(tk: number, pair: number): number {
  const pcritAir = 36.4;
  const pcritH2o = 218.0;
  const tcritAir = 132.0;
  const tcritH2o = 647.3;
  const a = 3.64e-4;
  const b = 2.334;
  const pcrit13 = (pcritAir * pcritH2o) ** (1 / 3);
  const tcrit512 = (tcritAir * tcritH2o) ** (5 / 12);
  const tcrit12 = Math.sqrt(tcritAir * tcritH2o);
  const mmix = Math.sqrt(1 / M_AIR + 1 / M_H2O);
  const patm = pair / 1013.25;
  return ((a * (tk / tcrit12) ** b * pcrit13 * tcrit512 * mmix) / patm) * 1e-4;
}

function evap(tk: number): number {
  return ((313.15 - tk) / 30.0) * -71100.0 + 2.4073e6;
}

function emisAtm(tk: number, rhFrac: number): number {
  return 0.575 * (rhFrac * esat(tk)) ** 0.143;
}

function hSphere(tk: number, pair: number, speed: number): number {
  const density = (pair * 100) / (R_AIR * tk);
  const re = (Math.max(speed, MIN_SPEED) * density * D_GLOBE) / viscosity(tk);
  const nu = 2.0 + 0.6 * Math.sqrt(re) * PR ** 0.3333;
  return (nu * thermalCond(tk)) / D_GLOBE;
}

function hCylinder(tk: number, pair: number, speed: number): number {
  const a = 0.56;
  const b = 0.281;
  const c = 0.4;
  const density = (pair * 100) / (R_AIR * tk);
  const re = (Math.max(speed, MIN_SPEED) * density * D_WICK) / viscosity(tk);
  const nu = b * re ** (1 - c) * PR ** (1 - a);
  return (nu * thermalCond(tk)) / D_WICK;
}

/** Globe temperature, degrees C. NaN if the iteration does not converge. */
export function solveGlobe(taK: number, rhFrac: number, pair: number, speed: number, solar: number, fdir: number, cza: number): number {
  const tsfc = taK;
  const emis = emisAtm(taK, rhFrac);
  const czaSafe = cza > CZA_MIN ? cza : 1.0;
  const beam = fdir > 0 ? fdir * (1 / (2 * czaSafe) - 1) : 0;
  let tgPrev = taK;
  for (let i = 0; i < MAX_ITER; i++) {
    const tref = 0.5 * (tgPrev + taK);
    const h = hSphere(tref, pair, speed);
    const tgNew =
      (0.5 * (emis * taK ** 4 + EMIS_SFC * tsfc ** 4) -
        (h / (STEFANB * EMIS_GLOBE)) * (tgPrev - taK) +
        (solar / (2 * STEFANB * EMIS_GLOBE)) * (1 - ALB_GLOBE) * (beam + 1 + ALB_SFC)) **
      0.25;
    if (Math.abs(tgNew - tgPrev) < CONVERGENCE) return tgNew - 273.15;
    tgPrev = 0.9 * tgPrev + 0.1 * tgNew;
  }
  return Number.NaN;
}

/** Natural wet-bulb temperature, degrees C (rad = 1). NaN if the iteration does not converge. */
export function solveNaturalWetBulb(taK: number, rhFrac: number, pair: number, speed: number, solar: number, fdir: number, cza: number): number {
  const rad = 1.0;
  const tsfc = taK;
  const czaSafe = cza > CZA_MIN ? cza : 1.0;
  const sza = Math.acos(Math.min(1, Math.max(-1, czaSafe)));
  const emis = emisAtm(taK, rhFrac);
  const eair = rhFrac * esat(taK);
  let twPrev = dewPointK(eair);
  for (let i = 0; i < MAX_ITER; i++) {
    const tref = 0.5 * (twPrev + taK);
    const h = hCylinder(tref, pair, speed);
    const fatm =
      STEFANB * EMIS_WICK * (0.5 * (emis * taK ** 4 + EMIS_SFC * tsfc ** 4) - twPrev ** 4) +
      (1 - ALB_WICK) *
        solar *
        ((1 - fdir) * (1 + (0.25 * D_WICK) / L_WICK) + fdir * (Math.tan(sza) / Math.PI + (0.25 * D_WICK) / L_WICK) + ALB_SFC);
    const ewick = esat(twPrev);
    const density = (pair * 100) / (R_AIR * tref);
    const sc = viscosity(tref) / (density * diffusivity(tref, pair));
    const twNew = taK - (evap(tref) / RATIO) * ((ewick - eair) / (pair - ewick)) * (PR / sc) ** 0.56 + (fatm / h) * rad;
    if (Math.abs(twNew - twPrev) < CONVERGENCE) return twNew - 273.15;
    twPrev = 0.9 * twPrev + 0.1 * twNew;
  }
  return Number.NaN;
}

/** 10 m to 2 m wind via the stability-dependent profile. Floored at 0.13 m/s. */
export function windSpeed2m(va10: number, cossza: number, ssrdWm2: number): number {
  const day = cossza > 0;
  const col = day ? (ssrdWm2 >= 925 ? 0 : ssrdWm2 >= 675 ? 1 : ssrdWm2 >= 175 ? 2 : 3) : 5;
  const rowDay = va10 >= 6 ? 4 : va10 >= 5 ? 3 : va10 >= 3 ? 2 : va10 >= 2 ? 1 : 0;
  const rowNight = va10 >= 2.5 ? 2 : va10 >= 2 ? 1 : 0;
  const cls = LSRDT[day ? rowDay : rowNight][col];
  // The reference indexes URBAN_EXP[cls - 1]; cls is never 0 for any reachable cell.
  const p = URBAN_EXP[cls - 1];
  return Math.max(va10 * (2 / 10) ** p, MIN_SPEED);
}

export type LiljegrenInput = {
  tempC: number;
  rhPct: number;
  pressureHPa: number;
  /** 10 m wind, m/s. */
  wind10Ms: number;
  /** Downward shortwave at the surface (global horizontal), W/m2. */
  ssrdWm2: number;
  /** Fraction of ssrd that is direct beam, 0-1. */
  fdir: number;
  /** Cosine of the solar zenith angle. */
  cossza: number;
};

export type LiljegrenResult = {
  /** Outdoor WBGT in sun: 0.7 Tnw + 0.2 Tg + 0.1 Ta. Null where the solver did not converge. */
  sunC: number | null;
  /** WBGT with no solar load: 0.7 Tnw + 0.3 Tg (ISO 7243 form), same wind, solar set to 0. */
  shadeC: number | null;
  /** Natural wet bulb in sun, globe in sun (degrees C), for diagnostics. */
  tnwC: number | null;
  tgC: number | null;
};

const fin = (x: number): number | null => (Number.isFinite(x) ? x : null);

export function liljegrenWbgt(inp: LiljegrenInput): LiljegrenResult {
  const taK = inp.tempC + 273.15;
  const rh = inp.rhPct / 100;
  const fdir = inp.cossza < CZA_MIN ? 0 : Math.min(0.9, Math.max(0, inp.fdir));
  const va = Math.max(inp.wind10Ms, MIN_WIND_10M);
  const speed = windSpeed2m(va, inp.cossza, inp.ssrdWm2);

  const tg = solveGlobe(taK, rh, inp.pressureHPa, speed, inp.ssrdWm2, fdir, inp.cossza);
  const tnw = solveNaturalWetBulb(taK, rh, inp.pressureHPa, speed, inp.ssrdWm2, fdir, inp.cossza);
  const tg0 = solveGlobe(taK, rh, inp.pressureHPa, speed, 0, 0, inp.cossza);
  const tnw0 = solveNaturalWetBulb(taK, rh, inp.pressureHPa, speed, 0, 0, inp.cossza);
  return {
    sunC: fin(0.1 * inp.tempC + 0.2 * tg + 0.7 * tnw),
    shadeC: fin(0.3 * tg0 + 0.7 * tnw0),
    tnwC: fin(tnw),
    tgC: fin(tg),
  };
}
