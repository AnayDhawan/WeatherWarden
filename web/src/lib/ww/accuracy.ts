/**
 * What the site may say about how accurate a city's numbers are. Server only.
 *
 * The offline accuracy check (eval/, issue #59) writes one file per city to web/generated/accuracy/<slug>.json. This reads that file and
 * decides a state. The check's own statuses (unvalidated, insufficient-data, research-only) all mean that no score is published, so every one
 * of them reads "unvalidated" here, with the reason. A missing, unreadable or unknown file reads "unvalidated" too: a fault never turns into
 * a claim. A status that publishes scores does not exist yet; when the check defines one (issue #60), it gets its own state here.
 */
import fs from "node:fs";
import path from "node:path";
import { MIN_PAIRED_HOURS } from "@/lib/data/fusion/temp-uncertainty";

export type AccuracyReason = "no-file" | "unreadable" | "unvalidated" | "insufficient-data" | "research-only";
export type CityAccuracy = { slug: string; state: "unvalidated"; reason: AccuracyReason };

export const ACCURACY_REASONS: Record<AccuracyReason, string> = {
  "no-file": "No station readings have been checked against this city's forecasts.",
  unreadable: "The accuracy file for this city could not be read, so nothing is claimed.",
  unvalidated: "This city has no usable station readings to check against.",
  "insufficient-data": `Fewer than ${MIN_PAIRED_HOURS} paired hours of station readings so far, so no score is shown.`,
  "research-only": "Checked for research only. No score is published.",
};

export function accuracyDir(): string {
  return process.env.WEATHERWARDEN_ACCURACY_DIR || path.join(process.cwd(), "generated", "accuracy");
}

/** The state of one city, from its generated file when there is one. */
export function accuracyFor(slug: string, dir: string = accuracyDir()): CityAccuracy {
  const file = path.join(dir, `${slug}.json`);
  if (!fs.existsSync(file)) return { slug, state: "unvalidated", reason: "no-file" };
  try {
    const data: unknown = JSON.parse(fs.readFileSync(file, "utf-8"));
    const status = data && typeof data === "object" ? (data as { status?: unknown; city?: unknown }).status : undefined;
    const city = data && typeof data === "object" ? (data as { city?: unknown }).city : undefined;
    if (city !== slug) return { slug, state: "unvalidated", reason: "unreadable" };
    if (status === "unvalidated" || status === "insufficient-data" || status === "research-only") return { slug, state: "unvalidated", reason: status };
    return { slug, state: "unvalidated", reason: "unreadable" };
  } catch {
    return { slug, state: "unvalidated", reason: "unreadable" };
  }
}
