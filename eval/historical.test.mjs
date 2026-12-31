import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {parseDwd,parseNea,pairHistory} from "./historical.ts";
const dir=new URL("./fixtures/historical/",import.meta.url);
const fixture=n=>readFileSync(new URL(n,dir),"utf8");
const at="2026-12-30T17:42:00Z";
test("frozen official DWD excerpt, quality and canonical UTC",()=>{
 const r=parseDwd(fixture("dwd-00400-excerpt.txt"),"00400",at);
 assert.equal(r.length,10); assert.equal(r[0].observedC,3.9);assert.equal(r[0].validAt,"2025-10-01T00:00:00.000Z");
 assert.equal(parseDwd(fixture("dwd-00400-excerpt.txt").replaceAll(";    3;",";    1;"),"00400",at).length,0);
 assert.throws(()=>parseDwd(fixture("dwd-00400-excerpt.txt"),"00401",at),/station mismatch/);
});
test("official NEA response accepted only at exact instant; provenance hashes stable",()=>{
 const raw=JSON.parse(fixture("nea-excerpt.json"));
 const r=parseNea(raw,"2024-11-02T00:00:00+08:00",at);
 assert.ok(r.length>0);assert.equal(r[0].validAt,"2024-11-01T16:00:00.000Z");
 assert.throws(()=>parseNea(raw,"2024-11-02T01:00:00+08:00",at),/exact/);
 for(const p of JSON.parse(fixture("provenance.json")))assert.equal(createHash("sha256").update(fixture(p.file)).digest("hex"),p.sha256);
});
test("archive join refuses late or missing run evidence and only joins exact station/time",()=>{
 const ref=parseDwd(fixture("dwd-00400-excerpt.txt"),"00400",at)[0];
 // Synthetic forecast tests only; this is not a historical forecast accuracy result.
 const f={stationId:ref.stationId,source:"model:best_match",runId:"synthetic",initializedAt:"2025-09-30T17:00:00Z",availableAt:"2025-09-30T18:00:00Z",issuedAt:"2025-09-30T18:00:00Z",validAt:ref.validAt,valueC:4,evidence:"synthetic contract test"};
 const join=fs=>pairHistory("berlin","Europe/Berlin",[ref],fs,["test"]);
 assert.equal(join([f]).rows.length,1);assert.equal(join([{...f,stationId:"00401"}]).rows.length,0);
 assert.throws(()=>join([{...f,availableAt:"2025-09-30T19:00:00Z"}]),/chronology/);
 assert.throws(()=>join([{...f,evidence:""}]),/evidence/);
 assert.throws(()=>join([f,f]),/duplicate/);
});
