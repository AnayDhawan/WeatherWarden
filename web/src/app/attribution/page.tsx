import Link from "next/link";
import { BRAND_CREDIT, TRUST_UPDATED } from "@/lib/ww/trust";
import { REPO_URL } from "@/lib/ww/site";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import PageHeader from "../_ww/kit/PageHeader";
import Section from "../_ww/kit/Section";

export const metadata = {
  title: "Attribution | WeatherWarden",
};

/** What to credit when WeatherWarden's data, code or art is reused. Each source's own credit line lives on /sources; this page is about the reuser's side. */
export default function AttributionPage() {
  return (
    <>
      <PageHeader
        title="Attribution"
        breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "attribution" }]} />}
        lede={
          <p data-testid="attribution-lede">
            What to credit when you show WeatherWarden&apos;s numbers, or reuse its code or art. Updated {TRUST_UPDATED}.
          </p>
        }
      />

      <Section title="The data" className="ww-prose">
        <p>
          Every API answer carries an <code>attribution</code> list with one credit line for each source behind the numbers. Show all of the lines wherever you show the data,
          as they are, without trimming or rewording them. The embed widget and the share cards already carry their credits: leave them visible and do not crop them off.
        </p>
        <p>
          Each source&apos;s credit line, licence and terms are on the <Link href="/sources">sources page</Link>. A link back to WeatherWarden is welcome, and the credit lines are
          what is required.
        </p>
      </Section>

      <Section title="The art and brand files" className="ww-prose">
        <p>
          The logo, wordmark, icons, backgrounds, patterns and social images are licensed under CC BY 4.0. Credit is required wherever they are used, for example:
        </p>
        <p data-testid="attribution-credit">{BRAND_CREDIT}</p>
        <p>Add a link to the project where you can.</p>
      </Section>

      <Section title="The code" className="ww-prose">
        <p>
          The code is under the Apache License 2.0. Keep the licence text and the copyright notices when you copy or change it. The{" "}
          <a href={`${REPO_URL}/blob/main/LICENSE`}>licence</a> explains the rest.
        </p>
      </Section>

      <Section title="The fonts" className="ww-prose">
        <p>Jersey 10 and JetBrains Mono are under the SIL Open Font License 1.1. Each font folder in the repository carries its licence file.</p>
      </Section>

      <Section title="Not sure" className="ww-prose">
        <p>
          If a case is not covered here, open an issue on <a href={`${REPO_URL}/issues/new/choose`}>GitHub</a> and ask. How the numbers are used and what they can claim is in
          the <Link href="/terms">terms</Link>.
        </p>
      </Section>
    </>
  );
}
