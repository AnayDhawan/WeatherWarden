"""Stage 03's local geometry work (issue #207, and #201 for slum_pct).

The Earth Engine and OSM calls are not exercised: those need credentials and a
network. What is tested is everything stage 03 does with files and geometry on
this machine, which is where the slum_pct fallback lives.
"""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

import pytest

gpd = pytest.importorskip("geopandas", reason="geopandas is not installed")
pd = pytest.importorskip("pandas", reason="pandas is not installed")
pytest.importorskip("shapely", reason="shapely is not installed in CI")
from shapely.geometry import box  # noqa: E402

PIPELINE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PIPELINE_DIR))


@pytest.fixture(scope="module")
def vectors():
    spec = importlib.util.spec_from_file_location("stage03_vectors", PIPELINE_DIR / "03_vectors.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


UTM = "EPSG:32643"


def grid():
    """Two 1 km cells side by side in Mumbai, in WGS84."""
    cells = gpd.GeoDataFrame(
        {"grid_id": ["cell_0000", "cell_0001"]},
        geometry=[box(500000, 2100000, 501000, 2101000), box(501000, 2100000, 502000, 2101000)],
        crs=UTM,
    )
    return cells.to_crs("EPSG:4326")


def test_a_declared_slum_file_that_is_missing_raises_instead_of_publishing_null(vectors, tmp_path):
    with pytest.raises(FileNotFoundError, match="declares a slum layer"):
        vectors.compute_slum_pct(grid(), slums_path=tmp_path / "absent.geojson", utm_crs=UTM)


def test_a_city_with_no_configured_layer_gives_none_for_every_cell_not_zero(vectors):
    out = vectors.compute_slum_pct(grid(), slums_path=None, utm_crs=UTM)
    assert set(out.values()) == {None}


def test_mapped_clusters_give_the_covered_share(vectors, tmp_path):
    # Covers the left half of cell_0000 and nothing of cell_0001.
    slums = gpd.GeoDataFrame(
        geometry=[box(500000, 2100000, 500500, 2101000)], crs=UTM
    ).to_crs("EPSG:4326")
    path = tmp_path / "slums.geojson"
    slums.to_file(path, driver="GeoJSON")

    out = vectors.compute_slum_pct(grid(), slums_path=path, utm_crs=UTM)
    assert out["cell_0000"] == pytest.approx(50.0, abs=0.1)
    assert out["cell_0001"] == pytest.approx(0.0, abs=0.1)


def test_hospital_distance_uses_the_nearest_hospital(vectors, monkeypatch, tmp_path):
    wards = gpd.GeoDataFrame(
        {"name": ["A"]}, geometry=[box(500000, 2100000, 502000, 2101000)], crs=UTM
    ).to_crs("EPSG:4326")
    wards_path = tmp_path / "wards.geojson"
    wards.to_file(wards_path, driver="GeoJSON")

    hospital = gpd.GeoDataFrame(geometry=[box(499900, 2100450, 500100, 2100550)], crs=UTM).to_crs("EPSG:4326")
    monkeypatch.setattr(vectors, "fetch_hospitals", lambda polygon: (hospital, "https://overpass.test/api"))

    out = vectors.compute_hospital_distance(grid(), wards_path, utm_crs=UTM).distances
    # cell_0000's centroid is 500 m east of the hospital's centre, cell_0001's 1500 m.
    assert out["cell_0000"] == pytest.approx(500.0, abs=5)
    assert out["cell_0001"] == pytest.approx(1500.0, abs=5)


def test_a_failed_osm_query_gives_none_for_every_cell(vectors, monkeypatch, tmp_path):
    wards = gpd.GeoDataFrame(
        {"name": ["A"]}, geometry=[box(500000, 2100000, 502000, 2101000)], crs=UTM
    ).to_crs("EPSG:4326")
    wards_path = tmp_path / "wards.geojson"
    wards.to_file(wards_path, driver="GeoJSON")
    monkeypatch.setattr(vectors, "fetch_hospitals", lambda polygon: (None, None))

    result = vectors.compute_hospital_distance(grid(), wards_path, utm_crs=UTM)
    assert set(result.distances.values()) == {None}
    assert result.hospitals_found == 0 and result.overpass_url is None


def wards_file(tmp_path):
    wards = gpd.GeoDataFrame(
        {"name": ["A"]}, geometry=[box(500000, 2100000, 502000, 2101000)], crs=UTM
    ).to_crs("EPSG:4326")
    path = tmp_path / "wards.geojson"
    wards.to_file(path, driver="GeoJSON")
    return path


def test_the_query_polygon_is_the_ward_union_grown_by_the_buffer(vectors):
    union = gpd.GeoSeries([box(500000, 2100000, 502000, 2101000)], crs=UTM).to_crs("EPSG:4326").iloc[0]
    grown = vectors.query_polygon(union, utm_crs=UTM, buffer_m=5000)
    grown_utm = gpd.GeoSeries([grown], crs="EPSG:4326").to_crs(UTM).iloc[0]
    minx, miny, maxx, maxy = grown_utm.bounds
    assert (minx, miny, maxx, maxy) == pytest.approx((495000, 2095000, 507000, 2106000), abs=5)
    # A buffer of 0 reproduces the earlier unbuffered query.
    assert vectors.query_polygon(union, utm_crs=UTM, buffer_m=0) is union


def test_a_hospital_across_the_boundary_is_used_by_the_cell_next_to_it(vectors, monkeypatch, tmp_path):
    """The reason for the buffer (issue #220): the nearest care can be outside the city."""
    seen = {}
    outside = gpd.GeoDataFrame(geometry=[box(499400, 2100450, 499600, 2100550)], crs=UTM).to_crs("EPSG:4326")

    def fake_fetch(polygon):
        seen["polygon"] = polygon
        return outside, "https://overpass.test/api"

    monkeypatch.setattr(vectors, "fetch_hospitals", fake_fetch)
    result = vectors.compute_hospital_distance(grid(), wards_file(tmp_path), utm_crs=UTM, buffer_m=5000)

    # The hospital is 500 m west of the city's edge, 1000 m from cell_0000's centroid.
    assert result.distances["cell_0000"] == pytest.approx(1000.0, abs=5)
    # The polygon that was queried reaches past the boundary, so the hospital could be returned.
    assert seen["polygon"].contains(outside.geometry.iloc[0])
    assert result.buffer_m == 5000


def test_the_provenance_record_is_built_from_stubbed_inputs(vectors, monkeypatch, tmp_path):
    hospital = gpd.GeoDataFrame(
        {"name": ["Sion Hospital", None]},
        geometry=[box(499900, 2100450, 500100, 2100550), box(501900, 2100450, 502100, 2100550)],
        crs=UTM,
    ).to_crs("EPSG:4326")
    hospital.index = pd.MultiIndex.from_tuples([("way", 111), ("node", 222)], names=["element", "id"])
    monkeypatch.setattr(vectors, "fetch_hospitals", lambda polygon: (hospital, "https://overpass.test/api"))

    result = vectors.compute_hospital_distance(grid(), wards_file(tmp_path), utm_crs=UTM, buffer_m=5000)
    record = vectors.stage_provenance(result, cells_with_population=540, n_cells=547)

    assert record["hospitals_found"] == 2
    assert record["overpass_url"] == "https://overpass.test/api"
    assert record["osm_tags"] == {"amenity": "hospital"}
    assert record["hospital_query_buffer_m"] == 5000
    assert record["worldpop_image"] == "IND_2020"
    assert record["cells_with_population"] == 540
    assert record["population_coverage"] == pytest.approx(540 / 547, abs=1e-4)
    # An ISO-8601 UTC timestamp.
    assert record["queried_at"].endswith("Z") and "T" in record["queried_at"]


def test_the_hospital_points_keep_only_type_id_and_name(vectors, monkeypatch, tmp_path):
    hospital = gpd.GeoDataFrame(
        {"name": ["Sion Hospital", None], "beds": [{"a": 1}, ["x"]]},
        geometry=[box(499900, 2100450, 500100, 2100550), box(501900, 2100450, 502100, 2100550)],
        crs=UTM,
    ).to_crs("EPSG:4326")
    hospital.index = pd.MultiIndex.from_tuples([("way", 111), ("node", 222)], names=["element", "id"])
    monkeypatch.setattr(vectors, "fetch_hospitals", lambda polygon: (hospital, "https://overpass.test/api"))

    points = vectors.compute_hospital_distance(grid(), wards_file(tmp_path), utm_crs=UTM).points
    assert list(points.columns) == ["osm_type", "osm_id", "name", "geometry"]
    assert list(points["osm_id"]) == [111, 222]
    assert list(points["name"]) == ["Sion Hospital", ""]
    assert set(points.geometry.geom_type) == {"Point"}
    # Serialises, which the wide osmnx table does not always do.
    points.to_file(tmp_path / "hospitals.geojson", driver="GeoJSON")
