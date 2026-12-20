import type { MetadataRoute } from "next";
import { ROUTES } from "@/lib/routes";
import { loadCities, loadWards } from "@/lib/ww/config";
import { DOCS } from "@/lib/ww/docs";
import { SITE_URL } from "@/lib/ww/site";

// No lastModified: there is no data refresh to stamp pages with, and a build time would claim
// every page changed on each deploy.
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ROUTES.map(({ path, priority }) => ({ url: `${SITE_URL}${path}`, priority }));
  const docs = DOCS.map((d) => ({ url: `${SITE_URL}/docs/${d.slug}`, priority: 0.4 }));
  const cities = loadCities().map((c) => ({ url: `${SITE_URL}/${c.slug}`, priority: 0.6 }));
  const wards = loadCities().flatMap((c) =>
    loadWards(c.slug).map((w) => ({ url: `${SITE_URL}/${c.slug}/${w.id}`, priority: 0.5 }))
  );
  return [...pages, ...docs, ...cities, ...wards];
}
