// GET /api/v1/city/[slug]/daily: daily highs and lows by city-local date.
import { cityRoute, OPTIONS } from "@/lib/api/v1";

export const dynamic = "force-dynamic";

export const GET = cityRoute((s) => ({ daily: s.daily }));
export { OPTIONS };
