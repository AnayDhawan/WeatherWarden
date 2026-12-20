"""Ward roll-up comparison (issue #224).

A hand-built three-ward fixture where each roll-up has a different answer that
can be checked by hand, so the weighting arithmetic is tested rather than assumed.
"""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

pd = pytest.importorskip("pandas", reason="pandas is not installed")
pytest.importorskip("geopandas", reason="geopandas is not installed")
pytest.importorskip("scipy", reason="scipy is not installed")

PIPELINE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PIPELINE_DIR))

import compare_rollups as cr  # noqa: E402


def cells():
    """Three wards. Hand-computed means:

    ward  cells (HVI, density, area)            unweighted  population  area
    X     (10, 100, 1) (30, 300, 1)                 20          25        20
    Y     (22, 10, 1)  (22, 10, 1)                  22          22        22
    Z     (31, 100, 3) (11, 100, 1)                 21          26        26

    Population weight is density times area: X 100 and 300, Z 300 and 100.
    """
    return pd.DataFrame(
        [
            ("X", 10.0, 100.0, 1.0),
            ("X", 30.0, 300.0, 1.0),
            ("Y", 22.0, 10.0, 1.0),
            ("Y", 22.0, 10.0, 1.0),
            ("Z", 31.0, 100.0, 3.0),
            ("Z", 11.0, 100.0, 1.0),
        ],
        columns=["ward_id", "HVI", "pop_density_km2", "area_km2"],
    )


def test_each_roll_up_gives_the_hand_computed_ward_mean():
    scores = cr.rollup_scores(cells())
    assert scores["unweighted"].to_dict() == pytest.approx({"X": 20.0, "Y": 22.0, "Z": 21.0})
    assert scores["population"].to_dict() == pytest.approx({"X": 25.0, "Y": 22.0, "Z": 26.0})
    assert scores["area"].to_dict() == pytest.approx({"X": 20.0, "Y": 22.0, "Z": 26.0})


def test_ranks_put_the_most_vulnerable_ward_first():
    scores = cr.rollup_scores(cells())
    assert cr.rank_scores(scores["unweighted"]).to_dict() == {"X": 3, "Y": 1, "Z": 2}
    assert cr.rank_scores(scores["population"]).to_dict() == {"X": 2, "Y": 3, "Z": 1}
    assert cr.rank_scores(scores["area"]).to_dict() == {"X": 3, "Y": 2, "Z": 1}


def test_the_comparison_reports_tau_moved_wards_and_largest_shift():
    result = cr.build_result(cells())
    pop = result["comparisons_with_published"]["population"]
    # Ranks (X, Y, Z): published 3, 1, 2 against population 2, 3, 1.
    assert pop["wards_with_different_rank"] == 3
    assert pop["largest_rank_shift"] == 2
    assert pop["largest_shift_ward"] == "Y"
    assert pop["kendall_tau"] == pytest.approx(-1 / 3, abs=1e-3)

    area = result["comparisons_with_published"]["area"]
    # Against area 3, 2, 1: Y and Z swap, X stays.
    assert area["wards_with_different_rank"] == 2
    assert area["largest_rank_shift"] == 1
    assert area["kendall_tau"] == pytest.approx(1 / 3, abs=1e-3)


def test_the_result_names_the_published_roll_up_and_lists_every_ward():
    result = cr.build_result(cells())
    assert result["published_rollup"] == "unweighted"
    assert [w["ward_id"] for w in result["per_ward"]] == ["Y", "Z", "X"]  # published rank order
    y = result["per_ward"][0]
    assert (y["n_cells"], y["hvi_unweighted"], y["rank_unweighted"]) == (2, 22.0, 1)
    assert result["fewest_cells"]["n_cells"] == 2


def test_the_unweighted_roll_up_is_checked_against_the_published_ranks():
    good = pd.Series({"X": 3, "Y": 1, "Z": 2})
    assert cr.build_result(cells(), good)["unweighted_matches_published_ranks"] is True
    stale = pd.Series({"X": 1, "Y": 2, "Z": 3})
    assert cr.build_result(cells(), stale)["unweighted_matches_published_ranks"] is False


def test_a_ward_with_no_population_falls_back_to_the_plain_mean_and_is_reported():
    data = cells()
    data.loc[data.ward_id == "Y", "pop_density_km2"] = 0.0
    result = cr.build_result(data)
    assert result["population_weight_fallback_wards"] == ["Y"]
    y = next(w for w in result["per_ward"] if w["ward_id"] == "Y")
    assert y["hvi_population"] == 22.0


def test_the_published_ranking_is_not_changed_by_the_comparison():
    """The unweighted ranks in the result are the ranks 05_hvi.py publishes."""
    result = cr.build_result(cells())
    ranks = {w["ward_id"]: w["rank_unweighted"] for w in result["per_ward"]}
    assert ranks == {"X": 3, "Y": 1, "Z": 2}
