#!/usr/bin/env python3
"""Validate the December 2025 official London ward crosswalk; produce a candidate only.

Usage: python scripts/wards/london-registry.py ons-london.json gla-london.json output.csv
The exact query URLs and hashes are in docs/wards/london.md. No live ward route is activated.
"""
import csv
import json
import re
import sys
from pathlib import Path


def rows(path, fields):
    doc = json.loads(Path(path).read_bytes())
    if doc.get('exceededTransferLimit') or 'error' in doc:
        raise ValueError('incomplete or failed source response')
    result = {}
    for feature in doc['features']:
        a = feature['attributes']
        code, name = (a[k] for k in fields[:2])
        if not re.fullmatch(r'E050\d{5}', code) or not name.strip() or code in result:
            raise ValueError(f'invalid or duplicate ward {code}')
        result[code] = (name, *(a[k] for k in fields[2:]))
    return result


def main():
    ons = rows(sys.argv[1], ('WD25CD', 'WD25NM', 'LAD25CD', 'LAD25NM'))
    gla = rows(sys.argv[2], ('ward_code', 'ward_name'))
    if len(ons) != 704 or {k: v[:1] for k, v in ons.items()} != gla:
        raise ValueError('official list mismatch; do not activate')
    if len({v[1] for v in ons.values()}) != 33 or not all(re.fullmatch(r'E090\d{5}', v[1]) for v in ons.values()):
        raise ValueError('unexpected London local-authority coverage')
    with open(sys.argv[3], 'w', encoding='utf-8', newline='') as f:
        out = csv.writer(f, lineterminator='\n')
        out.writerow(('id', 'name', 'borough_code', 'borough'))
        out.writerows((code, *row) for code, row in sorted(ons.items()))
    print(f'{len(ons)} ward codes and names matched, 33 local authorities')


if __name__ == '__main__':
    main()
