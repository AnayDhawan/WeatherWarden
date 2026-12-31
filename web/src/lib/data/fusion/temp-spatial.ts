// Experimental station reconstruction, not a forecast or a replacement for the city aggregate.
// Simultaneous QC-passed observations only; never infer ward accuracy from station density.
import type { Observation } from "../types";
import { qcPassed } from "../qc/temp";
import { distanceKm } from "./temp-now";

export type SpatialTarget = { lat: number; lon: number; elevM?: number };
export type SpatialOptions = {
  validAt: string;
  now: Date;
  radiusKm: number;
  maxAgeMin: number;
  /** Fixed before evaluation; p=2 is the untrained IDW baseline. */
  exponent?: 1 | 2 | 3;
};
export type SpatialResult = {
  tempC: number | null;
  method: "fixed-lapse-idw/1" | "idw/1" | "none";
  status: "interpolation" | "outside-hull" | "insufficient-stations";
  n: number;
  nearestKm: number | null;
  validAt: string;
  used: { source: string; stationId: string; weight: number }[];
};

const coords = (p: SpatialTarget) => Number.isFinite(p.lat) && Number.isFinite(p.lon) &&
  Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180;
const altitude = (z: number | undefined): z is number => z !== undefined && Number.isFinite(z) && z >= -500 && z <= 9000;
type XY = readonly [number, number];
const cross = (a: XY, b: XY, c: XY) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);

/** Local tangent-plane convex hull; degenerate/collinear networks have no area. */
function enclosed(target: SpatialTarget, stations: Observation[]): boolean {
  const scale = Math.cos(target.lat*Math.PI/180);
  const pts: XY[] = stations.map(s => [(((s.lon-target.lon+540)%360)-180)*scale, s.lat-target.lat]);
  pts.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
  const chain = (ps: XY[]) => {
    const hull: XY[]=[];
    for (const p of ps) {
      while (hull.length>=2 && cross(hull[hull.length-2],hull[hull.length-1],p)<=1e-12) hull.pop();
      hull.push(p);
    }
    return hull.slice(0,-1);
  };
  const hull = [...chain(pts), ...chain([...pts].reverse())];
  return hull.length>=3 && hull.every((p,i)=>cross(p,hull[(i+1)%hull.length],[0,0])>=-1e-12);
}

export function estimateSpatialTemperature(target: SpatialTarget, observations: readonly Observation[], options: SpatialOptions): SpatialResult {
  const { validAt, now, radiusKm, maxAgeMin, exponent=2 } = options;
  const time=Date.parse(validAt), age=(now.getTime()-time)/60000;
  if (!coords(target) || !Number.isFinite(age) || age<0 || !Number.isFinite(radiusKm) || radiusKm<=0 ||
      !Number.isFinite(maxAgeMin) || maxAgeMin<0 || ![1,2,3].includes(exponent)) throw new Error("invalid spatial request");
  const eligible = observations.filter(o=>o.variable==="temp_c" && Date.parse(o.validAt)===time &&
    o.windowMin===0 && age<=maxAgeMin && coords(o) && qcPassed(o) && Number.isFinite(o.value) &&
    o.value>=-90 && o.value<=60 && distanceKm(target.lat,target.lon,o.lat,o.lon)<=radiusKm);
  // Stable order, reject conflicting copies of a station at the same instant.
  const groups = new Map<string, Observation[]>();
  for (const ob of eligible) {
    const key=JSON.stringify([ob.source,ob.stationId]);
    groups.set(key,[...(groups.get(key)??[]),ob]);
  }
  const unique=[...groups.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).flatMap(([,xs])=>
    xs.every(x=>x.value===xs[0].value && x.lat===xs[0].lat && x.lon===xs[0].lon && x.elevM===xs[0].elevM)?[xs[0]]:[]);
  const kept: Observation[]=[];
  for (const s of unique) if (!kept.some(k=>distanceKm(k.lat,k.lon,s.lat,s.lon)<0.3)) kept.push(s);
  const distances=kept.map(s=>distanceKm(target.lat,target.lon,s.lat,s.lon));
  const common={validAt,n:kept.length,nearestKm:distances.length?Math.min(...distances):null};
  if (kept.length<3 || !enclosed(target,kept)) return {...common,tempC:null,method:"none",
    status:kept.length<3?"insufficient-stations":"outside-hull",used:[]};
  const lapse=altitude(target.elevM) && kept.every(s=>altitude(s.elevM));
  const raw=distances.map(d=>Math.max(0.1,d)**(-exponent));
  const sum=raw.reduce((a,b)=>a+b,0);
  const used=kept.map((s,i)=>({source:s.source,stationId:s.stationId,weight:raw[i]/sum}));
  const tempC=kept.reduce((v,s,i)=>v+used[i].weight*(s.value+(lapse?-6.5*(target.elevM!-s.elevM!)/1000:0)),0);
  return {...common,tempC,method:lapse?"fixed-lapse-idw/1":"idw/1",status:"interpolation",used};
}
