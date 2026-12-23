// The source ids that /api/v1/city/[slug]/aq accepts in ?source= (besides "blend"): active station sources only. A model source is not
// offered: the fusion cannot narrow the air quality to a model (it is the fallback when no station answers), so accepting one would
// return the station blend under the model's name.
import { SOURCES } from "@/lib/data/registry/sources";

export const AQ_SOURCES: readonly string[] = SOURCES.filter((s) => s.provides.includes("pm25_ugm3") && s.kind === "observation" && (s.status ?? "active") === "active").map((s) => s.id);
