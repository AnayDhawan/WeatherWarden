import Image from "next/image";
import DitherEdge from "./_ww/kit/DitherEdge";
import HeroScenery from "./_ww/kit/HeroScenery";
import PrepaintScript from "./_ww/kit/PrepaintScript";
import HomeFaq from "./_ww/home/HomeFaq";
import HomeNow from "./_ww/home/HomeNow";
import { HomeBeyond, HomeCities, HomeFeatures, HomeHonest, HomeOpen, HomeRoadmap } from "./_ww/home/HomeSections";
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
      <section className="ww-lander" aria-label="WeatherWarden">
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
        <DitherEdge />
      </section>

      <HomeNow />

      {/* under the hero, in Zephium's lander order: five cities as a stack of pictures, the features (a scene and a source for every city,
          honest states, beyond the website, the roadmap with four figures), link rows, a FAQ. No call to action, no logo wall. */}
      <HomeCities />
      <HomeFeatures />
      <HomeHonest />
      <HomeBeyond />
      <HomeRoadmap />
      <HomeOpen />
      <HomeFaq />
    </>
  );
}
