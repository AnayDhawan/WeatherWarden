// GET /docs/api/openapi.json: the OpenAPI 3.1 description of /api/v1, for clients and generators.
import { apiSpec } from "@/lib/api/endpoints";
import { SITE_URL } from "@/lib/ww/site";

export const dynamic = "force-static";

export function GET() {
  return Response.json(apiSpec(SITE_URL), { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400", "Access-Control-Allow-Origin": "*" } });
}
