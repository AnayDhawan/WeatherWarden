import Link from "next/link";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import CopySlot from "../_ww/kit/CopySlot";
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
 * The dashboard shell. The watchlist itself (saving places on this device, adding, reordering, my location) is P8X and waits for the R-8X release
 * box, so this page is the finished empty state and one sample tile built from the recorded replay, for review. No storage, no data leaves the device.
 */
export default async function DashboardPage() {
  const sample = loadCity("mumbai")!;
  const data = await loadCityData(sample.slug);
  return (
    <>
      <PageHeader title="Dashboard" breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "dashboard" }]} />} lede={<CopySlot id="dashboard.lede" />} />
      <p className="ww-cardnote" data-testid="dash-count">
        0 of 6 places
      </p>

      <PixelPanel as="section" title="no places yet" className="ww-dashempty">
        <CopySlot id="dashboard.empty" />
        <div className="ww-dashempty__actions">
          <Link className="ww-btn" href="/cities">
            pick a city
          </Link>
          <Link className="ww-btn" href="/cities">
            pick a ward
          </Link>
          <button type="button" className="ww-btn" disabled aria-describedby="dash-hold">
            use my location
          </button>
        </div>
        <p className="ww-cardnote" id="dash-hold">
          saving places and my location come in a later release
        </p>
      </PixelPanel>

      <h2>sample tile</h2>
      <p className="ww-cardnote">a tile as it will look, built from the sample data; not a place you saved</p>
      <div className="ww-dashgrid">
        <PlaceTile city={sample} data={data} />
      </div>
    </>
  );
}
