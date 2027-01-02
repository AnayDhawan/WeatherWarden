import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
const dir = fileURLToPath(new URL(".",import.meta.url));
function run(out) {
  return spawnSync(process.execPath,["--import",pathToFileURL(join(dir,"register.mjs")).href,join(dir,"cli.mjs"),"--city","singapore","--from","2026-01-01","--to","2026-01-02","--input",join(dir,"fixtures/singapore-contract.json"),"--out",out],{encoding:"utf8"});
}
test("CLI deterministic output, fixture remains unvalidated and cannot write into web",()=>{
  const a=mkdtempSync(join(tmpdir(),"ww-eval-")), b=mkdtempSync(join(tmpdir(),"ww-eval-"));
  try {
    for (const out of [a,b]) {const result=run(out);assert.equal(result.status,0,result.stderr);}
    for (const name of ["singapore.json","singapore.csv"]) assert.equal(readFileSync(join(a,name),"utf8"),readFileSync(join(b,name),"utf8"));
    const json=JSON.parse(readFileSync(join(a,"singapore.json"),"utf8"));
    assert.deepEqual(json,JSON.parse(readFileSync(join(dir,"fixtures/accuracy-example.json"),"utf8")));
    assert.equal(json.status,"unvalidated");
    for(const lead of json.temporal) for(const score of Object.values(lead.methods)) assert.equal(score.metrics,null);
    for (const path of ["../web", "../web/generated/accuracy"]) {
      const rejected=run(join(dir,path));assert.equal(rejected.status,1);assert.match(rejected.stderr,/unvalidated output/);
    }
  } finally {for(const out of [a,b]) rmSync(out,{recursive:true,force:true});}
});
