/**
 * Where a ward's own page lives, for the canonical tag, the sitemap and the
 * share actions. One formula, so the sitemap URL and the canonical URL cannot
 * drift apart.
 */

import { ACTIVE_CITY } from "./city";
import { wardSlug } from "./wardSlug";
import { SITE_URL } from "./ww/site";

// The one site-URL constant lives in lib/ww/site.ts; re-exported so the parked ward code keeps its import.
export { SITE_URL };

export function wardPageUrl(wardId: string): string {
  return `${SITE_URL}/ward/${wardSlug(wardId)}`;
}

/** One line for a share message or the native share sheet. */
export function wardShareText(wardId: string, rank: number | null, totalWards: number): string {
  const place = rank === null ? "" : `, priority ${rank} of ${totalWards}`;
  return `Heat vulnerability in ${ACTIVE_CITY.name} ward ${wardId}${place} (WeatherWarden)`;
}

export function whatsappHref(text: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
}
