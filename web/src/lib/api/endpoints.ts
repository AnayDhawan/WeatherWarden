// The endpoint list for the API page, read from the OpenAPI spec so the page and the spec cannot disagree.
import { buildSpec } from "@/lib/openapiSpec";
import { AQ_SOURCES } from "./aqSources";

export type Endpoint = { path: string; summary: string; params: Array<{ name: string; where: string; required: boolean }>; statuses: string[] };

type Op = { summary: string; parameters?: Array<{ name: string; in: string; required: boolean }>; responses: Record<string, unknown> };

export function apiSpec(baseUrl: string) {
  return buildSpec(baseUrl, AQ_SOURCES);
}

export function endpoints(baseUrl: string): Endpoint[] {
  const paths = apiSpec(baseUrl).paths as Record<string, { get: Op }>;
  return Object.entries(paths).map(([path, { get }]) => ({
    path,
    summary: get.summary,
    params: (get.parameters ?? []).map((p) => ({ name: p.name, where: p.in, required: p.required })),
    statuses: Object.keys(get.responses),
  }));
}
