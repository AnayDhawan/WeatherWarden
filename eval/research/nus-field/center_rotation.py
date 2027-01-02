"""Exploratory common-support station rotation. No production calibration."""
import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np
import bench

ROOT = Path(__file__).resolve().parent
COMMON = ['median', 'nearest', 'idw1', 'idw2', 'idw3', 'lapse']


def rotation(ids, xy, z, y, train, cal, test, methods):
    """No target temperature enters candidate selection or calibration."""
    if not set(COMMON).issubset(methods):
        raise ValueError('missing comparison baselines')
    if np.any(train & cal) or np.any(train & test) or np.any(cal & test):
        raise ValueError('splits overlap')
    if not (np.flatnonzero(train)[-1] < np.flatnonzero(cal)[0]
            and np.flatnonzero(cal)[-1] < np.flatnonzero(test)[0]):
        raise ValueError('splits must be chronological')
    d = np.linalg.norm(xy[:, None, :] - xy[None, :, :], axis=2)
    rows = []
    day_errors, day_counts, hour_support = [], [], []
    for j, target in enumerate(ids):
        a = np.array([i for i in np.argsort(d[j], kind='stable') if i != j][:8])
        row = {'target': target, 'anchors': [ids[i] for i in a]}
        truth = y[test][:, [j]]
        row['possible'] = int(np.isfinite(truth).sum())
        if not bench.hull(xy[a], xy[[j]])[0]:
            rows.append({**row, 'status': 'outside_hull'})
            continue
        p = bench.loo(y, xy, z, a, train, methods)
        u = y[train][:, a]
        common = np.isfinite(u) & np.all(np.isfinite(list(p.values())), axis=0)
        if not common.any():
            rows.append({**row, 'status': 'no_training'})
            continue
        train_pairs = int(common.sum())
        scores = {m: float(np.abs(p[m][common] - u[common]).mean()) for m in methods}
        chosen = min(scores, key=scores.get)
        pc = bench.loo(y, xy, z, a, cal, [chosen])[chosen]
        ec = np.abs(pc - y[cal][:, a])
        vals = np.sort(ec[np.isfinite(ec)])
        ch = int(np.isfinite(ec).any(1).sum())
        q = float(vals[min(len(vals)-1, math.ceil(.8*(len(vals)+1))-1)]) if ch >= 200 else None
        p, _ = bench.predict(y[test][:, a], xy[a], z[a], xy[[j]], z[[j]], methods)
        common = np.isfinite(truth) & np.all(np.isfinite(list(p.values())), axis=0)
        n = int(common.sum())
        hour_support.append(common[:,0])
        if not n:
            rows.append({**row, 'status': 'no_test'})
            continue
        mae = {m: float(np.abs(v[common] - truth[common]).mean()) for m,v in p.items()}
        e = np.abs(p[chosen][common] - truth[common])
        rows.append({**row, 'status': 'ok', 'nearest_km': float(d[j,a[0]]),
                     'chosen': chosen, 'train_pairs': train_pairs,
                     'training_mae': scores, 'calibration_hours': ch, 'pairs': n, 'mae': mae,
                     'selected_mae': mae[chosen], 'radius80': q,
                     'covered': int((e <= q).sum()) if q is not None else None})
        diff = np.where(common, np.abs(p['median']-truth)-np.abs(p[chosen]-truth), np.nan)
        # Full contiguous UTC or Singapore-local 24-hour days only.
        diff = diff.reshape(-1, 24)
        day_errors.append(np.nansum(diff, axis=1))
        day_counts.append(np.isfinite(diff).sum(1))
    ok = [r for r in rows if r['status'] == 'ok']
    n = sum(r['pairs'] for r in ok)
    covered = [r for r in ok if r['covered'] is not None]
    cn = sum(r['pairs'] for r in covered)
    summary = {'stations': len(ids), 'eligible_stations': len(ok), 'pairs': n,
               'eligible_possible': sum(r['possible'] for r in ok),
               'all_possible': sum(r['possible'] for r in rows),
               'test_calendar_hours': int(test.sum()),
               'test_observed_hours': int(np.isfinite(y[test]).any(1).sum()),
               'test_supported_hours': int(np.any(hour_support, axis=0).sum()) if hour_support else 0,
               'pooled_mae': {m: sum(r['mae'][m]*r['pairs'] for r in ok)/n for m in methods} if n else {},
               'selected_mae': sum(r['selected_mae']*r['pairs'] for r in ok)/n if n else None,
               'coverage80': sum(r['covered'] for r in covered)/cn if cn else None,
               'stations_calibrated': len(covered),
               'stations_meeting80': sum(r['covered']/r['pairs'] >= .8 for r in covered),
               'selected_beats_median_sites': sum(r['selected_mae'] < r['mae']['median'] for r in ok),
               'selected_beats_nearest_sites': sum(r['selected_mae'] < r['mae']['nearest'] for r in ok),
               'site_results': rows}
    if n and len(day_errors[0]) >= 7:
        e = np.sum(day_errors, axis=0)
        count = np.sum(day_counts, axis=0)
        rng = np.random.default_rng(20270102)
        idx = (rng.integers(0, len(count)-6, (2000, math.ceil(len(count)/7)))[:,:,None]
               + np.arange(7)).reshape(2000,-1)[:,:len(count)]
        denom = count[idx].sum(1)
        valid = denom > 0
        summary['dayblock_ci95_median_minus_selected'] = np.quantile(
            e[idx].sum(1)[valid]/denom[valid], [.025,.975]).tolist() if valid.any() else None
    return summary


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--nus-root', required=True, type=Path)
    parser.add_argument('--dwd-root', required=True, type=Path)
    parser.add_argument('--out', required=True, type=Path)
    args = parser.parse_args()
    # Frozen repository manifests determine source identity, not caller-supplied manifests.
    import importlib.util
    spec = importlib.util.spec_from_file_location('dwd_center', ROOT.parent/'offset'/'dwd.py')
    dwd = importlib.util.module_from_spec(spec)
    import sys
    sys.modules[spec.name] = dwd
    spec.loader.exec_module(dwd)
    for base, expected, files in [(args.nus_root, ROOT, ['manifest.json']),
                                   (args.dwd_root, ROOT.parent/'offset', ['dwd_manifest.json','station_plan.json'])]:
        for name in files:
            if (base/name).read_bytes() != (expected/name).read_bytes():
                raise ValueError(f'manifest differs from repository: {name}')
    bench.ROOT = args.nus_root
    dwd.ROOT = args.dwd_root
    dwd.RAW = args.dwd_root/'raw'
    ss,t,xy,z,y = bench.load()
    result = {'status': 'exploratory_reanalysis', 'protocol_sha256': hashlib.sha256(
        (ROOT/'CENTER_ROTATION.md').read_bytes()).hexdigest(), 'datasets': {}}
    result['datasets']['nus_2025'] = rotation([s[0] for s in ss],xy,z,y,
        t.month<=4,(t.month>=5)&(t.month<=8),t.month>=9,COMMON+['ok015','ok050','ok150'])
    for spring in [False, True]:
        for c in dwd.load_dwd(2026, spring=spring):
            lat = np.deg2rad([s['lat'] for s in c.stations])
            lon = np.deg2rad([s['lon'] for s in c.stations])
            xy = np.c_[6371*(lon-lon.mean())*np.cos(lat.mean()), 6371*(lat-lat.mean())]
            z = np.array([s['elev'] for s in c.stations])/1000
            result['datasets'][f'{c.name}_2026_{"spring" if spring else "autumn"}'] = rotation(
                [s['id'] for s in c.stations],xy,z,c.y,c.split=='train',c.split=='cal',
                c.split=='test',COMMON+['ok500','ok1500','ok4000'])
    args.out.write_text(json.dumps(result,indent=2,allow_nan=False)+'\n')
    for name, r in result['datasets'].items():
        print(name, r['eligible_stations'], r['pairs'],r['pooled_mae'].get('median'),r['selected_mae'],r['coverage80'])


if __name__ == '__main__':
    main()
