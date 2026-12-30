import Image from "next/image";
import DitherEdge from "./_ww/kit/DitherEdge";
import HeroScenery from "./_ww/kit/HeroScenery";
import PrepaintScript from "./_ww/kit/PrepaintScript";
import HomeCities from "./_ww/home/HomeCities";
import HomeFaq from "./_ww/home/HomeFaq";
import HomeFeatures from "./_ww/home/HomeFeatures";
import HomeFigures from "./_ww/home/HomeFigures";
import HeroCue from "./_ww/home/HeroCue";
import HomeOpen from "./_ww/home/HomeOpen";
import { TAGLINE } from "@/lib/ww/site";

export const metadata = {
  title: "WeatherWarden",
};

// Picks up the hourly snapshot.
export const revalidate = 3600;

export default async function HomePage() {
  return (
    <>
      {/* The hero is the whole screen: the brand scenery, gently moving, with the logo and the tagline in the middle and nothing else on it.
          The nav stays hidden until the page scrolls; it then slides in solid and sticks. */}
      <section className="ww-lander" aria-label="WeatherWarden" data-ww-hero>
        <HeroScenery />
        {/* night or day art from the visitor's clock, set before the hero paints */}
        <PrepaintScript scenery />
        <div className="ww-lander__panel">
          <h1 className="ww-wordmark">
            <Image className="ww-wordmark-night" src="/brand/logo/wordmark-on-dark.svg" alt="WeatherWarden" width={1526} height={200} unoptimized priority />
            <Image className="ww-wordmark-day" src="/brand/logo/wordmark.svg" alt="WeatherWarden" width={1526} height={200} unoptimized priority />
          </h1>
          <p className="ww-lander__tagline">{TAGLINE}</p>
        </div>
        <HeroCue />
        <DitherEdge />
      </section>

      {/* Under the hero, plain and sober on the one page ground, in Zephium's lander rhythm: a left head, then one wide visual, repeated. Order: four figures,
          the cities, the six features (six tiles on a bento grid, one interactive), the FAQ, links to the code. Each part carries real components fed by the
          recorded data. No pattern, no band, no call to action. */}
      <div className="ww-home">
        <HomeFigures />
        <HomeCities />
        <HomeFeatures />
        <HomeFaq />
        <HomeOpen />
      </div>
    </>
  );
}
