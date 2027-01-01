import Link from "next/link";
import { KEY_REQUESTS_PER_MINUTE, REQUESTS_PER_MINUTE } from "@/lib/rateLimit";
import { FOOTER_SAFETY, REPO_URL } from "@/lib/ww/site";
import { TRUST_UPDATED } from "@/lib/ww/trust";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import PageHeader from "../_ww/kit/PageHeader";
import Section from "../_ww/kit/Section";

export const metadata = {
  title: "Terms | WeatherWarden",
};

/** The plain terms for the website and the API. The limits come from the rate limiter itself, so the page and the API cannot disagree. */
export default function TermsPage() {
  return (
    <>
      <PageHeader
        title="Terms"
        breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "terms" }]} />}
        lede={
          <p data-testid="terms-lede">
            WeatherWarden is a free and open source project. These are the plain terms for using the website and the API. Updated {TRUST_UPDATED}.
          </p>
        }
      />

      <Section title="Using WeatherWarden" className="ww-prose">
        <p>
          The website and the API are free to use. The website needs no login. You may use the numbers in your own apps, bots, pages and reports if you follow these terms and
          keep the credits next to them, as described on the <Link href="/attribution">attribution page</Link>.
        </p>
      </Section>

      <Section title="Not for emergencies" className="ww-prose">
        <p>{FOOTER_SAFETY} Heat and air quality numbers are information, not medical or safety advice. Do not base a decision that puts people at risk on WeatherWarden alone.</p>
      </Section>

      <Section title="How far the numbers can be trusted" className="ww-prose">
        <p>
          Forecasts come from open weather models run by other organisations. Readings come from stations and from open networks. Neighbourhood values are modelled, not measured
          on your street. Any of them can be late, missing or wrong, which is why every number shows its source and its data date.
        </p>
      </Section>

      <Section title="Fair use" className="ww-prose">
        <ul data-testid="terms-limits">
          <li>{REQUESTS_PER_MINUTE} requests a minute for each client without a key.</li>
          <li>{KEY_REQUESTS_PER_MINUTE} requests a minute for each API key.</li>
          <li>Do not work around these limits, copy the whole dataset on a loop, or send traffic meant to disrupt the service.</li>
        </ul>
        <p>We may slow or block a client that does, and revoke an API key that is used this way.</p>
      </Section>

      <Section title="Accounts and API keys" className="ww-prose">
        <p>
          Keep your keys secret. What is done with a key is your responsibility until you revoke it, which you can do at any time. You can delete your account whenever you
          like. What an account holds is on the <Link href="/privacy">privacy page</Link>.
        </p>
      </Section>

      <Section title="The data belongs to its sources" className="ww-prose">
        <p>
          Every source keeps its own licence. Some of them do not allow commercial use, and WeatherWarden is non commercial. If you plan to use the numbers in something
          that earns money, check the licence of each source on the <Link href="/sources">sources page</Link> first.
        </p>
      </Section>

      <Section title="Code, art and fonts" className="ww-prose">
        <p>
          The code is under the Apache License 2.0. The art and brand files are under CC BY 4.0. The fonts keep their own licence, the SIL Open Font License 1.1. The full
          texts are in the <a href={REPO_URL}>repository</a>.
        </p>
      </Section>

      <Section title="No warranty" className="ww-prose">
        <p>
          WeatherWarden is provided as it is, with no promise that it is always available or correct. As far as the law allows, the people who maintain it are not liable
          for a loss that comes from using it.
        </p>
      </Section>

      <Section title="Changes and questions" className="ww-prose">
        <p>
          These terms may change. The date at the top moves when they do, and the repository history shows every edit. For a question, open an issue on{" "}
          <a href={`${REPO_URL}/issues/new/choose`}>GitHub</a>. Report a security problem through the private form in the{" "}
          <a href={`${REPO_URL}/blob/main/SECURITY.md`}>security policy</a>.
        </p>
      </Section>
    </>
  );
}
