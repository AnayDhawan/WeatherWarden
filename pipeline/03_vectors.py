"""Stage 03 — Add the population and access layers to the grid.

What it does:
    Adds the three human-exposure indicators the satellite layers cannot see, one
    value per cell:
      - pop_density_km2, from WorldPop's 100 m population raster via Earth Engine.
      - slum_pct, the share of each cell covered by mapped Datameet slum-cluster
        polygons. These are real observed boundaries, which is why they were
        chosen over the modelled GHS-SMOD proxy originally planned.
      - hospital_dist_m, straight-line distance from the cell centroid to the
        nearest OpenStreetMap hospital, pulled with osmnx.

    There is no elderly share. WorldPop's India age-sex product applies district
    age structure to a population raster, so across the Mumbai grid it carried
    two meaningful values, one per revenue district. That is a district dummy,
    not a ward measurement, and it was removed rather than published (issue
    #167). The one age indicator that survives is the Census 2011 0-6 share,
    joined per ward in stage 04.

Inputs:
    ../data/grid_1km_gee.geojson    the grid from stage 02
    ../data/bmc_wards.geojson       ward boundaries
    ../data/slumClusters.geojson    mapped slum-cluster polygons (Datameet)
    Google Earth Engine             WorldPop population raster (needs auth)
    OpenStreetMap                   hospital locations, via osmnx (network call)

Outputs:
    ../data/grid_1km_vectors.geojson    the grid plus pop_density_km2,
                                        slum_pct, hospital_dist_m
    ../data/osm_hospitals.geojson       the hospital points the run used
    ../data/provenance/03.json          hospital count, Overpass endpoint, query
                                        time, WorldPop image and coverage

Notes:
    The hospital query covers the ward union plus HOSPITAL_QUERY_BUFFER_M, so a
    cell at the edge of the city can use a hospital just across the boundary
    (issue #220).

    WORLDPOP_YEAR is pinned rather than left on .first(). An unpinned call would
    silently re-target a different vintage the moment WorldPop publishes a newer
    India image, changing published figures with no code change to notice.

    hospital_dist_m is Euclidean, not network distance. A river or a rail line
    between a cell and its nearest hospital is not accounted for; stated as a
    limitation in the methodology rather than modelled.

See docs/methodology.md sections 3 and 10.

Run:
    .venv\\Scripts\\activate
    python 03_vectors.py
"""

from __future__ import annotations

import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import geopandas as gpd

# ee and osmnx are imported where they are used, not here, so the local geometry
# work below (compute_slum_pct, compute_hospital_distance) can be imported and
# tested without Earth Engine or osmnx installed (issue #207).
import _provenance
from _gee_auth import init_ee, resolve_project
from _city import load_city

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
_CITY = load_city()
WARDS_PATH = _CITY.boundaries_path
# From the city config's "slums" block (issue #201). None for a city with no
# mapped layer, which is the normal case for any city but Mumbai; see the "Known
# limits" section of docs/adding-a-city.md.
SLUMS_PATH = _CITY.slums_path
# Derived from the config for the same reason as stage 02. This stage already
# read _CITY for its boundaries and projection while writing to the default
# city's hardcoded paths, so a Pune run pulled Pune's wards and then wrote the
# result over Mumbai's grid.
GRID_PATH = _CITY.grid_path("_gee")
OUT_PATH = _CITY.grid_path("_vectors")

GEE_PROJECT = resolve_project()
UTM_CRS = _CITY.projected_crs
WGS84 = "EPSG:4326"

# Most recent year WorldPop's population collection publishes for India (verified live
# 2026-07-21: only one India image exists, system:index "IND_2020"). Pinned explicitly
# rather than left on .first() — an unpinned call would silently re-target a different
# vintage the moment WorldPop adds a newer India image, with no code change to notice.
WORLDPOP_YEAR = "2020"

# Share of grid cells that must receive a WorldPop value for the stage to pass.
MIN_POP_COVERAGE = 0.9

# Public Overpass instances, tried in order. The main one returns 502 under load
# often enough to have failed a scheduled refresh on its own (2026-10-17).
OVERPASS_URLS = [
    "https://overpass-api.de/api",
    "https://overpass.kumi.systems/api",
    "https://overpass-api.de/api",
]
OVERPASS_RETRY_WAIT_S = 20

# What the hospital query asks OSM for. Recorded with the run (issue #219).
OSM_HOSPITAL_TAGS = {"amenity": "hospital"}

# Hospitals just outside the city boundary still serve the cells near it, so the
# query polygon is the ward union grown by this many metres (issue #220). On the
# 2026-11-20 check, with the same saved OSM result, 18 of 547 cells moved by more
# than 250 m (largest 4,592 m, all in wards R/C and T) and 4 of 24 wards changed
# rank by one place. The cell set and the other four indicators are untouched;
# only cells whose nearest hospital lies across the boundary change. Set to 0 to
# reproduce the earlier unbuffered behaviour. See docs/methodology.md section 4.
HOSPITAL_QUERY_BUFFER_M = 5000

# The hospital points a run used, so the exact set can be inspected (issue #219).
# OSM is ODbL, which the site already credits.
HOSPITALS_PATH = _CITY.out("osm_hospitals.geojson")


def load_grid_fc(path: Path) -> ee.FeatureCollection:
    import ee

    with open(path, encoding="utf-8") as f:
        gj = json.load(f)
    features = [ee.Feature(ee.Geometry(f["geometry"]), {"grid_id": f["properties"]["grid_id"]}) for f in gj["features"]]
    return ee.FeatureCollection(features)


def pull_worldpop(grid_fc: ee.FeatureCollection) -> dict:
    """Total population per cell, via GEE reduceRegions(sum)."""
    import ee

    img = (
        ee.ImageCollection("WorldPop/GP/100m/pop_age_sex")
        .filterBounds(grid_fc)
        .filter(ee.Filter.eq("system:index", f"IND_{WORLDPOP_YEAR}"))
        .first()
    )
    band_names = img.bandNames().getInfo()

    total_pop = img.select(band_names).reduce(ee.Reducer.sum()).rename("total_pop")
    # setOutputs is not optional. reduceRegions names its output after the band
    # only when the image has more than one band; with a single band it uses the
    # reducer's own name, "sum". Removing the elderly band (#167) left one band,
    # every lookup of "total_pop" below came back None, and the scheduled
    # refresh dropped all 547 cells (#171).
    zonal = total_pop.reduceRegions(
        collection=grid_fc,
        reducer=ee.Reducer.sum().setOutputs(["total_pop"]),
        scale=100,
    )
    result = zonal.getInfo()

    out = {}
    for feat in result["features"]:
        p = feat["properties"]
        out[p["grid_id"]] = {"total_pop": p.get("total_pop")}
    return out


def compute_slum_pct(
    grid_gdf: gpd.GeoDataFrame,
    slums_path: Path | None = SLUMS_PATH,
    utm_crs: str = UTM_CRS,
) -> dict:
    """Percent of each cell covered by mapped slum clusters.

    With no layer, every cell is None, not 0.0 (issue #201). "0% slum cover" and
    "no slum data for this city" are different statements, and a zero here was
    published through /cells and /export as a measurement that the quality gate
    could not tell from a real one. The column is context only, so scores are
    unaffected either way.
    """
    if slums_path is None:
        print("[WARN] no slum layer configured for this city; slum_pct will be null for all cells.")
        return {gid: None for gid in grid_gdf["grid_id"]}
    if not Path(slums_path).exists():
        # Configured but absent is a broken checkout, not a city without a layer.
        # Writing null here would pass the gate (the column is optional) and
        # publish "no data" for a city that has data.
        raise FileNotFoundError(
            f"the city config declares a slum layer at {slums_path}, but the file is missing"
        )

    slums = gpd.read_file(slums_path)
    if slums.crs is None:
        slums = slums.set_crs(WGS84)
    slums_utm = slums.to_crs(utm_crs)
    slums_utm["geometry"] = slums_utm.geometry.buffer(0)  # fix invalid ring topology
    slums_utm = slums_utm[slums_utm.geometry.is_valid & ~slums_utm.geometry.is_empty]

    grid_utm = grid_gdf[["grid_id", "geometry"]].to_crs(utm_crs).copy()
    grid_utm["cell_area"] = grid_utm.geometry.area

    inter = gpd.overlay(grid_utm, slums_utm[["geometry"]], how="intersection")
    inter["piece_area"] = inter.geometry.area
    slum_area_by_id = inter.groupby("grid_id")["piece_area"].sum()

    grid_utm["slum_area"] = grid_utm["grid_id"].map(slum_area_by_id).fillna(0.0)
    grid_utm["slum_pct"] = (grid_utm["slum_area"] / grid_utm["cell_area"] * 100).clip(upper=100)
    return dict(zip(grid_utm["grid_id"], grid_utm["slum_pct"]))


def query_polygon(ward_union_wgs84, utm_crs: str = UTM_CRS, buffer_m: float = HOSPITAL_QUERY_BUFFER_M):
    """The area sent to Overpass: the ward union, grown by buffer_m metres.

    The buffer is applied in the projected CRS so it is metres, then the polygon
    goes back to WGS84 for osmnx. A buffer of 0 returns the union unchanged.
    """
    if not buffer_m:
        return ward_union_wgs84
    union_utm = gpd.GeoSeries([ward_union_wgs84], crs=WGS84).to_crs(utm_crs).iloc[0]
    return gpd.GeoSeries([union_utm.buffer(buffer_m)], crs=utm_crs).to_crs(WGS84).iloc[0]


def fetch_hospitals(polygon):
    """OSM hospitals inside the polygon, retrying across Overpass instances.

    Returns (features, endpoint): the endpoint that answered, and None for both
    when every endpoint failed. Split out so tests can stub the one network call
    and exercise the distance arithmetic around it.
    """
    import osmnx as ox

    for attempt, url in enumerate(OVERPASS_URLS, start=1):
        ox.settings.overpass_url = url
        try:
            return ox.features_from_polygon(polygon, tags=OSM_HOSPITAL_TAGS), url
        except Exception as exc:
            print(f"[WARN] OSM hospital query {attempt}/{len(OVERPASS_URLS)} failed at {url} ({exc})")
            if attempt < len(OVERPASS_URLS):
                time.sleep(OVERPASS_RETRY_WAIT_S)
    return None, None


class HospitalResult:
    """Per-cell distances plus what the OSM query returned (issue #219).

    A plain class rather than a dataclass: the numbered stage files are loaded
    by path in the tests, without being registered in sys.modules, and
    dataclasses cannot resolve their own module in that case.
    """

    def __init__(
        self,
        distances: dict,
        hospitals_found: int = 0,
        overpass_url: str | None = None,
        queried_at: str | None = None,
        buffer_m: float = 0,
        points: "gpd.GeoDataFrame | None" = None,
    ) -> None:
        self.distances = distances
        self.hospitals_found = hospitals_found
        self.overpass_url = overpass_url
        self.queried_at = queried_at
        self.buffer_m = buffer_m
        self.points = points


def hospital_points(hospitals_utm: "gpd.GeoDataFrame") -> "gpd.GeoDataFrame":
    """One WGS84 point per OSM feature, with only the columns worth publishing.

    osmnx returns a wide, ragged table (lists, dicts, tags that exist on a few
    rows), which GeoJSON cannot always serialise, so the stored set keeps the
    element type, id and name.
    """
    flat = hospitals_utm.reset_index()
    n = len(flat)
    type_col = next((c for c in ("element", "element_type") if c in flat.columns), None)
    id_col = next((c for c in ("id", "osmid") if c in flat.columns), None)
    names = flat["name"].astype(str).where(flat["name"].notna(), "") if "name" in flat.columns else [""] * n
    out = gpd.GeoDataFrame(
        {
            "osm_type": flat[type_col].astype(str).tolist() if type_col else [""] * n,
            "osm_id": flat[id_col].astype("int64").tolist() if id_col else [0] * n,
            "name": list(names),
        },
        geometry=flat.geometry.values,
        crs=hospitals_utm.crs,
    )
    return out.to_crs(WGS84)


def compute_hospital_distance(
    grid_gdf: gpd.GeoDataFrame,
    wards_path: Path,
    utm_crs: str = UTM_CRS,
    buffer_m: float = HOSPITAL_QUERY_BUFFER_M,
) -> HospitalResult:
    wards = gpd.read_file(wards_path)
    if wards.crs is None:
        wards = wards.set_crs(WGS84)
    ward_union_wgs84 = wards.union_all()

    queried_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    hospitals, url = fetch_hospitals(query_polygon(ward_union_wgs84, utm_crs, buffer_m))
    none_for_all = {gid: None for gid in grid_gdf["grid_id"]}
    if hospitals is None:
        print("[WARN] every Overpass endpoint failed; hospital_dist will be null for all cells.")
        return HospitalResult(none_for_all, queried_at=queried_at, buffer_m=buffer_m)

    if hospitals.empty:
        print("[WARN] no OSM hospitals returned; hospital_dist will be null for all cells.")
        return HospitalResult(none_for_all, 0, url, queried_at, buffer_m)

    hospitals_utm = hospitals.set_crs(WGS84, allow_override=True).to_crs(utm_crs)
    hospitals_utm = hospitals_utm.set_geometry(hospitals_utm.geometry.centroid)
    hosp_union = hospitals_utm.geometry.union_all()
    print(f"[ok] {len(hospitals_utm)} OSM hospitals found (query buffer {buffer_m:g} m, {url})")

    grid_utm = grid_gdf.to_crs(utm_crs)
    centroids = grid_utm.geometry.centroid
    dists = centroids.distance(hosp_union)
    return HospitalResult(
        dict(zip(grid_gdf["grid_id"], dists)),
        len(hospitals_utm),
        url,
        queried_at,
        buffer_m,
        hospital_points(hospitals_utm),
    )


def stage_provenance(
    hospital: HospitalResult, cells_with_population: int, n_cells: int, worldpop_year: str = WORLDPOP_YEAR
) -> dict:
    """What stage 03 used, in the shape recorded in pipeline_run_log.json (issue #219).

    A pure function of its inputs so a test can build the record with no Earth
    Engine and no network. slum_layer is recorded separately, where it is known.
    """
    return {
        "hospitals_found": hospital.hospitals_found,
        "overpass_url": hospital.overpass_url,
        "queried_at": hospital.queried_at,
        "osm_tags": dict(OSM_HOSPITAL_TAGS),
        "hospital_query_buffer_m": hospital.buffer_m,
        "worldpop_image": f"IND_{worldpop_year}",
        "cells_with_population": cells_with_population,
        "population_coverage": round(cells_with_population / n_cells, 4) if n_cells else 0.0,
    }


def main() -> int:
    if not GRID_PATH.exists():
        print(f"[FAIL] {GRID_PATH} not found — run 02_gee_layers.py first.")
        return 1

    grid_gdf = gpd.read_file(GRID_PATH)
    print(f"[ok] loaded {len(grid_gdf)} grid cells")

    init_ee(GEE_PROJECT)
    print(f"[ok] Earth Engine initialized (project={GEE_PROJECT})")
    grid_fc = load_grid_fc(GRID_PATH)

    print("[..] pulling WorldPop total population per cell")
    pop_by_id = pull_worldpop(grid_fc)

    print("[..] computing slum_pct from mapped slum-cluster polygons")
    slum_by_id = compute_slum_pct(grid_gdf)
    # Why the column may be null, kept with the run so a null slum_pct is
    # explained rather than guessed at (issue #201).
    _provenance.record(
        "03",
        slum_layer=SLUMS_PATH.name if SLUMS_PATH is not None else None,
        slum_pct_unavailable_reason=(
            None if SLUMS_PATH is not None
            else "no slum layer configured for this city; slum_pct is null, not 0"
        ),
    )

    print("[..] querying OSM hospitals + computing per-cell distance")
    hospital = compute_hospital_distance(grid_gdf, WARDS_PATH)
    hosp_by_id = hospital.distances

    area_km2_by_id = dict(zip(grid_gdf["grid_id"], grid_gdf.to_crs(UTM_CRS).geometry.area / 1_000_000))

    pop_density, matched = [], 0
    for gid in grid_gdf["grid_id"]:
        pop = pop_by_id.get(gid, {})
        total_pop, area_km2 = pop.get("total_pop"), area_km2_by_id.get(gid)
        pop_density.append(total_pop / area_km2 if total_pop is not None and area_km2 else None)
        if total_pop is not None:
            matched += 1

    grid_gdf["pop_density_km2"] = pop_density
    grid_gdf["slum_pct"] = grid_gdf["grid_id"].map(slum_by_id)
    grid_gdf["hospital_dist_m"] = grid_gdf["grid_id"].map(hosp_by_id)

    # Recorded before the coverage checks below, so a run that fails them still
    # says which hospitals and which WorldPop image it had (issue #219).
    _provenance.record("03", **stage_provenance(hospital, matched, len(grid_gdf)))

    # Population is a required indicator, so missing coverage is a failure, not a
    # warning, and it is caught before the output is written. A warning here let
    # #171 run on: stage 04 then dropped every cell and PCA crashed two stages
    # later, far from the cause.
    if matched < MIN_POP_COVERAGE * len(grid_gdf):
        print(f"[FAIL] only {matched}/{len(grid_gdf)} cells got WorldPop data "
              f"(need {MIN_POP_COVERAGE:.0%}); not writing {OUT_PATH.name}")
        return 1
    # Hospital distance is required too. A null for every cell means the OSM
    # query failed, not that Mumbai has no hospitals.
    hosp_matched = int(grid_gdf["hospital_dist_m"].notna().sum())
    if hosp_matched < MIN_POP_COVERAGE * len(grid_gdf):
        print(f"[FAIL] only {hosp_matched}/{len(grid_gdf)} cells got a hospital distance; "
              f"not writing {OUT_PATH.name}")
        return 1

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    grid_gdf.to_file(OUT_PATH, driver="GeoJSON")
    print(f"[ok] wrote {len(grid_gdf)} cells ({matched} with pop data) -> {OUT_PATH}")
    if hospital.points is not None:
        hospital.points.to_file(HOSPITALS_PATH, driver="GeoJSON")
        print(f"[ok] wrote {len(hospital.points)} hospital points -> {HOSPITALS_PATH}")

    # ------------------------------------------------------- sanity checks --
    ok = True
    slum_known = grid_gdf["slum_pct"].dropna()
    mean_slum = f"{slum_known.mean():.2f}" if len(slum_known) else "n/a (no layer)"
    print(f"\nmean slum_pct={mean_slum}, "
          f"hospital_dist non-null={grid_gdf['hospital_dist_m'].notna().sum()}/{len(grid_gdf)}")
    print("GO" if ok else "CHECK WARNINGS")
    return 0 if ok else 2


if __name__ == "__main__":
    sys.exit(main())
