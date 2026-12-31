import { validate, type Dataset, type Row } from "./engine.ts";
import { LEAD_BUCKETS_H } from "../web/src/lib/data/fusion/temp-uncertainty.ts";

export type Reference = {stationId:string; validAt:string; observedC:number; observedAvailableAt:string};
export type ArchivedForecast = {stationId:string; source:string; runId:string; initializedAt:string; issuedAt:string; availableAt:string; validAt:string; valueC:number; evidence:string};

function utc(s:string):string {
  // Explicit UTC or offset; never interpret an archive timestamp in the host timezone.
  if(typeof s!=="string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(s)||!Number.isFinite(Date.parse(s))) throw new Error("invalid timestamp");
  return new Date(s).toISOString();
}
function range(c:number){return Number.isFinite(c)&&c>=-90&&c<=60;}

/** DWD CDC hourly air temperature text, already extracted from a source ZIP.
 * Availability is evidence supplied by caller: archive retrieval time is conservative;
 * never assume the observation was available precisely when measured. */
export function parseDwd(text:string, stationId:string, availableAt:string):Reference[] {
  const available=utc(availableAt);
  const [header,...lines]=text.trim().split(/\r?\n/);
  const fields=header.split(";").map(s=>s.trim());
  const col=(s:string)=>{const i=fields.indexOf(s);if(i<0)throw new Error("missing "+s);return i;};
  const id=col("STATIONS_ID"),time=col("MESS_DATUM"),qn=col("QN_9"),temp=col("TT_TU");
  const results:Reference[]=[];const seen=new Set<string>();
  for(const line of lines){
    if(!line.trim())continue;
    const row=line.split(";").map(s=>s.trim());
    if(!/^\d+$/.test(row[id]??"")||row[id].padStart(5,"0")!==stationId)throw new Error("station mismatch");
    const s=row[time];if(!/^\d{10}$/.test(s??""))throw new Error("invalid DWD timestamp");
    const validAt=utc(s.slice(0,4)+"-"+s.slice(4,6)+"-"+s.slice(6,8)+"T"+s.slice(8,10)+":00:00Z");
    if(validAt.replace(/[-:T]/g,"").slice(0,10)!==s || seen.has(validAt))throw new Error("invalid or duplicate DWD hour");
    seen.add(validAt);
    const value=Number(row[temp]);
    if(![3,5,7,8,9,10].includes(Number(row[qn]))||!row[temp]||!range(value))continue;
    if(available<validAt)throw new Error("observation availability before measurement");
    results.push({stationId,validAt,observedC:value,observedAvailableAt:available});
  }
  return results;
}

/** NEA v2 response: accept only the unique exact timestamp, no nearest-reading substitution. */
export function parseNea(raw:unknown, requestedAt:string, availableAt:string):Reference[] {
  const res=raw as {code:number;data:{readingUnit:string;readings:{timestamp:string;data:{stationId:string;value:number}[]}[];stations:{id:string}[]}};
  const validAt=utc(requestedAt), available=utc(availableAt);
  if(res?.code!==0||res.data?.readingUnit!=="deg C"||!Array.isArray(res.data.readings)||!Array.isArray(res.data.stations)||available<validAt)throw new Error("invalid NEA response");
  const exact=res.data.readings.filter(r=>utc(r.timestamp)===validAt);
  if(exact.length!==1)throw new Error("no unique exact NEA timestamp");
  const ids=new Set(res.data.stations.map(s=>s.id)),seen=new Set<string>();
  const out:Reference[]=[];
  for(const o of exact[0].data){
    if(!ids.has(o.stationId)||seen.has(o.stationId))throw new Error("unknown or duplicate NEA station");
    seen.add(o.stationId);
    if(typeof o.value!=="number"||o.value<0||o.value>50||!Number.isFinite(o.value))continue;
    out.push({stationId:o.stationId,validAt,observedAvailableAt:available,observedC:o.value});
  }
  return out;
}

/** Join only at identical station and valid UTC hour. Captured runs require evidence and availability;
 * historical stitched forecasts and previous-run day offsets cannot be relabelled exact issue times. */
export function pairHistory(city:string,tz:string,refs:Reference[],forecasts:ArchivedForecast[],provenance:string[]):Dataset {
  const observations=new Map<string,Reference>();
  for(const r of refs){
    const normalized={...r,validAt:utc(r.validAt),observedAvailableAt:utc(r.observedAvailableAt)};
    const key=JSON.stringify([r.stationId,normalized.validAt]);
    if(observations.has(key)||normalized.observedAvailableAt<normalized.validAt||!range(r.observedC))throw new Error("invalid or duplicate reference");
    observations.set(key,normalized);
  }
  const pairs=new Map<string,Row>();
  const allEvidence=new Set(provenance);
  for(const f of forecasts){
    const initialized=utc(f.initializedAt), issued=utc(f.issuedAt), available=utc(f.availableAt), valid=utc(f.validAt);
    const lead=(Date.parse(valid)-Date.parse(issued))/3600000;
    if(!f.runId?.trim()||!f.evidence?.trim()||initialized>available||available>issued||
       !(LEAD_BUCKETS_H as readonly number[]).includes(lead)||!range(f.valueC))throw new Error("missing run evidence or invalid archive chronology/lead");
    const obs=observations.get(JSON.stringify([f.stationId,valid]));if(!obs)continue;
    const key=JSON.stringify([f.stationId,issued,valid]);
    const row=pairs.get(key)??{...obs,issuedAt:issued,forecasts:[]};
    row.forecasts.push({source:f.source,valueC:f.valueC,availableAt:available});pairs.set(key,row);
    allEvidence.add(f.evidence);
  }
  const rows=[...pairs.values()].sort((a,b)=>a.validAt.localeCompare(b.validAt)||a.stationId.localeCompare(b.stationId)||a.issuedAt.localeCompare(b.issuedAt));
  for(const r of rows)r.forecasts.sort((a,b)=>a.source.localeCompare(b.source));
  const result:Dataset={schema:1,city,tz,kind:"observations",provenance:[...allEvidence].sort(),rows};
  validate(result);return result;
}
