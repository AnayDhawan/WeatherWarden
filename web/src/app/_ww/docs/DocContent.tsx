import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { CLIENT_PACKAGES } from "@/lib/ww/recipes";
import { REPO_URL, SITE_URL } from "@/lib/ww/site";
import Section from "../kit/Section";
import { HONEST_STATE_MEANING } from "./stateMeaning";

/** The three client packages: what each is, its install line and a three line example. Focusable code boxes, so the sideways scroll works from the keyboard. */
function ClientPackages() {
  return (
    <div data-testid="client-packages">
      {CLIENT_PACKAGES.map((c) => (
        <div key={c.id}>
          <h3>{c.title}</h3>
          <pre tabIndex={0} aria-label={`${c.install.title}, code`}>
            <code className={`language-${c.install.language}`}>{c.install.code}</code>
          </pre>
          <pre tabIndex={0} aria-label={`${c.example.title}, code`}>
            <code className={`language-${c.example.language}`}>{c.example.code}</code>
          </pre>
        </div>
      ))}
    </div>
  );
}

/** The written body of each docs page except /docs/api, which has its own route. Keyed by slug from lib/ww/docs.ts. */
export const DOC_BODIES: Record<string, () => ReactNode> = {
  "getting-started": () => (
    <>
      <Section title="Read a city page">
        <p>
          Open a city from the <Link href="/cities">cities list</Link>. The scene at the top shows the city at its own time of day. Under it are four numbers:
          temperature, air quality, humidity and wind. Each one shows its date and whether it was observed or modelled.
        </p>
        <p>
          The forecast follows, for the next 24 hours and the next days. Open &quot;sources and status&quot; at the bottom to see every source that was tried, how old its
          data is and its licence.
        </p>
      </Section>

      <Section title="Make one API call">
        <p>Reading needs no key. The first call lists the cities and the second returns one city.</p>
        <pre>
          <code>{`curl ${SITE_URL}/api/v1/cities\ncurl ${SITE_URL}/api/v1/city/mumbai`}</code>
        </pre>
        <p>
          Every city answer carries the data date (<code>asOf</code>), the time it was built (<code>generatedAt</code>) and an <code>attribution</code> list. Show that list
          wherever you show the data. All endpoints are on the <Link href="/docs/api">API page</Link>.
        </p>
      </Section>

      <Section title="Use a client library">
        {/* TODO(publish): packages are not on npm or PyPI yet. The names are decided (docs/decisions/PACKAGES.md); the install lines work once they are published. */}
        <p>
          The TypeScript and Python clients wrap the same endpoints. Each returns the answer with its <code>attribution</code> list, takes an optional API key, and raises one
          error type that carries the status and the retry delay. The MCP package serves the same data to AI tools.
        </p>
        <ClientPackages />
      </Section>

      <Section title="Researcher mode">
        {/* TODO(phase-3): not built yet. Login, API keys, usage views, exports and the ward level dashboard are not built yet. */}
        <p>
          Researcher mode is one mode, reached with a login. It gives you API keys with higher limits, the MCP server, developer tools and usage views for each key,
          exports as csv, json or a citation, and a ward level dashboard that starts with Mumbai.
        </p>
        <p>
          Ward values in the dashboard are modelled from satellite and forecast data, never measured on your street. The website and the Mac app never need a login.
        </p>
      </Section>

      <Section title="Embed a city or print it in a shell">
        {/* TODO(phase-3): not built yet. The embed widget and the terminal card. */}
        <p>A small widget puts a city on any page. The terminal card prints one in a shell.</p>
        <pre>
          <code>{`curl ${SITE_URL}/mumbai`}</code>
        </pre>
        <p>Both show the same temperature, source and date as the site.</p>
      </Section>
    </>
  ),

  "data-and-methods": () => (
    <>
      <Section title="Where the numbers come from">
        <p>
          Station readings come from national weather agencies and open networks, such as NEA in Singapore, DWD in Germany, the US National Weather Service and AirNow,
          Defra UK-AIR and CPCB in India. Forecasts come from the Open-Meteo multi-model service, and air quality model values come from the CAMS model it serves.
        </p>
        <p>
          Each source, its licence and its credit line are listed on the <Link href="/sources">sources page</Link>.
        </p>
      </Section>

      <Section title="How fresh the numbers are">
        <ul>
          <li>A station reading counts as &quot;now&quot; for up to 60 minutes. An older reading is not used.</li>
          <li>A city snapshot is fresh for 10 minutes. After that the last good snapshot is shown while a new one is built, for as long as its oldest data is at most 60 minutes old.</li>
          <li>Past that limit the page shows &quot;no live data&quot; and no number.</li>
        </ul>
      </Section>

      <Section title="Observed and modelled">
        <p>
          An observed value is a station reading. A modelled value is an estimate from a weather or air quality model. WeatherWarden never averages the two into one number
          labelled observed. Neighbourhood values are modelled from satellite and forecast data, not measured on your street. The ward level dashboard in researcher mode
          uses the same modelled values.
        </p>
      </Section>

      <Section title="The seven states">
        <p>Every number, card and chart shows one of these states.</p>
        <dl className="ww-dl" data-testid="doc-states">
          {HONEST_STATE_MEANING.map(([state, meaning]) => (
            <Fragment key={state}>
              <dt>{state}</dt>
              <dd>{meaning}</dd>
            </Fragment>
          ))}
        </dl>
      </Section>

      <Section title="Units and time">
        <p>
          Pages show the city&apos;s local time and the units you picked in <Link href="/settings">settings</Link>, with the city&apos;s own default first. The API gives
          times in UTC with the city&apos;s time zone beside them, and metric units.
        </p>
      </Section>

      <Section title="Methods">
        <p>
          Each method has a note that gives the steps, the inputs and the limits. They are linked from the <Link href="/methodology">methodology page</Link>.
        </p>
      </Section>
    </>
  ),

  mcp: () => (
    <>
      <Section title="What it is">
        {/* TODO(phase-3): not built yet. The MCP server is being rewritten on the current snapshot; the tools below are its specified set. */}
        <p>
          A read only MCP server. It answers from the same snapshots as the site and the API, so an AI tool and a person looking at a city page see the same numbers.
          Every answer carries the data date, the provenance, the attribution and any warnings.
        </p>
      </Section>

      <Section title="Tools">
        <ul data-testid="mcp-tools">
          <li>
            <code>list_cities</code> and <code>list_wards</code>: the cities and the wards inside them.
          </li>
          <li>
            <code>locate</code>: the ward and city for a latitude and longitude.
          </li>
          <li>
            <code>get_city_now</code>: current conditions with their provenance.
          </li>
          <li>
            <code>get_forecast</code>: hourly and daily forecasts with uncertainty bands.
          </li>
          <li>
            <code>get_air_quality</code>: raw concentrations and the index in the standard you choose.
          </li>
          <li>
            <code>get_heat_stress</code>: WBGT in the sun and in the shade.
          </li>
          <li>
            <code>get_verdict</code>: the verdict with its two main drivers.
          </li>
          <li>
            <code>compare_cities</code>: cities side by side, with a warning when they are not comparable.
          </li>
          <li>
            <code>explain_reading</code>: the method, inputs, uncertainty and limits behind a value.
          </li>
          <li>
            <code>convert_aqi</code>: a concentration converted to an index.
          </li>
          <li>
            <code>get_sources</code> and <code>get_accuracy</code>: the source registry and the accuracy results.
          </li>
        </ul>
      </Section>

      <Section title="Connect a client">
        <p>
          The server runs over HTTP and over stdio for local clients. Anonymous use works at low limits. A researcher mode login gives you a key with higher limits, which the
          server reads from <code>WEATHERWARDEN_API_KEY</code>. The setup block at the end of this page starts the stdio server from a clone of the repository.
        </p>
      </Section>

      <Section title="What it never does">
        <p>
          It has no tool that changes anything. Its answers hold numbers, states and WeatherWarden&apos;s own method text, so no text from a third party reaches the AI tool.
          A location is rounded before it is used and is never stored.
        </p>
      </Section>
    </>
  ),

  recipes: () => (
    <>
      <Section title="Before you copy">
        <p>
          Each example reads the public API, so none of them needs a key. Keep the credit next to the numbers you show: every answer carries an <code>attribution</code> list,
          and every source is on the <Link href="/sources">sources page</Link>.
        </p>
      </Section>
    </>
  ),

  faq: () => (
    <>
      <Section title="Where does the data come from?">
        <p>
          National weather agencies, open air quality networks and open forecast models. Each source, its licence and its credit are on the{" "}
          <Link href="/sources">sources page</Link>.
        </p>
      </Section>

      <Section title="How fresh are the numbers?">
        <p>
          Every number shows its own date. A snapshot is fresh for 10 minutes, and a number older than 60 minutes is replaced by &quot;no live data&quot; instead of being shown.
        </p>
      </Section>

      <Section title="What does modelled mean?">
        <p>An estimate from a model, not a reading from an instrument. Forecasts, neighbourhood values and the heat stress estimate are modelled.</p>
      </Section>

      <Section title="Why does a ward page show city numbers?">
        <p>
          No weather station stands in most wards. A ward page shows the city&apos;s values, labelled with the distance to the nearest station. A neighbourhood value is modelled
          from satellite and forecast data, never measured on your street.
        </p>
      </Section>

      <Section title="Do I need an account?">
        {/* TODO(phase-3): not built yet. Researcher mode (login, keys, exports, ward level dashboard) is not built yet. */}
        <p>
          No. The website and the Mac app need no login. Researcher mode needs one: it gives you API keys with higher limits, the MCP server, developer tools, csv, json and
          citation exports, and a ward level dashboard that starts with Mumbai. Ward values there are modelled from satellite and forecast data, never measured on your street.
        </p>
      </Section>

      <Section title="Is it free?">
        <p>Yes. WeatherWarden is free and open source, forever, researcher mode included. API limits exist to protect the data sources and the servers.</p>
      </Section>

      <Section title="Is my location stored?">
        {/* TODO(phase-3): not built yet. The find-my-ward button and the rounding on the device. */}
        <p>No. Your location is read only when you press the button, rounded on your device and never stored or logged. Settings stay in your browser.</p>
      </Section>

      <Section title="Can I use the data commercially?">
        <p>
          The code is under the Apache License 2.0. The data keeps each source&apos;s own terms, and the <Link href="/sources">sources page</Link> says whether each source allows
          commercial use and redistribution. WeatherWarden is non commercial, and the Open-Meteo free tier is for non commercial use.
        </p>
      </Section>

      <Section title="How do I report a wrong number?">
        <p>
          Open a <a href={`${REPO_URL}/issues/new/choose`}>GitHub issue</a> with the city, the number and the date shown next to it.
        </p>
      </Section>
    </>
  ),
};
