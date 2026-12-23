// The source ids that /api/v1/city/[slug]/aq accepts in ?source= (besides "blend").
import { SOURCES } from "@/lib/data/registry/sources";

export const AQ_SOURCES: readonly string[] = SOURCES.filter((s) => s.provides.includes("pm25_ugm3") && (s.status ?? "active") === "active").map((s) => s.id);
