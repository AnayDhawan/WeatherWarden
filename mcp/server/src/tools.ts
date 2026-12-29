// The three tools. Every answer carries the numbers, where they came from, and what they cannot tell you.
import type { Get } from "./client.js";

export const LIMITS = [
  "Values are for a whole city, never for a street or a ward.",
  "Check `kind`, `basis` and `method`: a modelled value is not a measurement.",
  "Accuracy has not been validated against ground truth.",
  "Not for safety, health or aviation decisions.",
  "Show the `attribution` lines wherever the numbers are shown.",
];

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const city = { type: "string", description: "City slug, for example singapore, mumbai, new-york-city, mcmurdo-antarctica." };
const input = { type: "object" as const, properties: { city }, required: ["city"] };

export const TOOLS = [
  { name: "get_city_now", description: "Current weather and air quality for one city, with its sources.", inputSchema: input },
  { name: "get_air_quality", description: "Pollutant concentrations and air quality index for one city, with its sources.", inputSchema: input },
  { name: "get_accuracy", description: "How accurate the numbers for one city are known to be.", inputSchema: input },
];

export async function callTool(name: string, args: Record<string, unknown>, get: Get): Promise<Record<string, unknown>> {
  if (!TOOLS.some((t) => t.name === name)) throw new Error(`unknown tool: ${name}`);
  const slug = String(args.city ?? "").trim().toLowerCase();
  if (!SLUG.test(slug)) throw new Error("city is required: a slug such as singapore or new-york-city");

  if (name === "get_accuracy") {
    return { ...(await get(`/city/${slug}/accuracy`)), limits: LIMITS };
  }
  const snapshot = await get(`/city/${slug}`);
  if (name === "get_city_now") {
    const { city: c, asOf, tz, now, aq, wbgt, provenance, attribution } = snapshot;
    return { city: c, asOf, tz, now, aq, wbgt, provenance, attribution, limits: LIMITS };
  }
  const air = await get(`/city/${slug}/aq`);
  return { ...air, provenance: snapshot.provenance, limits: LIMITS };
}
