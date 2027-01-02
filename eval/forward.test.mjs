import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {captureForecast,attachObservation,rollingSummary} from "./forward.mjs";
const date=(h)=>new Date(Date.UTC(2026,0,1,h));
const f={city:"berlin",stationId:"00400",method:"M0",issuedAt:date(0).toISOString(),validAt:date(3).toISOString(),valueC:10,source:"model:best_match",kind:"live"};
const o={city:f.city,stationId:f.stationId,validAt:f.validAt,valueC:8,availableAt:date(4).toISOString(),source:"dwd",kind:"station-observation",qcPassed:true};
const use=fn=>{const dir=mkdtempSync(join(tmpdir(),"ww-forward-"));try{fn(dir);}finally{rmSync(dir,{recursive:true,force:true});}};
test("write-once forecast, retry safe, no replay or after-truth capture",()=>use(dir=>{
 const a=captureForecast(dir,f,date(0));
 assert.deepEqual(captureForecast(dir,f,date(1)),a);
 assert.throws(()=>captureForecast(dir,{...f,valueC:11},date(1)),/conflicting/);
 assert.throws(()=>captureForecast(dir,{...f,kind:"replay"},date(0)),/replay/);
 assert.throws(()=>captureForecast(dir,f,date(3)),/late/);
}));
test("observation must be later, exact station/time and immutable",()=>use(dir=>{
 const a=captureForecast(dir,f,date(0));
 assert.throws(()=>attachObservation(dir,a.id,o,date(3)),/later/);
 assert.throws(()=>attachObservation(dir,a.id,{...o,stationId:"wrong"},date(4)),/matching/);
 assert.throws(()=>attachObservation(dir,a.id,{...o,qcPassed:false},date(4)),/QC/);
 assert.throws(()=>attachObservation(dir,a.id,{...o,qcPassed:"false"},date(4)),/QC/);
 assert.deepEqual(attachObservation(dir,a.id,o,date(4)),attachObservation(dir,a.id,o,date(5)));
 assert.throws(()=>attachObservation(dir,a.id,{...o,valueC:9},date(5)),/conflicting/);
 const [s]=rollingSummary(dir,date(0).toISOString(),date(10).toISOString(),{berlin:["00400"]});
 assert.equal(s.nPairs,1);assert.equal(s.status,"insufficient-data");assert.equal(s.metrics,null);
}));
test("counts 200 unique hours, suppresses unqualified and calculates actual errors only",()=>use(dir=>{
 for(let i=0;i<200;i++){
  const p={...f,issuedAt:date(i).toISOString(),validAt:date(i+3).toISOString()};
  const a=captureForecast(dir,p,date(i));
  attachObservation(dir,a.id,{...o,validAt:p.validAt,availableAt:date(i+4).toISOString()},date(i+4));
 }
 const window=[date(0).toISOString(),date(205).toISOString()];
 assert.equal(rollingSummary(dir,...window)[0].metrics,null);
 const s=rollingSummary(dir,...window,{berlin:["00400"]})[0];
 assert.equal(s.nHours,200);assert.equal(s.metrics.maeC,2);assert.equal(s.status,"research-only");
}));
