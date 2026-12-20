import { SOURCES } from "@/lib/data/registry/sources";
import Breadcrumb from "../_ww/kit/Breadcrumb";
import CopySlot from "../_ww/kit/CopySlot";
import PageHeader from "../_ww/kit/PageHeader";
import SettingsForm, { type SourceOption } from "../_ww/settings/SettingsForm";

export const metadata = {
  title: "Settings | WeatherWarden",
};

const AQ_VARS = ["pm25_ugm3", "pm10_ugm3", "o3_ugm3", "no2_ugm3", "so2_ugm3", "co_mgm3"];

/** Air quality sources the site can reach for free: active registry entries that give pollutant values. */
function aqSources(): SourceOption[] {
  return SOURCES.filter((s) => (s.status ?? "active") === "active" && s.provides.some((v) => AQ_VARS.includes(v))).map((s) => ({ id: s.id, name: s.name }));
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" breadcrumb={<Breadcrumb items={[{ label: "home", href: "/" }, { label: "settings" }]} />} lede={<CopySlot id="settings.lede" />} />
      <SettingsForm sources={aqSources()} />
    </>
  );
}
