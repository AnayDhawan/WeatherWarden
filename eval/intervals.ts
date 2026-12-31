import { MIN_PAIRED_HOURS, type Band } from "../web/src/lib/data/fusion/temp-uncertainty.ts";
import { METHODS, summarize, type Pair } from "./engine.ts";
import type { FusionMethod } from "../web/src/lib/data/fusion/temp-forecast.ts";

/** Pre-registered BUILD_PLAN P2-10, assessed on a selection block, never test/calibration. */
export function selectMethod(selection: Pair[], qualified: boolean): FusionMethod | null {
  const baseline = summarize(selection,"M0",qualified).metrics;
  if (!baseline || baseline.hotExtremeBiasC===null) return null;
  let best: FusionMethod="M0", mae=baseline.maeC;
  for (const method of METHODS.slice(1)) {
    const m=summarize(selection,method,qualified).metrics;
    if (m && m.hotExtremeBiasC!==null && Math.abs(m.hotExtremeBiasC)<=Math.abs(baseline.hotExtremeBiasC) && m.maeC<mae-1e-12) {
      best=method; mae=m.maeC;
    }
  }
  return best;
}

/** One city × exact lead × season. Independent chronological selection, calibration and test blocks.
 * Inputs must be produced by the existing rolling-origin evaluator; no fitting on future truths.
 * No band when the independent test fails the 80% empirical coverage requirement. */
export function qualifyBand(selection: Pair[], calibration: Pair[], test: Pair[], qualified: boolean) {
  const keys=new Set([...selection,...calibration,...test].map(p=>p.leadH+"|"+p.season));
  const separated=(a:Pair[],b:Pair[])=>a.length>0 && b.length>0 &&
    a.every(p=>Number.isFinite(Date.parse(p.observedAvailableAt)) && p.observedAvailableAt>=p.validAt) &&
    a.reduce((max,p)=>p.observedAvailableAt>max?p.observedAvailableAt:max,"") < b.reduce((min,p)=>p.issuedAt<min?p.issuedAt:min,b[0].issuedAt);
  if (!qualified || keys.size!==1 || !separated(selection,calibration) || !separated(calibration,test)) return null;
  const method=selectMethod(selection,qualified);
  if (!method) return null;
  const usable=(ps:Pair[])=>ps.filter(p=>METHODS.every(m=>Number.isFinite(p.estimates[m])) && Number.isFinite(p.observedC));
  const cal=usable(calibration), held=usable(test);
  const nHours=new Set(cal.map(p=>p.validAt)).size, testHours=new Set(held.map(p=>p.validAt)).size;
  if (nHours<MIN_PAIRED_HOURS || testHours<MIN_PAIRED_HOURS) return null;
  const errors=cal.map(p=>Math.abs(p.estimates[method]!-p.observedC)).sort((a,b)=>a-b);
  const radius=errors[Math.min(errors.length-1,Math.ceil(.8*(errors.length+1))-1)];
  const coverage=held.filter(p=>Math.abs(p.estimates[method]!-p.observedC)<=radius).length/held.length;
  const band: Band|undefined=coverage>=.8?{loC:radius,hiC:radius,nPairs:nHours}:undefined;
  return {method,band,coverage,calibrationHours:nHours,testHours,testPairs:held.length};
}
