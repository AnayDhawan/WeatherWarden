// Tile b: number synthesizing and data sources. One value is merged from several sources and always shows who reported it and when.
// This is the one interactive tile: the seven honest states as options, and a card with a real recorded example of the chosen one (StatePicker).
import { loadCity } from "@/lib/ww/config";
import StatePicker from "./StatePicker";
import Tile from "./Tile";
import { liveCity, type Live } from "./homeLive";
import { stateExamples } from "./stateExamples";
import "./home.css";

/** Tried in order when Singapore has no real value for a state (a model filled its temperature, or its snapshot is not fresh), so the card is never left empty. */
const FALLBACK_SLUGS = ["berlin", "mumbai", "new-york-city", "london"] as const;

export default async function TileSources() {
  const [sg, nairobi, ...rest] = await Promise.all([liveCity("singapore"), liveCity("nairobi"), ...FALLBACK_SLUGS.map((s) => liveCity(s))]);
  // Nairobi has no recording, so the "no live data" example is a real city with nothing to show.
  const none = nairobi ? null : loadCity("nairobi");
  return (
    <Tile id="feat-sources" span={12} delay={0.1} lead="One value, many sources." rest="Who measured it, and when.">
      <StatePicker examples={stateExamples(sg, none, rest.filter((c): c is Live => c !== null))} />
    </Tile>
  );
}
