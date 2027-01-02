import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
const cli = fileURLToPath(new URL("./forward-cli.mjs", import.meta.url));
const invoke = (...args) => spawnSync(process.execPath,[cli,...args],{encoding:"utf8"});
const use = fn => {
  const root = mkdtempSync(join(tmpdir(),"ww-forward-cli-"));
  try { fn(root); } finally { rmSync(root,{recursive:true,force:true}); }
};
test("separate processes persist a capture, reject replay and summarize as unvalidated", () => use(root => {
  const issue = new Date(Date.now()-60000), valid = new Date(Date.now()+3*3600000);
  const f = {city:"berlin",stationId:"00400",method:"M0",issuedAt:issue.toISOString(),
    validAt:valid.toISOString(),valueC:10,source:"model:best_match",kind:"live"};
  const input = join(root,"f.json");
  writeFileSync(input,JSON.stringify(f));
  const a = invoke("capture","--journal",root,"--input",input);
  assert.equal(a.status,0,a.stderr);
  const captured = JSON.parse(a.stdout);
  const retry = invoke("capture","--journal",root,"--input",input);
  assert.deepEqual(JSON.parse(retry.stdout),captured);
  writeFileSync(input,JSON.stringify({...f,kind:"replay"}));
  assert.equal(invoke("capture","--journal",root,"--input",input).status,1);
  const summary = invoke("summary","--journal",root,"--from",issue.toISOString(),"--to",new Date(+valid+60000).toISOString());
  assert.equal(summary.status,0,summary.stderr);
  assert.equal(JSON.parse(summary.stdout)[0].status,"unvalidated");
  assert.equal(JSON.parse(summary.stdout)[0].nIssued,1);
  assert.equal(JSON.parse(summary.stdout)[0].metrics,null);
  // Real clock cannot be overridden through the CLI to attach future outcomes.
  writeFileSync(input,JSON.stringify({...f,kind:"station-observation",qcPassed:true,availableAt:valid.toISOString()}));
  assert.equal(invoke("attach","--journal",root,"--id",captured.id,"--input",input).status,1);
  const malformed = join(root,"q.json"); writeFileSync(malformed,JSON.stringify({berlin:"00400"}));
  assert.equal(invoke("summary","--journal",root,"--from",issue.toISOString(),"--to",valid.toISOString(),"--qualification",malformed).status,1);
}));
test("rejects checkout root and unknown clock option", () => {
  const repo = fileURLToPath(new URL("../",import.meta.url));
  assert.match(invoke("summary","--journal",repo).stderr,/outside the repository/);
  assert.notEqual(invoke("capture","--now","2026-01-01").status,0);
});
