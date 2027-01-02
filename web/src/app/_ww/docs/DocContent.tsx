import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { CLIENT_PACKAGES } from "@/lib/ww/recipes";
import { REPO_URL, SITE_URL } from "@/lib/ww/site";
import Section from "../kit/Section";
import CodeBlock from "./CodeBlock";
import DocShot from "./DocShot";
import { HONEST_STATE_MEANING } from "./stateMeaning";

/** The three client packages: what each is, its install line and a three line example. Focusable code boxes, so the sideways scroll works from the keyboard. */
function ClientPackages() {
  return (
    <div data-testid="client-packages">
      {CLIENT_PACKAGES.map((c) => (
        <div key={c.id}>
          <h3>{c.title}</h3>
          <CodeBlock code={c.install.code} label={`${c.install.title}, code`} language={c.install.language} />
          <CodeBlock code={c.example.code} label={`${c.example.title}, code`} language={c.example.language} />
        </div>
      ))}
    </div>
  );
}

/** The written body of each docs page except /docs/api, which has its own route. Keyed by slug from lib/ww/docs.ts. */
export const DOC_BODIES: Record<string, () => ReactNode> = {
  "getting-started": () => (
    <>
      <DocShot what="The WeatherWarden home page at desktop width: the hero scene, the name and the tagline." caption="The home page." />

      <Section title="Read a city page">
        <p>
          Open a city from the <Link href="/cities">cities list</Link>. The scene at the top shows the city at its own time of day. Under it are four numbers:
          temperature, air quality, humidity and wind. Each one shows its date and whether it was observed or modelled.
        </p>
        <p>
          The forecast follows, for the next 24 hours and the next days. Open &quot;sources and status&quot; at the bottom to see every source that was tried, how old its
          data is and its licence.
        </p>
        <DocShot
          what="The Mumbai city page at desktop width, day theme: the scene, the four numbers with their dates, and the start of the forecast."
          caption="A city page: the scene, the four numbers with their dates, and the forecast."
        />
        <DocShot what="A ward page in Mumbai: the ward header, the notice that the values are modelled, and the city level panel." caption="A ward page." />
        <DocShot what="The dashboard with one place saved: its scene, its temperature with the date, and the next 24 hours." caption="The dashboard." />
        <DocShot what="The settings page: units, theme, air quality scale and source, and the export button." caption="The settings page." />
      </Section>

      <Section title="Make one API call">
        <p>Reading needs no key. The first call lists the cities and the second returns one city.</p>
        <CodeBlock code={`curl ${SITE_URL}/api/v1/cities\ncurl ${SITE_URL}/api/v1/city/mumbai`} label="API calls" language="bash" />
        <DocShot
          what="A terminal after the second call, showing the top of the JSON answer: asOf, generatedAt and the start of the attribution list."
          caption="The top of a city answer."
        />
        <p>
          Every city answer carries the data date (<code>asOf</code>), the time it was built (<code>generatedAt</code>) and an <code>attribution</code> list. Show that list
          wherever you show the data. All endpoints are on the <Link href="/docs/api">API page</Link>.
        </p>
      </Section>

      <Section title="Use a client library">
        {/* TODO(publish): packages are not on npm or PyPI yet. The note and the clone steps go when they are published. */}
        <p>The TypeScript and Python clients wrap the same endpoints, send your key if you have one and pass the attribution list through.</p>
        <p>The packages are not on npm or PyPI yet. Build them from a clone (run each line from the repository root):</p>
        <CodeBlock
          code={`cd clients/typescript && npm ci && npm run build
cd clients/python && pip install .
cd mcp/server && npm ci && npm run build`}
          label="Build the clients from a clone"
          language="bash"
        />
        <p>
          In your app, install the TypeScript client with <code>npm install /path/to/clients/typescript</code>. The Python client is in the environment where you ran pip. The MCP
          setup is on the <Link href="/docs/mcp">MCP page</Link>.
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
          Ward pages do not provide ward level estimates. Ward pages show city level data. The website never needs a login.
        </p>
        <DocShot what="Researcher mode dashboard preview, with a ward chosen and its data scope and dates." caption="The ward level dashboard." />
      </Section>

      <Section title="Embed a city or print it in a shell">
        {/* TODO(phase-3): not built yet. The embed widget and the terminal card. */}
        <p>A small widget puts a city on any page. The terminal card prints one in a shell.</p>
        <CodeBlock code={`curl ${SITE_URL}/mumbai`} label="Terminal command" language="bash" />
        <DocShot what="The embed widget on a plain page, next to the terminal card printed in a shell." caption="The widget and the terminal card show the same numbers." />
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
        <DocShot what="The sources and status panel open at the bottom of a city page, with a few sources, their ages and licences visible." caption="Sources and status, open on a city page." />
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
          labelled observed. Ward pages currently show city level data; no ward level estimate is available.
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
        <DocShot what="The seven state badges in a row, as they look on a city page." caption="The seven states, as badges." />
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
        <p>
          A read only MCP server. It reads the same public API as the site, so an AI tool and a person looking at a city page see the same numbers. Every answer says what
          it cannot tell you.
        </p>
      </Section>

      <Section title="Tools">
        <ul data-testid="mcp-tools">
          <li>
            <code>get_city_now</code>: current weather, air quality and heat estimate, with their sources.
          </li>
          <li>
            <code>get_air_quality</code>: pollutant concentrations and air quality indices, with their sources.
          </li>
          <li>
            <code>get_accuracy</code>: how accurate the numbers for a city are known to be.
          </li>
        </ul>
        <p>Each tool takes one input, the city.</p>
      </Section>

      <Section title="Connect a client">
        <p>
          The server runs over stdio, for clients on your own machine. Anonymous use works at low limits. A researcher mode login gives you a key with higher limits, which the
          server reads from <code>WEATHERWARDEN_API_KEY</code>. The setup block at the end of this page starts the server from a clone of the repository.
        </p>
        <DocShot what="An AI tool answering a weather question, with the weatherwarden tool call and its data date visible." caption="An AI tool reading the same snapshots." />
      </Section>

      <Section title="What it never does">
        <p>It has no tool that changes anything, and it never asks for your location.</p>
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
        <DocShot what="The embed widget for London with its temperature, wind, air quality and heat, and every credit line visible." caption="The embed widget." />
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
        <p>An estimate from a model, not a reading from an instrument. Forecasts and the heat stress estimate are modelled.</p>
      </Section>

      <Section title="Why does a ward page show city numbers?">
        <p>
          A ward page shows the city&apos;s values, labelled with the distance from the city reference point to the nearest station when known. No ward level estimate is available today.
        </p>
      </Section>

      <Section title="Do I need an account?">
        {/* TODO(phase-3): not built yet. Researcher mode (login, keys, exports, ward level dashboard) is not built yet. */}
        <p>
          No. The website needs no login. Researcher mode needs one: it gives you API keys with higher limits, the MCP server, developer tools, csv, json and
          citation exports, and a ward level dashboard that starts with Mumbai. Ward pages do not provide ward level estimates.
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
