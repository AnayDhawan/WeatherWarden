import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluate, fitStats, holdoutStation, METHODS, summarize, validate, BASELINE, percentile } from "./engine.ts";
const H = 3600000, origin = Date.parse("2026-01-01T00:00:00Z");
const iso = h => new Date(origin+h*H).toISOString();
const row = (h,opts={}) => ({
  stationId:"S111", issuedAt:iso(h-3), validAt:iso(h), observedAvailableAt:iso(h+1), observedC:30,
  forecasts:[{source:BASELINE,valueC:40,availableAt:iso(h-3)},{source:"model:a",valueC:29,availableAt:iso(h-3)},{source:"model:b",valueC:31,availableAt:iso(h-3)}],
  ...opts,
});
const dataset = rows => ({schema:1,city:"singapore",tz:"Asia/Singapore",kind:"fixture",provenance:["synthetic mechanics test only"],rows});
test("reject lookahead, duplicate forecasts and wrong lead",()=>{
 for(const r of [
  row(30,{forecasts:[{source:"model:a",valueC:30,availableAt:iso(28)}]}),
  row(30,{issuedAt:iso(29)}),row(30,{issuedAt:iso(27.5),validAt:iso(30.5)}),row(30,{observedAvailableAt:iso(29)}),
  row(30,{forecasts:[{source:"model:a",valueC:30,availableAt:iso(27)},{source:"model:a",valueC:31,availableAt:iso(27)}]}),
 ]) assert.throws(()=>validate(dataset([r])));
 assert.throws(()=>validate(dataset([row(30),row(30)])));
});
test("reject observation disagreement across leads, bad units and missing timestamps",()=>{
 assert.throws(()=>validate(dataset([row(30),row(30,{issuedAt:iso(24),observedC:31,forecasts:[]})])));
 assert.throws(()=>validate(dataset([row(30,{observedC:NaN})])));
 assert.throws(()=>validate(dataset([row(30,{validAt:"2026-02-30T06:00:00.000Z"})])));
});
test("M0 and shipping M1 use actual algorithms and baseline is excluded",()=>{
 const [p]=evaluate(dataset([row(30)]),iso(24),iso(48));
 assert.deepEqual(p.estimates,{M0:40,M1:30,M2:30,M3:30,M4:30});
});
test("learned weights and bias do not depend on test truth or late arriving reference observations",()=>{
 const tr=[row(7),row(31),row(55)], current=row(79);
 const p=evaluate(dataset([...tr,current]),iso(79),iso(80))[0];
 const q=evaluate(dataset([...tr,row(79,{observedC:45})]),iso(79),iso(80))[0];
 assert.deepEqual(p.estimates,q.estimates);
 const late=row(55,{observedAvailableAt:iso(90),observedC:5});
 const a=evaluate(dataset([...tr.slice(0,2),late,current]),iso(79),iso(80))[0];
 const b=evaluate(dataset([...tr.slice(0,2),current]),iso(79),iso(80))[0];
 assert.deepEqual(a.estimates,b.estimates);
});
test("same local day is never used for fit, even if available before issue",()=>{
 const r=row(12,{observedC:0}), current=row(15);
 const a=evaluate(dataset([r,current]),iso(15),iso(16))[0];
 const b=evaluate(dataset([current]),iso(15),iso(16))[0];
 assert.deepEqual(a.estimates,b.estimates);
});
test("select a reproducible spatial holdout; no held-out observations used for fit",()=>{
 const train=["S1","S2","S3","S4"].map(stationId=>row(7,{stationId}));
 const held=holdoutStation(train,19);
 assert.equal(held,holdoutStation([...train].reverse(),19));assert.equal(holdoutStation(train.slice(0,3),19),null);
 const current=row(55,{stationId:held});
 const p=evaluate(dataset([...train,current]),iso(55),iso(56),30,held)[0];
 const q=evaluate(dataset([...train.map(r=>r.stationId===held?{...r,observedC:5}:r),current]),iso(55),iso(56),30,held)[0];
 assert.deepEqual(p.estimates,q.estimates);assert.equal(p.persistenceC,null);
});
test("calendar dates and inclusive/exclusive boundaries",()=>{
 const p=evaluate(dataset([row(30),row(33),row(36)]),iso(30),iso(36));
 assert.equal(p.length,2);assert.equal(p[0].hour,14);assert.equal(p[0].leadH,3);
});
test("minimum 200 distinct hours, common support, no public fixture scores",()=>{
 const common=Array.from({length:200},(_,i)=>({stationId:"S111",validAt:iso(i),observedC:30,estimates:Object.fromEntries(METHODS.map(m=>[m,31])),extremeThresholdC:null,persistenceC:32,hourlyClimatologyC:30}));
 assert.equal(summarize(common,"M1",false).metrics,null);
 assert.equal(summarize(common.slice(1),"M1",true).metrics,null);
 assert.equal(summarize([...common.slice(1),common[1]],"M1",true).metrics,null);
 const p=summarize(common,"M1",true);
 assert.equal(p.metrics.maeC,1);assert.equal(p.metrics.rmseC,1);assert.equal(p.metrics.biasC,1);
 assert.equal(p.metrics.skillVsPersistence,.5);assert.equal(p.metrics.skillVsHourlyClimatology,null);
 assert.equal(p.metrics.hotExtremeBiasC,null);
 assert.equal(summarize([...common.slice(1),{...common[0],estimates:{M1:30}}],"M1",true).metrics,null);
});
test("percentile nearest rank",()=>{assert.equal(percentile([1,2,3,4,5],.9),5);assert.equal(percentile([], .9),null)});

test("fallback and missing forecasts are counted separately from common support",()=>{
 const base=row(30);
 const pairs=evaluate(dataset([row(30,{forecasts:[base.forecasts[0]]}),row(31,{forecasts:[base.forecasts[1]]})]),iso(30),iso(32));
 const s=summarize(pairs,"M1",false);
 assert.equal(s.nRows,2);assert.equal(s.nAvailable,2);assert.equal(s.nFallback,1);assert.equal(s.nPairs,1);
 assert.equal(summarize(pairs,"M0",false).nAvailable,1);
});

test("bias shrinkage counts unique station-hours, not repeated leads",()=>{
 const a=row(30), b=row(30,{issuedAt:iso(24),forecasts:a.forecasts.map(f=>({...f,availableAt:iso(24)}))});
 const stats=fitStats([a,b],"Asia/Singapore");
 assert.deepEqual(stats["model:a"].biasByHour[14],{bias:-1,n:1});
 assert.deepEqual(stats["model:a"].mae,{3:1,6:1});
});
