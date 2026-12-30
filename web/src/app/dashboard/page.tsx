import Link from "next/link";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import PageHeader from "../_ww/kit/PageHeader";
import PixelPanel from "../_ww/kit/PixelPanel";
import PlaceTile from "../_ww/dashboard/PlaceTile";
import { loadCity } from "@/lib/ww/config";
import { loadCityData } from "@/lib/ww/snapshots";
import "../_ww/dashboard/dashboard.css";

export const metadata = {
  title: "Dashboard | WeatherWarden",
};

// Picks up the hourly snapshot.
export const revalidate = 3600;

/**
 * The dashboard: a watchlist of up to six places kept on this device, with one tile per place.
 * TODO(phase-3): not built yet. Saving, adding, reordering and "use my location" are not wired. The page shows the empty state and one tile built from the recorded
 * replay, so the tile design can be reviewed. No storage, and no data leaves the device.
 */
export default async function DashboardPage() {
  const example = loadCity("mumbai")!;
  const data = await loadCityData(example.slug);
  return (
    <>
      <PageHeader
        title="Dashboard"
        breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "dashboard" }]} />}
        lede={
          <p data-testid="dashboard-lede">
            Keep up to six places on one page. A tile shows the city scene, the current temperature with its date and the next 24 hours. Your places are saved only on this
            device.
          </p>
        }
      />
      {/* TODO(phase-3): not built yet. The "0 of 6 places" counter comes back with saving, when there is a count to show. */}
      <div className="ww-dashrow">
        <PixelPanel as="section" title="no places saved" className="ww-dashempty">
          <p data-testid="dash-empty">Add a city, a ward or your own location. Each place becomes a tile with its scene, its temperature and the next 24 hours.</p>
          <div className="ww-dashempty__actions">
            {/* one way in: a ward is picked from its city's page, so there is no second "pick a ward" link to the same list */}
            <Link className="ww-btn" href="/cities">
              pick a city or ward
            </Link>
            <button type="button" className="ww-btn" disabled aria-describedby="dash-hold">
              use my location
            </button>
          </div>
          <p className="ww-cardnote" id="dash-hold">
            Your location is rounded on your device and never stored.
          </p>
        </PixelPanel>

        <section aria-labelledby="dash-example" className="ww-dashexample">
          <h2 id="dash-example">What a place looks like</h2>
          <p className="ww-cardnote">This tile shows Mumbai. It is an example, not one of your places.</p>
          <div className="ww-dashgrid">
            <PlaceTile city={example} data={data} />
          </div>
        </section>
      </div>
    </>
  );
}
