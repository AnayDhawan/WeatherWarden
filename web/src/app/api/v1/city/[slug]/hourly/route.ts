// GET /api/v1/city/[slug]/hourly: the hourly forecast, UTC hours, with the 80 % band when the harness has one.
import { cityRoute, OPTIONS } from "@/lib/api/v1";

export const dynamic = "force-dynamic";

export const GET = cityRoute((s) => ({ hourly: s.hourly }));
export { OPTIONS };
