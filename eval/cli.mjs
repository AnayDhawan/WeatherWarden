import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { resolve, dirname, relative, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { evaluate, holdoutStation, METHODS, summarize } from "./engine.ts";
import { LEAD_BUCKETS_H, MIN_PAIRED_HOURS } from "../web/src/lib/data/fusion/temp-uncertainty.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { values } = parseArgs({ options: {
  city: {type:"string"}, from:{type:"string"}, to:{type:"string"}, input:{type:"string"},
  out:{type:"string"}, seed:{type:"string", default:"19"},
}});
try {
  const {city, from, to, input} = values;
  if (!city || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(city) || !from || !to || !input) {
    throw new Error("usage: npm run eval -- --city singapore --from YYYY-MM-DD --to YYYY-MM-DD --input dataset.json [--out directory] [--seed 19]");
  }
  const ground = JSON.parse(readFileSync(resolve(root,"eval/ground-truth.json"),"utf8"));
  const config = ground.cities[city];
  if (!config) throw new Error("unknown city");
  const raw = readFileSync(resolve(input), "utf8");
  const data = JSON.parse(raw);
  if (data.city !== city || data.tz !== config.tz) throw new Error("dataset city or time zone mismatch");
  const seed = Number(values.seed);
  if (!Number.isSafeInteger(seed)) throw new Error("invalid seed");
  const start = from + "T00:00:00.000Z", end = to + "T00:00:00.000Z";
  const pairs = evaluate(data,start,end);
  const heldOut = holdoutStation(data.rows,seed);
  const spatial = heldOut ? evaluate(data,start,end,30,heldOut) : [];
  // Review of historical access, licence and station independence is still pending.
  const allowed = data.kind === "observations" && config.status === "qualified" &&
    data.rows.every(r=>config.stations.includes(r.stationId));
  function groups(rows) {
    return LEAD_BUCKETS_H.map(leadH=>{
      const atLead = rows.filter(p=>p.leadH===leadH);
      const scores = ps=>Object.fromEntries(METHODS.map(m=>[m,summarize(ps,m,allowed)]));
      return {leadH, methods:scores(atLead),
        bySeason:Object.fromEntries([...new Set(atLead.map(p=>p.season))].sort().map(s=>[s,scores(atLead.filter(p=>p.season===s))])),
        byHour:Object.fromEntries([...new Set(atLead.map(p=>p.hour))].sort((a,b)=>a-b).map(h=>[h,scores(atLead.filter(p=>p.hour===h))]))};
    });
  }
  const output = {
    schema:1, city, tz:data.tz, from, toExclusive:to, seed, inputKind:data.kind,
    inputSha256:createHash("sha256").update(raw).digest("hex"), provenance:data.provenance,
    status:allowed?"research-only":"unvalidated", stationIds:[...new Set(pairs.map(p=>p.stationId))].sort(),
    nRows:pairs.length, minimumPairedHours:MIN_PAIRED_HOURS, temporal:groups(pairs),
    spatial:{heldOutStation:heldOut, nRows:spatial.length, metrics:heldOut?groups(spatial):[]},
  };
  const out = resolve(values.out ?? resolve(root,"eval/output"));
  // No unvalidated output in the deploy tree.
  const fromWeb = relative(resolve(root, "web"), out);
  const insideWeb = fromWeb === "" || (!isAbsolute(fromWeb) && fromWeb !== ".." && !fromWeb.startsWith(".." + sep));
  if (!allowed && insideWeb) throw new Error("unvalidated output cannot be written into web");
  mkdirSync(out,{recursive:true});
  writeFileSync(resolve(out,city+".json"),JSON.stringify(output,null,2)+"\n");
  const csv = ["leadH,method,status,nRows,nAvailable,nFallback,nPairs,nHours,maeC,rmseC,biasC,p90AbsC,hotExtremeBiasC,skillVsPersistence,skillVsHourlyClimatology"];
  for (const group of output.temporal) for (const m of METHODS) {
    const s = group.methods[m], v = s.metrics;
    csv.push([group.leadH,m,s.status,s.nRows,s.nAvailable,s.nFallback,s.nPairs,s.nHours,v?.maeC,v?.rmseC,v?.biasC,v?.p90AbsC,v?.hotExtremeBiasC,v?.skillVsPersistence,v?.skillVsHourlyClimatology].join(","));
  }
  writeFileSync(resolve(out,city+".csv"),csv.join("\n")+"\n");
  console.log(`Evaluation: ${city}; ${pairs.length} rows; ${output.status}; ${out}`);
} catch(e) {
  console.error(e instanceof Error ? e.message : String(e));
  process.exitCode = 1;
}
