import type { Metadata, Viewport } from "next";
import "../../tokens.css";
import "../styles/fonts.css";
import "./globals.css";
import AnalyticsLazy from "./_ww/AnalyticsLazy";
import WwShell from "./_ww/WwShell";
import { cityAvailability } from "@/lib/ww/cityAvailability";
import { SITE_DESCRIPTION, SITE_TITLE, shareCard } from "@/lib/metadata";
import { SITE_NAME, SITE_URL } from "@/lib/ww/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  // TODO: keywords
  keywords: [],
  applicationName: SITE_NAME,
  // Icon and manifest links from brand/guidelines/head-snippet.html. Fonts are self-hosted
  // through styles/fonts.css; there is no Google Fonts link anywhere.
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: "/apple-touch-icon.png",
  },
  // iOS home-screen install: standalone, titled WeatherWarden, status bar left at the
  // default so it follows the page colour instead of floating over the header.
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  robots: {
    index: true,
    follow: true,
  },
  // The default for routes that set no cards of their own. Pages that set their own openGraph
  // replace this one entirely, so they use pageMetadata from lib/metadata.
  ...shareCard({ title: SITE_TITLE, description: SITE_DESCRIPTION, url: SITE_URL }),
};

export const viewport: Viewport = {
  // The keyboard resizes the layout viewport instead of covering it.
  // viewport-fit=cover runs the page under the notch and home indicator.
  interactiveWidget: "resizes-content",
  viewportFit: "cover",
  themeColor: "#111827",
};

// Refresh menu availability on the same cadence as the stored snapshots.
export const revalidate = 3600;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning className="h-full antialiased font-sans">
      <head>
        {/* Keeps the browser's install offer for the Install button on /settings. It can fire before the page is idle, so it is caught here. */}
        <script dangerouslySetInnerHTML={{ __html: "addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__wwInstall=e})" }} />
        {/* Preloads from brand/guidelines/head-snippet.html: the two files every page paints with. */}
        <link rel="preload" href="/fonts/jersey-10/Jersey10-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link
          rel="preload"
          href="/fonts/jetbrains-mono/JetBrainsMono-Regular.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-full flex flex-col">
        <WwShell cities={await cityAvailability()}>{children}</WwShell>
        <AnalyticsLazy />
      </body>
    </html>
  );
}
