import Link from "next/link";
import { loadCities } from "@/lib/ww/config";
import { loadCityData } from "@/lib/ww/snapshots";
import PageHeader from "./_ww/kit/PageHeader";

/** The 404 page: where to go next. The cities listed are the ones that carry data (live or recorded), read from the same loader the cities page uses. */
export default async function NotFound() {
  const withData: { slug: string; name: string; country: string }[] = [];
  for (const c of loadCities()) {
    if ((await loadCityData(c.slug)).status === "ok") withData.push({ slug: c.slug, name: c.name, country: c.country });
  }
  return (
    <div data-measure="full" data-testid="not-found">
      <PageHeader
        title="Page not found"
        lede={<p data-testid="not-found-text">This address does not lead to a page. Check the spelling, or start from the cities list or the home page.</p>}
      />
      <nav aria-label="Where to go" className="ww-notfound">
        <ul className="ww-notfound__links">
          <li>
            <Link className="ww-btn" href="/">
              Home
            </Link>
          </li>
          <li>
            <Link className="ww-btn" href="/cities">
              Cities
            </Link>
          </li>
        </ul>
        {withData.length > 0 ? (
          <>
            <h2>Cities with data</h2>
            <ul className="ww-grid ww-grid--cities" data-testid="not-found-cities">
              {withData.map((c) => (
                <li key={c.slug}>
                  <Link className="ww-card" href={`/${c.slug}`}>
                    <strong>{c.name}</strong>
                    <span>{c.country}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </nav>
    </div>
  );
}
