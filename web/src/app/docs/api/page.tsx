import Link from "next/link";
import DocsFrame from "../../_ww/docs/DocsFrame";
import Breadcrumb from "../../_ww/kit/Breadcrumb";
import PageHeader from "../../_ww/kit/PageHeader";
import { endpoints } from "@/lib/api/endpoints";
import { KEY_REQUESTS_PER_MINUTE, REQUESTS_PER_MINUTE } from "@/lib/rateLimit";
import { SITE_URL } from "@/lib/ww/site";

export const metadata = {
  title: "API | WeatherWarden",
};

/** The v1 endpoint list, read from the OpenAPI spec. The spec carries every field description; the prose here says how to use the answers. */
export default function ApiDocPage() {
  const list = endpoints(SITE_URL);
  return (
    <DocsFrame
      current="api"
      header={<PageHeader title="API" breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "docs", href: "/docs" }, { label: "API" }]} />} />}
    >
      <div data-testid="api-intro">
        <p>
          The API serves the same snapshots as the site, as read only JSON. Every city answer carries the data date (<code>asOf</code>), the time it was built (
          <code>generatedAt</code>), the time zone and an <code>attribution</code> list. Show that list wherever you show the data.
        </p>
        {/* TODO(phase-3): not built yet. Researcher mode (login, API keys with higher limits, usage views) and the field gating by redistribution licence are not built yet. */}
        <p>
          Reading needs no key and CORS is open. A researcher mode login gives you API keys with higher limits and a usage view for each key. A value whose source does not allow
          redistribution is left out of the answer, and the answer says so.
        </p>
      </div>
      <section aria-labelledby="api-base">
        <h2 id="api-base">Base URL</h2>
        <p>
          <code>{SITE_URL}/api/v1</code>
        </p>
        <p>
          <Link href="/docs/api/openapi.json">OpenAPI 3.1 description (JSON)</Link>
        </p>
      </section>
      <section aria-labelledby="api-endpoints">
        <h2 id="api-endpoints">Endpoints</h2>
        {/* focusable so the sideways scroll works from the keyboard */}
        <table data-testid="api-endpoints" tabIndex={0} aria-label="Endpoints">
          <thead>
            <tr>
              <th scope="col">Path</th>
              <th scope="col">What it returns</th>
              <th scope="col">Parameters</th>
              <th scope="col">Statuses</th>
            </tr>
          </thead>
          <tbody>
            {list.map((e) => (
              <tr key={e.path}>
                <td>
                  GET <code>{e.path}</code>
                </td>
                <td>{e.summary}</td>
                <td>{e.params.map((p) => `${p.name} (${p.where}${p.required ? "" : ", optional"})`).join(", ") || "none"}</td>
                <td>{e.statuses.join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section aria-labelledby="api-limits">
        <h2 id="api-limits">Limits and headers</h2>
        <table data-testid="api-limits">
          <tbody>
            <tr>
              <th scope="row">Rate limit</th>
              <td>{REQUESTS_PER_MINUTE} requests a minute per client; 429 with Retry-After beyond it</td>
            </tr>
            <tr>
              <th scope="row">With an API key (researcher mode)</th>
              <td>
                <code>Authorization: Bearer &lt;key&gt;</code>: {KEY_REQUESTS_PER_MINUTE} requests a minute per key; 401 for an unknown or revoked key
              </td>
            </tr>
            <tr>
              <th scope="row">Cache</th>
              <td>10 minutes fresh, 15 minutes stale while refreshing</td>
            </tr>
            <tr>
              <th scope="row">CORS</th>
              <td>open, any origin</td>
            </tr>
            <tr>
              <th scope="row">Attribution</th>
              <td>
                the <code>attribution</code> list in every answer; sources and licences on <Link href="/sources">Sources</Link>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </DocsFrame>
  );
}
