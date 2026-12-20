"""Compare how a ward's score is rolled up from its cells (issue #224).

Why this exists:
    05_hvi.py scores a ward as the plain mean of its cells' HVI, one vote per
    cell. The choice is documented, and methodology.md says small wards are
    noisier. What was missing is how much the ranking depends on it. The
    bootstrap resamples cells but keeps the unweighted mean, and the weighting
    comparison varies indicator weights only. Nothing varied the roll-up, and
    ward C ranks first on 2 cells while T and R/C rest on 55 and 61.

What it does:
    Scores every ward under three roll-ups of the same cell HVI values:
      - unweighted: the mean over the ward's cells (what 05_hvi.py publishes)
      - population: cells weighted by pop_density_km2 times the cell's area
      - area: cells weighted by the cell's area (differs from unweighted only
        where boundary cells are clipped)
    then reports each alternative's ranks, Kendall tau against the published
    ranking, how many wards change rank and the largest shift.

What it does not do:
    It does not change the published ranking, and it does not say which roll-up
    is right. Population weighting counts density twice, since density is one
    of the five scored indicators, so the output states which roll-up the
    published rank uses and why, and leaves the choice a methods question.

Inputs:
    ../data/cells_hvi.geojson     per-cell HVI (from 05_hvi.py)
    ../data/wards_hvi.geojson     the published ward ranks, for the check below

Outputs:
    ../data/rollup_comparison.json
    ../web/public/rollup_comparison.json

Run:
    python compare_rollups.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
from scipy.stats import kendalltau

PIPELINE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(PIPELINE_DIR))

import _provenance  # noqa: E402
from _city import load_city  # noqa: E402
from _publish import publish  # noqa: E402

ROOT = PIPELINE_DIR.parent
DATA_DIR = ROOT / "data"
CELLS_PATH = DATA_DIR / "cells_hvi.geojson"
WARDS_PATH = DATA_DIR / "wards_hvi.geojson"
OUT_PATH = DATA_DIR / "rollup_comparison.json"
OUT_PUBLIC_PATH = ROOT / "web" / "public" / "rollup_comparison.json"

ROLLUPS = ("unweighted", "population", "area")
PUBLISHED = "unweighted"


def weighted_mean(values: pd.Series, weights: pd.Series) -> float:
    """Weighted mean, or the plain mean when every weight is zero.

    A ward whose cells carry no weight (no population, say) would otherwise
    divide by zero. Falling back keeps the ward ranked and is reported by the
    caller, rather than dropping it from the comparison.
    """
    total = float(weights.sum())
    if total <= 0:
        return float(values.mean())
    return float((values * weights).sum() / total)


def rollup_scores(cells: pd.DataFrame, score_col: str = "HVI") -> dict[str, pd.Series]:
    """Ward score under each roll-up. Expects ward_id, score_col, pop_density_km2, area_km2."""
    grouped = cells.groupby("ward_id")
    out: dict[str, pd.Series] = {"unweighted": grouped[score_col].mean()}

    cells = cells.assign(pop=cells["pop_density_km2"] * cells["area_km2"])
    out["population"] = pd.Series(
        {w: weighted_mean(g[score_col], g["pop"]) for w, g in cells.groupby("ward_id")}
    )
    out["area"] = pd.Series(
        {w: weighted_mean(g[score_col], g["area_km2"]) for w, g in cells.groupby("ward_id")}
    )
    return out


def zero_weight_wards(cells: pd.DataFrame) -> list[str]:
    """Wards whose population weight is zero, which fall back to the plain mean."""
    pop = cells["pop_density_km2"] * cells["area_km2"]
    totals = pop.groupby(cells["ward_id"]).sum()
    return sorted(str(w) for w, t in totals.items() if t <= 0)


def rank_scores(scores: pd.Series) -> pd.Series:
    """1 is the most vulnerable. Ties share the lower rank, as 05_hvi.py does."""
    return scores.rank(ascending=False, method="min").astype(int)


def compare_ranks(reference: pd.Series, other: pd.Series) -> dict:
    """How a ranking differs from the reference ranking."""
    wards = list(reference.index)
    ref = reference.reindex(wards)
    oth = other.reindex(wards)
    shift = (oth - ref)
    largest = shift.abs().idxmax()
    tau = kendalltau(ref.to_numpy(), oth.to_numpy())[0] if len(wards) > 1 else float("nan")
    return {
        "kendall_tau": None if np.isnan(tau) else round(float(tau), 4),
        "wards_with_different_rank": int((shift != 0).sum()),
        "wards": len(wards),
        "largest_rank_shift": int(abs(shift[largest])),
        "largest_shift_ward": str(largest),
    }


def build_result(cells: pd.DataFrame, published_ranks: pd.Series | None = None) -> dict:
    scores = rollup_scores(cells)
    ranks = {name: rank_scores(s) for name, s in scores.items()}
    n_cells = cells.groupby("ward_id").size()

    comparisons = {
        name: compare_ranks(ranks[PUBLISHED], ranks[name]) for name in ROLLUPS if name != PUBLISHED
    }

    per_ward = []
    for ward in ranks[PUBLISHED].sort_values().index:
        row = {"ward_id": str(ward), "n_cells": int(n_cells[ward])}
        for name in ROLLUPS:
            row[f"hvi_{name}"] = round(float(scores[name][ward]), 2)
            row[f"rank_{name}"] = int(ranks[name][ward])
        per_ward.append(row)

    result = {
        "published_rollup": PUBLISHED,
        "why": (
            "A ward's score is the mean of its cells' HVI, one vote per 1 km cell. Each cell is an "
            "equal-area unit, the score describes a typical cell rather than a typical resident, and "
            "population already enters the score through pop_density_km2, so weighting cells by "
            "population as well would count it twice."
        ),
        "method": (
            "The same cell HVI values are rolled up three ways: unweighted mean, mean weighted by "
            "pop_density_km2 times cell area, and mean weighted by cell area. Ranks use 1 for the most "
            "vulnerable and ties share the lower rank."
        ),
        "does_not_say": (
            "Which roll-up is right. That is a methods question. This file shows how much the order "
            "depends on the choice, and the published ranking is unchanged by it."
        ),
        "caveat": (
            "Population weighting counts density twice, because density is already one of the five "
            "scored indicators, so its ranking is an upper bound on how far the roll-up can move the order."
        ),
        "fewest_cells": {
            "ward_id": str(n_cells.idxmin()),
            "n_cells": int(n_cells.min()),
            "rank_published": int(ranks[PUBLISHED][n_cells.idxmin()]),
        },
        "most_cells": {"ward_id": str(n_cells.idxmax()), "n_cells": int(n_cells.max())},
        "population_weight_fallback_wards": zero_weight_wards(cells),
        "comparisons_with_published": comparisons,
        "per_ward": per_ward,
    }
    if published_ranks is not None:
        same = bool((published_ranks.reindex(ranks[PUBLISHED].index) == ranks[PUBLISHED]).all())
        result["unweighted_matches_published_ranks"] = same
    return result


def main() -> int:
    if not CELLS_PATH.exists():
        print(f"[FAIL] {CELLS_PATH} not found, run 05_hvi.py first.")
        return 1

    cells = gpd.read_file(CELLS_PATH)
    needed = {"ward_id", "HVI", "pop_density_km2"}
    missing = needed - set(cells.columns)
    if missing:
        print(f"[FAIL] {CELLS_PATH.name} lacks {sorted(missing)}.")
        return 1
    cells["area_km2"] = cells.to_crs(load_city().projected_crs).geometry.area / 1_000_000
    cells = pd.DataFrame(cells.drop(columns="geometry"))

    published_ranks = None
    if WARDS_PATH.exists():
        wards = gpd.read_file(WARDS_PATH)
        published_ranks = wards.set_index("ward_id")["rank"].astype(int)

    result = build_result(cells, published_ranks)
    OUT_PATH.write_text(json.dumps(result, indent=2), encoding="utf-8")
    print(f"[ok] wrote {OUT_PATH}")
    publish(OUT_PATH, OUT_PUBLIC_PATH)

    for name, c in result["comparisons_with_published"].items():
        print(f"[ok] {name}: tau {c['kendall_tau']}, {c['wards_with_different_rank']}/{c['wards']} "
              f"wards change rank, largest shift {c['largest_rank_shift']} ({c['largest_shift_ward']})")
    _provenance.record(
        "05d",
        cells_file=CELLS_PATH.name,
        rollups=list(ROLLUPS),
        published_rollup=PUBLISHED,
        unweighted_matches_published_ranks=result.get("unweighted_matches_published_ranks"),
        **{f"{n}_tau": c["kendall_tau"] for n, c in result["comparisons_with_published"].items()},
    )

    if result.get("unweighted_matches_published_ranks") is False:
        print("[WARN] the unweighted roll-up does not reproduce the published ranks; "
              "wards_hvi.geojson and cells_hvi.geojson disagree.")
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
