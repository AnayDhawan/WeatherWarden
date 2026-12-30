import Link from "next/link";
import { loadCities } from "@/lib/ww/config";
import { REPO_URL } from "@/lib/ww/site";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import PageHeader from "../_ww/kit/PageHeader";
import Section from "../_ww/kit/Section";

export const metadata = {
  title: "About | WeatherWarden",
};

export default function AboutPage() {
  const cities = loadCities().length;
  return (
    <>
      <PageHeader
        title="About"
        breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "about" }]} />}
        lede={
          <p data-testid="about-lede">
            WeatherWarden shows weather, air quality and heat stress for {cities} cities and for the wards inside the cities that publish ward boundaries. Every number
            carries its source and its date.
          </p>
        }
      />

      <Section title="What it is">
        <p>
          A free weather site, API and Mac app. A city page opens on a pixel scene of the city, drawn in code and lit by the city&apos;s real time of day. Under it are
          the temperature, air quality, humidity and wind, the next 24 hours and the next days, and a heat stress reading.
        </p>
        {/* TODO(phase-3): not built yet. The Mac app (menu bar item, Cmd+K switcher, alerts) ships with the desktop release. */}
        <p>The Mac app puts the temperature and air quality in the menu bar and keeps the last data readable without a connection.</p>
      </Section>

      <Section title="Two ways in">
        {/* TODO(phase-3): not built yet. Researcher mode (login, API keys, the MCP server, developer tools, exports and the ward level dashboard) is not built yet. */}
        <ul data-testid="about-ways">
          <li>
            <strong>The app.</strong> The website and the Mac app need no login.
          </li>
          <li>
            <strong>Researcher mode.</strong> Needs a login. API keys with higher limits, the MCP server that lets AI tools read the same data, developer tools, csv, json and
            citation exports, and a ward level dashboard that starts with Mumbai. Ward values are modelled from satellite and forecast data, not measured on your street.
          </li>
        </ul>
      </Section>

      <Section title="What it does not claim">
        <ul data-testid="about-limits">
          <li>Neighbourhood values are modelled from satellite and forecast data, not measured on your street.</li>
          <li>Forecasts come from open third party weather models. WeatherWarden adds local context and does not run a forecast model of its own.</li>
          <li>A number without a data date is never shown, and a missing number is shown as missing.</li>
        </ul>
        <p>
          The methods are written up on the <Link href="/methodology">methodology page</Link>, and every data source is credited on the <Link href="/sources">sources page</Link>.
        </p>
      </Section>

      <Section title="Free and open source, forever">
        <p>
          The code is licensed under the Apache License 2.0 and lives on <a href={REPO_URL}>GitHub</a>. The art and brand files are licensed under CC BY 4.0 and need a
          credit: &quot;WeatherWarden, by Anay Dhawan and the WeatherWarden team, CC BY 4.0&quot;. The fonts, Jersey 10 and JetBrains Mono, keep their SIL Open Font License 1.1.
          The WeatherWarden name and logo are not licensed. Weather and air quality data stay under each source&apos;s own terms.
        </p>
        <p>API limits exist to protect the data sources and the servers.</p>
      </Section>

      <Section title="Contact">
        <p>
          The way to report a wrong number, a bug or a missing city is a <a href={`${REPO_URL}/issues/new/choose`}>GitHub issue</a>. To help build it, read{" "}
          <a href={`${REPO_URL}/blob/main/CONTRIBUTING.md`}>CONTRIBUTING</a>.
        </p>
        <p>
          WeatherWarden has no contact email. The issue form and the <a href={REPO_URL}>repository</a> are how you reach the project, and what is said there is public.
        </p>
      </Section>
    </>
  );
}
