// Section three: the six features, one head and six tiles on a 12 column grid (8+4, 4+8, 7+5), so no two rows are the same.
// Every tile carries one real mock fed by the recorded data. Only the sources tile is interactive. Order matches the owner's list as far as the grid allows.
import Reveal from "./Reveal";
import SectionHead from "./SectionHead";
import TileHeadlines from "./TileHeadlines";
import TileMac from "./TileMac";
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
        {await TileMac()}
        {await TileSources()}
        {await TileResearcher()}
        <TileNavigate />
      </div>
    </section>
  );
}
