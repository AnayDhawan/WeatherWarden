import Link from "next/link";
import { STORAGE_KEY as SETTINGS_KEY } from "@/lib/settings/store";
import { STORAGE_KEY as WARDS_KEY } from "@/lib/savedWards";
import { THEME_KEY } from "@/lib/ww/theme";
import { REPO_URL } from "@/lib/ww/site";
import { TRUST_UPDATED } from "@/lib/ww/trust";
import { EMAILS_PER_HOUR_PER_MAILBOX } from "@/lib/rateLimit";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import PageHeader from "../_ww/kit/PageHeader";
import Section from "../_ww/kit/Section";

export const metadata = {
  title: "Privacy | WeatherWarden",
};

/**
 * What the code really does with personal data, written from the code: the storage keys, the position routes, the account tables and the rate limiter are
 * imported or checked by privacy/page.test.tsx, so the page cannot drift from them without a failing test.
 */
export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        title="Privacy"
        breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "privacy" }]} />}
        lede={
          <p data-testid="privacy-lede">
            The website needs no login and shows no ads. It asks for your position only when you press a button, and it keeps nothing about where you are. Updated{" "}
            {TRUST_UPDATED}.
          </p>
        }
      />

      <Section title="What stays on your device" className="ww-prose">
        <p>These are kept in your browser&apos;s local storage. They do not leave your device unless you sign in and turn on synced settings.</p>
        <ul data-testid="privacy-storage">
          <li>
            <code>{THEME_KEY}</code>: the light, dark or system choice.
          </li>
          <li>
            <code>{SETTINGS_KEY}</code>: your settings, which are units, air quality standard, air quality source, animations and language.
          </li>
          <li>
            <code>{WARDS_KEY}</code>: the wards you track on the dashboard.
          </li>
        </ul>
        <p>There are no advertising or tracking cookies. The only cookies are the sign in cookies described below, and they exist only if you sign in.</p>
        <p>
          Pages and pictures you open are also kept in your browser&apos;s cache, so they open again when you are offline. Clearing this site&apos;s data in your browser removes them.
          Nothing from your account or from the API is kept there.
        </p>
      </Section>

      <Section title="Your position" className="ww-prose">
        <ul data-testid="privacy-position">
          <li>
            <strong>The sky on the home page.</strong> Our host&apos;s edge network reads a rough position from your IP address, so the sky can follow the time of day where you are.
            The answer is not stored, not logged and not cached. If it is missing, the page uses your device&apos;s clock instead.
          </li>
          <li>
            <strong>Find my ward.</strong> Your browser shares a precise position only after you press the button and allow it. The position is rounded to three decimals
            (about 110 metres), checked against ward outlines on our server and dropped. It is not logged, not stored and not cached.
          </li>
          <li>
            <strong>Weather sources never see you.</strong> Our servers ask them about the fixed point of each city. No visitor position is ever sent to a weather or air
            quality provider.
          </li>
        </ul>
      </Section>

      <Section title="Accounts" className="ww-prose">
        <p>
          An account is optional. You need one only for API keys and for settings that follow you between devices. You sign in with a link sent to your email or with Google.
          There are no passwords.
        </p>
        <p>The account holds:</p>
        <ul data-testid="privacy-account">
          <li>your email address and your role;</li>
          <li>your synced settings, the same five fields as on your device;</li>
          <li>for each API key: its name, the first characters of the key, a hash of the key, and the times it was created, last used and revoked.</li>
        </ul>
        <p>
          The key itself is shown once, when you make it, and only its hash is stored, so nobody can read it back. You can download everything the account holds as one file, and you
          can delete the account: the account and every row that belongs to it are removed.
        </p>
        <p>
          Accounts live at Supabase, which also sends the sign in mail. If you choose Google, it sends your email address, name and picture to Supabase, which keeps them with the account. WeatherWarden reads only the email address. While you are signed in
          there are two cookies: a session cookie that scripts cannot read, and <code>ww-signed-in</code>, a flag with no secret in it that lasts a year so the page knows to
          ask for your synced settings. Signing out removes both.
        </p>
      </Section>

      <Section title="Limits and logs" className="ww-prose">
        <p>
          To keep the free API fair, each client is counted per minute. The counter is stored under a keyed hash of your IP address (an IPv6 address is counted by its network
          part), so the address itself never reaches our store or our logs. The count expires with its window, which is a minute, or an hour for sign in mails: a mailbox gets at
          most {EMAILS_PER_HOUR_PER_MAILBOX} an hour. Our host, Vercel, keeps ordinary server logs under its own policy.
        </p>
      </Section>

      <Section title="Page view counts" className="ww-prose">
        <p>
          The site counts page views with Vercel Web Analytics. It uses no cookies, follows nobody from site to site and loads after the page is idle. Blocking it changes
          nothing on the page.
        </p>
      </Section>

      <Section title="Who else handles data" className="ww-prose">
        <ul data-testid="privacy-others">
          <li>Vercel hosts the site and counts page views.</li>
          <li>Upstash holds the rate limit counters and the latest city snapshots. Neither holds anything about a person.</li>
          <li>Supabase holds accounts, only if you make one.</li>
          <li>Google is involved only if you sign in with it.</li>
        </ul>
        <p>Data sources are listed on the <Link href="/sources">sources page</Link>. They send numbers to us; we send nothing about you to them.</p>
      </Section>

      <Section title="Your choices and questions" className="ww-prose">
        <p>
          Clear the site&apos;s local storage to forget your device settings. Delete your account to remove everything the server holds. For a question or a correction, open an
          issue on <a href={`${REPO_URL}/issues/new/choose`}>GitHub</a>. Report a security problem through the private reporting form described in the{" "}
          <a href={`${REPO_URL}/blob/main/SECURITY.md`}>security policy</a>, not in a public issue. Changes to this page are in the repository history.
        </p>
      </Section>
    </>
  );
}
