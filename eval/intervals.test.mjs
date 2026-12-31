import {test} from "node:test";
import assert from "node:assert/strict";
import {qualifyBand} from "./intervals.ts";
const block=(start,err=1,n=220)=>Array.from({length:n},(_,i)=>{
 const t=new Date(Date.UTC(2026,0,1,start+i)).toISOString();
 return {stationId:"a",issuedAt:t,validAt:t,observedAvailableAt:t,leadH:0,season:"DJF",hour:i%24,observedC:30,extremeThresholdC:29,
  estimates:{M0:32,M1:30+err,M2:32,M3:32,M4:32},persistenceC:null,hourlyClimatologyC:null,fallback:[]};
});
test("selects on separate data and tests calibrated coverage",()=>{
 const r=qualifyBand(block(0),block(250),block(500),true);
 assert.equal(r.method,"M1");assert.equal(r.band.loC,1);assert.equal(r.coverage,1);
});
test("rejects failed coverage, overlap, unqualified and repeated hour counts",()=>{
 assert.equal(qualifyBand(block(0),block(250),block(500,3),true).band,undefined);
 assert.equal(qualifyBand(block(0),block(10),block(500),true),null);
 assert.equal(qualifyBand(block(0).map(p=>({...p,observedAvailableAt:block(500)[0].validAt})),block(250),block(500),true),null);
 assert.equal(qualifyBand(block(0),block(250),block(500),false),null);
 assert.equal(qualifyBand(block(0),block(250,1,199),block(500),true),null);
 assert.equal(qualifyBand(block(0).map(p=>({...p,extremeThresholdC:null})),block(250),block(500),true),null);
});
