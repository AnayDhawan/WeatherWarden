import Image from "next/image";
import CityPicker from "./_ww/CityPicker";
import DitherEdge from "./_ww/kit/DitherEdge";
import HeroScenery from "./_ww/kit/HeroScenery";
import PrepaintScript from "./_ww/kit/PrepaintScript";
import HomeNow from "./_ww/home/HomeNow";
import { TAGLINE } from "@/lib/ww/site";

export const metadata = {
  title: "WeatherWarden",
};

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

      <h2 id="cities">Choose your city</h2>
      <CityPicker />
    </>
  );
}
