// Tile f: easy to navigate. The real pieces of the interface in a row: the city search (CityDirectory), the units control (UnitsControl) and the
// theme control (ThemeControl). They are drawn here as stills, not mounted, so a second radio group never shares a name with the footer's
// theme control and the tile adds no second set of controls to the Tab order. The look matches the real controls.
import { loadCities } from "@/lib/ww/config";
import { MoonIcon, SunIcon, SystemIcon } from "../ThemeControl";
import Tile from "./Tile";
import "./home.css";

const QUERY = "sing";

export default function TileNavigate() {
  const all = loadCities();
  const hits = all.filter((c) => `${c.name} ${c.country}`.toLowerCase().includes(QUERY));
  const first = hits[0];
  if (!first) return null;
  const Icons = [SystemIcon, SunIcon, MoonIcon];
  return (
    <Tile id="feat-navigate" span={5} delay={0.1} lead="Easy to get around." rest="Search cities and wards, set units and theme.">
      <div className="ww-hmock ww-hnav" aria-hidden="true" inert>
        <p className="ww-hnav__label">search cities</p>
        <p className="ww-hnav__input">{QUERY}</p>
        <p className="ww-hnav__count">
          {hits.length} of {all.length} cities
        </p>
        <p className="ww-hnav__hit">
          <strong>{first.name}</strong>
        </p>
        <div className="ww-hnav__controls">
          <div className="ww-hnav__seg">
            {Icons.map((Icon, i) => (
              <span key={i} className="ww-hnav__opt" data-on={i === 0 ? "1" : undefined}>
                <Icon />
              </span>
            ))}
          </div>
          <div className="ww-hnav__seg">
            {["auto", "°C", "°F"].map((t, i) => (
              <span key={t} className="ww-hnav__opt" data-on={i === 1 ? "1" : undefined}>
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Tile>
  );
}
