// GET /api/v1/city/[slug]: the CitySnapshot for one city. Pull-through cache, 10 min fresh then 15 min stale-while-revalidate (memory and CDN).
// If nothing can be built the answer is 503 "no-live-data" with the source list and reasons.
import { cityRoute, OPTIONS } from "@/lib/api/v1";

export const dynamic = "force-dynamic";

export const GET = cityRoute((s) => s);
export { OPTIONS };
