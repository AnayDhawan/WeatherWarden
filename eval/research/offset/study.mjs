/** Research-only retrospective offset benchmark; not issued forecasts. Run with node --import ./eval/register.mjs.
 * Input from prepare.py (official DWD and Open-Meteo pinned archives). No public accuracy output. */
import { readFileSync, writeFileSync } from "node:fs";
import { fuseForecast } from "../../../web/src/lib/data/fusion/temp-forecast.ts";
const methods=["M0","M1","M2","M3","M4"],leads=[0,24,48,72],HOUR=3600000;
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const quantile=(a,p)=>[...a].sort((a,b)=>a-b)[Math.max(0,Math.ceil(p*a.length)-1)];
const finite=v=>typeof v==="number"&&Number.isFinite(v);
const month=t=>Number(t.slice(5,7));
const input=JSON.parse(readFileSync(process.argv[2],"utf8"));
const groups=new Map();
const threshold=new Map();
for(const city of new Set(input.map(x=>x.city))){
 const train=input.filter(s=>s.city===city).flatMap(s=>s.observed.filter((x,i)=>finite(x)&&month(s.time[i])===1));
 threshold.set(city,quantile(train,.95));
}
for(const s of input){
 for(const lead of leads){
  const models=s.models,values=s.forecast[lead];
  const train=s.time.map((t,i)=>i).filter(i=>month(s.time[i])===1&&finite(s.observed[i])&&values.every(v=>finite(v[i])));
  if(train.length<200)continue;
  const stats={};
  for(let m=1;m<models.length;m++){
   const h=Array.from({length:24},()=>[]);
   for(const i of train) h[s.hour[i]].push(values[m][i]-s.observed[i]);
   stats["model:"+models[m]]={mae:{[lead]:mean(train.map(i=>Math.abs(values[m][i]-s.observed[i])))},biasByHour:h.map(a=>a.length?{bias:mean(a),n:a.length}:undefined)};
  }
  const climate=Array.from({length:24},(_,h)=>{const a=train.filter(i=>s.hour[i]===h).map(i=>s.observed[i]);return a.length?mean(a):null;});
  const rows=s.time.map((t,i)=>({t,i,y:s.observed[i]})).filter(r=>month(r.t)>=2);
  const key=s.city+"|"+lead;
  const g=groups.get(key)??{city:s.city,lead,expected:0,reference:0,complete:0,records:[]};
  g.expected+=rows.length;g.reference+=rows.filter(r=>finite(r.y)).length;
  // Group valid-hour points so the production lead bucket stays exactly the nominal offset.
  // This clock is ONLY a function argument for selecting the bucket; no issue event is asserted or emitted.
  const chunks=lead===0?3:24;
  for(let k=0;k<rows.length;k+=chunks){
   const chunk=rows.slice(k,k+chunks), common=chunk.filter(r=>finite(r.y)&&values.every(v=>finite(v[r.i])));
   if(!common.length)continue;
   const sources=models.map((model,m)=>({source:"model:"+model,points:common.map(r=>({t:r.t,tempC:values[m][r.i]})),qcPassRate:1,fresh:m!==0}));
   const ctx={issuedAt:new Date(Date.parse(chunk[0].t)-lead*HOUR),tz:s.tz,baselineSource:"model:best_match",sources};
   const p=methods.map(m=>fuseForecast(m,{...ctx,...(["M2","M3","M4"].includes(m)?{stats}:{})}).points);
   for(let j=0;j<common.length;j++){
    const r=common[j];if(p.some(a=>a[j]?.t!==r.t||!finite(a[j].tempC)))throw new Error("unaligned fusion");
    const prior=s.observed[r.i-lead-1];g.records.push({station:s.station,t:r.t,month:month(r.t),y:r.y,hot:r.y>=threshold.get(s.city),p:p.map(a=>a[j].tempC),persist:finite(prior)?prior:null,clim:climate[s.hour[r.i]]});
   }
   g.complete+=common.length;
  }
  groups.set(key,g);
 }
 console.log("evaluated",s.city,s.station);
}
const distinct=a=>new Set(a.map(r=>r.t)).size;
function scores(rs,m){
 const nHours=distinct(rs),hot=rs.filter(r=>r.hot),nHotHours=distinct(hot);
 const e=rs.map(r=>r.p[m]-r.y),a=e.map(Math.abs);
 const skill=k=>{const q=rs.filter(r=>finite(r[k]));if(distinct(q)<200)return null;const den=mean(q.map(r=>Math.abs(r[k]-r.y)));return den>0?1-mean(q.map(r=>Math.abs(r.p[m]-r.y)))/den:null;};
 return {n:rs.length,nHours,nHotHours,mae:nHours>=200?mean(a):null,rmse:nHours>=200?Math.sqrt(mean(e.map(v=>v*v))):null,bias:nHours>=200?mean(e):null,p90:nHours>=200?quantile(a,.9):null,hotBias:nHotHours>=200?mean(hot.map(r=>r.p[m]-r.y)):null,skillPersistence:skill("persist"),skillClimatology:skill("clim")};
}
const result=[];
for(const g of groups.values()){
 const sel=g.records.filter(r=>r.month===2),cal=g.records.filter(r=>r.month===3),test=g.records.filter(r=>r.month>=4);
 const selection=methods.map((_,m)=>scores(sel,m)),evaluation=methods.map((_,m)=>scores(test,m));
 let winner=null;
 if(selection[0].mae!==null&&selection[0].hotBias!==null){
  winner=0;
  for(let m=1;m<methods.length;m++)if(selection[m].mae!==null&&selection[m].hotBias!==null&&Math.abs(selection[m].hotBias)<=Math.abs(selection[0].hotBias)&&selection[m].mae<selection[winner].mae-1e-12)winner=m;
 }
 let band=null;
 const spring=test.filter(r=>r.month===4||r.month===5);
 if(winner!==null&&distinct(cal)>=200&&distinct(spring)>=200){
  const err=cal.map(r=>Math.abs(r.p[winner]-r.y)).sort((a,b)=>a-b),radius=err[Math.min(err.length-1,Math.ceil(.8*(err.length+1))-1)];
  const coverage=spring.filter(r=>Math.abs(r.p[winner]-r.y)<=radius+1e-12).length/spring.length;
  band={season:"MAM",radius,coverage,calibrationHours:distinct(cal),testHours:distinct(spring),passes:coverage>=.8};
 }
 result.push({city:g.city,lead:g.lead,reference:g.reference,expected:g.expected,complete:g.complete,hotThresholdC:threshold.get(g.city),selection:Object.fromEntries(methods.map((m,i)=>[m,selection[i]])),test:Object.fromEntries(methods.map((m,i)=>[m,evaluation[i]])),selected:winner===null?null:methods[winner],band,summerBand:null});
}
writeFileSync(process.argv[3],JSON.stringify({status:"retrospective-research-only",methods,models:input[0].models,train:"Jan",selection:"Feb",calibration:"Mar",test:"Apr-Jun 2026",results:result},null,2)+"\n");
