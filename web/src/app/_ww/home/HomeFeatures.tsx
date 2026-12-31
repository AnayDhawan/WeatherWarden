// Section three: the features, one head and five tiles on a 12 column grid (8+4, 7+5, 12), so no two rows are the same.
// Every tile carries one real mock fed by the recorded data. Only the sources tile is interactive. There is no Mac app (dropped 2026-12-31), so no Mac tile.
import Reveal from "./Reveal";
import SectionHead from "./SectionHead";
import TileHeadlines from "./TileHeadlines";
import TileNavigate from "./TileNavigate";
import TileResearcher from "./TileResearcher";
import TileShare from "./TileShare";
import TileSources from "./TileSources";
import "./home.css";

export default async function HomeFeatures() {
  return (
    <section className="ww-home-section" aria-labelledby="home-features" data-ground="c" data-testid="home-features">
      <Reveal>
        <div className="ww-home-headrow">
          <SectionHead id="home-features" first="Everything the weather needs." second="Each part sourced." />
        </div>
      </Reveal>
      <div className="ww-hfeat">
        {/* the tiles are async server components, called here so the section resolves them in this order */}
        {await TileHeadlines()}
        {await TileShare()}
        {await TileResearcher()}
        <TileNavigate />
        {await TileSources()}
      </div>
    </section>
  );
}
