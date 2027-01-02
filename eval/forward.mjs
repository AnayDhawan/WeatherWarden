/** Offline forward-verification journal: one immutable capture and one outcome per forecast key.
 * Server scheduling/reference qualification are deliberately separate. Never import replay as live. */
import {createHash,randomUUID} from "node:crypto";
import {mkdirSync,writeFileSync,readFileSync,linkSync,unlinkSync,readdirSync} from "node:fs";
import {join} from "node:path";
const canonical=t=>typeof t==="string"&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString()===t;
const temp=v=>typeof v==="number"&&Number.isFinite(v)&&v>=-90&&v<=60;
const identifier=s=>typeof s==="string"&&/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,99}$/.test(s);
const requireId=id=>{if(typeof id!=="string"||!/^[a-f0-9]{64}$/.test(id))throw new Error("invalid forecast id");};
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
// Write completely before atomic no-replace link. Duplicate payloads are idempotent.
function immutable(dir,id,value,keys){
 mkdirSync(dir,{recursive:true});
 const path=join(dir,id+".json"),tmp=join(dir,"."+randomUUID()+".tmp");
 const bytes=JSON.stringify(value)+"\n";
 try{
   writeFileSync(tmp,bytes,{flag:"wx",mode:0o600,flush:true});
   try{linkSync(tmp,path);}
   catch(e){
     if(e.code!=="EEXIST")throw e;
     const existing=JSON.parse(readFileSync(path,"utf8"));
     if(!keys.every(k=>existing[k]===value[k]))throw new Error("conflicting immutable record");
     return existing;
   }
   return value;
 }finally{try{unlinkSync(tmp);}catch(e){if(e.code!=="ENOENT")throw e;}}
}
export function captureForecast(root,f,now=new Date()){
 const capturedAt=now.toISOString();
 const {city,stationId,method,issuedAt,validAt,valueC,source,kind}=f;
 if(![city,stationId,method,source].every(identifier)||kind!=="live"||
    !canonical(issuedAt)||!canonical(validAt)||issuedAt>capturedAt||validAt<=capturedAt||!temp(valueC))
   throw new Error("invalid, late or replay forecast");
 const id=hash([city,stationId,method,issuedAt,validAt]);
 return immutable(join(root,"issued"),id,{id,city,stationId,method,issuedAt,validAt,valueC,source,kind,capturedAt},
 ["id","city","stationId","method","issuedAt","validAt","valueC","source","kind"]);
}
export function attachObservation(root,id,o,now=new Date()){
 requireId(id);
 const f=JSON.parse(readFileSync(join(root,"issued",id+".json"),"utf8"));
 const verifiedAt=now.toISOString();
 if(o.city!==f.city||o.stationId!==f.stationId||o.validAt!==f.validAt||
    o.kind!=="station-observation"||o.qcPassed!==true||!identifier(o.source)||!temp(o.valueC)||
    !canonical(o.availableAt)||o.availableAt<o.validAt||o.availableAt>verifiedAt||
    f.capturedAt>=o.validAt||verifiedAt<o.validAt) throw new Error("observation is not a later matching QC-passed reading");
 return immutable(join(root,"verified"),id,{id,city:o.city,stationId:o.stationId,validAt:o.validAt,source:o.source,observedC:o.valueC,availableAt:o.availableAt,verifiedAt},
 ["id","city","stationId","validAt","source","observedC","availableAt"]);
}
function records(dir){try{return readdirSync(dir).filter(n=>/^[a-f0-9]{64}\.json$/.test(n)).sort().map(n=>JSON.parse(readFileSync(join(dir,n),"utf8")));}catch(e){if(e.code==="ENOENT")return [];throw e;}}
/** Metrics stay private research output. 200 distinct hours per city/method/exact lead, never pooled across strata. */
export function rollingSummary(root,from,to,qualifiedStations={}){
 if(!canonical(from)||!canonical(to)||from>=to)throw new Error("invalid time window");
 const issued=records(join(root,"issued")).filter(f=>f.validAt>=from&&f.validAt<to);
 const observed=new Map(records(join(root,"verified")).map(o=>[o.id,o]));
 const groups=new Map();
 for(const f of issued){
  const leadH=(Date.parse(f.validAt)-Date.parse(f.capturedAt))/3600000;
  // Actual capture lead is often fractional: stratify by issued decision lead in hours and report capture lag.
  const decisionLeadH=(Date.parse(f.validAt)-Date.parse(f.issuedAt))/3600000;
  const key=JSON.stringify([f.city,f.method,decisionLeadH]);const g=groups.get(key)??{city:f.city,method:f.method,leadH:decisionLeadH,nIssued:0,paired:[],captureLeads:[]};
  g.nIssued++;g.captureLeads.push(leadH);
  const o=observed.get(f.id);if(o)g.paired.push({f,o,error:f.valueC-o.observedC});
  groups.set(key,g);
 }
 return [...groups.values()].map(g=>{
  const nHours=new Set(g.paired.map(p=>p.f.validAt)).size;
  const qualified=g.paired.length>0&&g.paired.every(p=>qualifiedStations[g.city]?.includes(p.f.stationId));
  const abs=g.paired.map(p=>Math.abs(p.error)).sort((a,b)=>a-b);
  const nPairs=abs.length;
  const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
  return {city:g.city,method:g.method,leadH:g.leadH,nIssued:g.nIssued,nPairs,nHours,
   captureLeadMinH:Math.min(...g.captureLeads),status:!qualified?"unvalidated":nHours<200?"insufficient-data":"research-only",
   metrics:qualified&&nHours>=200?{maeC:mean(abs),rmseC:Math.sqrt(mean(g.paired.map(p=>p.error**2))),biasC:mean(g.paired.map(p=>p.error)),p90AbsC:abs[Math.ceil(.9*nPairs)-1]}:null};
 }).sort((a,b)=>a.city.localeCompare(b.city)||a.method.localeCompare(b.method)||a.leadH-b.leadH);
}
