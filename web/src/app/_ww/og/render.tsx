/** Builds the share card image for a city or a ward. Used by the opengraph-image and twitter-image routes. */
import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { cityDataForPage } from "@/lib/ww/cityAvailability";
import { loadCity, loadWard } from "@/lib/ww/config";
import { wardKind, wardTitle } from "../ward/wardLabels";
import { cardFonts, wordmarkSrc } from "./fonts";
import { shareModel, type WardSubject } from "./model";
import { sceneSrc } from "./scenePng";
import ShareCard, { CARD } from "./ShareCard";

export const CARD_ALT =
  "A WeatherWarden share card: the pixel art scene of the place, its temperature and air quality with how each is known, the data date and the sources";

export async function shareImage(citySlug: string, wardId?: string): Promise<ImageResponse> {
  const city = loadCity(citySlug);
  if (!city) notFound();
  let ward: WardSubject | undefined;
  if (wardId) {
    const found = loadWard(city.slug, wardId);
    if (!found) notFound();
    ward = { title: wardTitle(city, found), kind: wardKind(city) };
  }
  const model = shareModel(city, await cityDataForPage(city.slug), ward);
  const at = model.asOf ? new Date(model.asOf) : new Date();
  const [fonts, mark, scene] = await Promise.all([cardFonts(), wordmarkSrc(), sceneSrc(city.slug, at, city.geo.lat, city.geo.lon)]);
  return new ImageResponse(<ShareCard model={model} scene={scene} mark={mark} />, { ...CARD, fonts });
}
