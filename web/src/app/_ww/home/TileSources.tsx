// Tile b: number synthesizing and data sources. One value is merged from several sources and always shows who reported it and when.
// This is the one interactive tile: the seven honest states as options, and a card with a real recorded example of the chosen one (StatePicker).
import { loadCity } from "@/lib/ww/config";
import StatePicker from "./StatePicker";
import Tile from "./Tile";
import { liveCity } from "./homeLive";
import { stateExamples } from "./stateExamples";
import "./home.css";

export default async function TileSources() {
  const [sg, nairobi] = await Promise.all([liveCity("singapore"), liveCity("nairobi")]);
  // Nairobi has no recording, so the "no live data" example is a real city with nothing to show.
  const none = nairobi ? null : loadCity("nairobi");
  return (
    <Tile id="feat-sources" span={8} delay={0.1} lead="One value, many sources." rest="It shows who measured it and when.">
      <StatePicker examples={stateExamples(sg, none)} />
    </Tile>
  );
}
