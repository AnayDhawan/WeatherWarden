import { describe, expect, it } from "vitest";
import { estimateSpatialTemperature } from "./temp-spatial";
import type { Observation } from "../types";
const validAt="2026-01-01T10:00:00Z";
const opts={validAt,now:new Date(validAt),radiusKm:50,maxAgeMin:60};
const target={lat:0,lon:0,elevM:200};
const station=(stationId:string,lat:number,lon:number,value=30,elevM:number|undefined=100):Observation=>
  ({stationId,source:"test",lat,lon,value,elevM,validAt,variable:"temp_c",windowMin:0,flags:[]});
const triangle=[station("a",-.1,-.1),station("b",-.1,.1),station("c",.15,0)];
describe("experimental spatial reconstruction",()=>{
  it("reconstructs a constant lapse field and normalized nonnegative weights",()=>{
    const r=estimateSpatialTemperature(target,triangle,opts);
    expect(r.method).toBe("fixed-lapse-idw/1");
    expect(r.tempC).toBeCloseTo(29.35,10);
    expect(r.used.reduce((n,s)=>n+s.weight,0)).toBeCloseTo(1);
    expect(r.used.every(s=>s.weight>0)).toBe(true);
  });
  it("does not invent elevation; uses plain IDW",()=>{
    const r=estimateSpatialTemperature({...target,elevM:undefined},triangle,opts); expect(r.method).toBe("idw/1"); expect(r.tempC).toBeCloseTo(30);
  });
  it("refuses sparse, collinear, or outside-hull network",()=>{
    expect(estimateSpatialTemperature(target,triangle.slice(0,2),opts).status).toBe("insufficient-stations");
    expect(estimateSpatialTemperature(target,[station("a",0,-.1),station("b",0,.1),station("c",0,.2)],opts).tempC).toBeNull();
    expect(estimateSpatialTemperature({...target,lat:.2},triangle,opts).status).toBe("outside-hull");
  });
  it("rejects stale, asynchronous, flagged and averaged readings",()=>{
    for(const bad of [{validAt:"2026-01-01T09:00:00Z"},{flags:["qc:range"]},{windowMin:60},{value:NaN}]) {
      expect(estimateSpatialTemperature(target,[...triangle.slice(0,2),{...triangle[2],...bad}],opts).tempC).toBeNull();
    }
    expect(estimateSpatialTemperature(target,triangle,{...opts,now:new Date("2026-01-01T11:01:00Z")}).tempC).toBeNull();
  });
  it("collapses physical sites even within one provider, deterministically",()=>{
    const input=[...triangle,station("z",-.1001,-.1001,99)];
    expect(estimateSpatialTemperature(target,input,opts)).toEqual(estimateSpatialTemperature(target,[...input].reverse(),opts));
    expect(estimateSpatialTemperature(target,input,opts).n).toBe(3);
  });
  it("does not average conflicting duplicate station measurements",()=>{
    expect(estimateSpatialTemperature(target,[...triangle,{...triangle[0],value:25}],opts).tempC).toBeNull();
  });
});
