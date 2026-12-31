import { TODO, type City, type Ward } from "@/lib/ww/config";

/** What the city calls its areas ("ward", "planning area", "community district"), or "ward" while the registry has not decided. */
export function wardUnit(city: City): string {
  return city.ward_unit === TODO ? "ward" : city.ward_unit;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A bare code ("A", "F/S", "K/E"): means nothing without the unit word in front. */
const isBareCode = (name: string) => /^[A-Za-z0-9/-]{1,4}$/.test(name);

/**
 * The name the page shows as its title. Most names stand alone ("Bukit Timah", "District 1"); Mumbai's are bare BMC codes ("A", "F/S"), which
 * only mean something with the unit in front, so those read "Ward F/S".
 */
export function wardTitle(city: City, ward: Ward): string {
  return isBareCode(ward.name) ? `${cap(wardUnit(city))} ${ward.name}` : ward.name;
}

/** The last breadcrumb: the title with the unit word lowercase like every other structural crumb ("ward F/S"). Names that stand alone are written as they are. */
export function wardCrumb(city: City, ward: Ward): string {
  return isBareCode(ward.name) ? `${wardUnit(city).toLowerCase()} ${ward.name}` : ward.name;
}

/** "Planning area": the start of the line under the title ("Planning area in Singapore"). */
export function wardKind(city: City): string {
  return cap(wardUnit(city));
}
