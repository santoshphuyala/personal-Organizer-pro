#!/usr/bin/env python3
"""Regenerate the compact Bikram Sambat calendar embedded in index.html.

Source of truth: data/bs_calendar_2000_2199.csv (BS 2000-2199).
Each BS year is encoded as 12 characters, one per month, where the character
is `days_in_month - 29` (month lengths are 29..32). BS 2000-01-01 maps to
AD 1943-04-14; every later year starts after the sum of the previous year's
months, which the generator verifies against the CSV's first_baishakh_ad.

Usage:
    python3 tools/gen_bs_calendar.py            # print the JS constant
    python3 tools/gen_bs_calendar.py --check   # verify index.html is current
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
CSV_PATH = ROOT / "data" / "bs_calendar_2000_2199.csv"
HTML_PATH = ROOT / "index.html"
ANCHOR = dt.date(1943, 4, 14)
FIRST_YEAR = 2000


def read_calendar():
    by_year: dict[int, list[int]] = {}
    year_days: dict[int, int] = {}
    starts: dict[int, str] = {}
    tiers: dict[int, set[str]] = {}
    with CSV_PATH.open(newline="", encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            year = int(row["bs_year"])
            by_year.setdefault(year, []).append(int(row["days"]))
            year_days[year] = int(row["year_days"])
            starts[year] = row["first_baishakh_ad"]
            tiers.setdefault(year, set()).add(row["tier"])
    return by_year, year_days, starts, tiers


def validate(by_year, year_days, starts):
    years = sorted(by_year)
    if years != list(range(FIRST_YEAR, FIRST_YEAR + len(years))):
        raise ValueError("BS years are not contiguous")
    cursor = ANCHOR
    for year in years:
        months = by_year[year]
        if len(months) != 12 or any(not 29 <= d <= 32 for d in months):
            raise ValueError(f"bad month lengths for BS {year}")
        if sum(months) != year_days[year]:
            raise ValueError(f"year_days mismatch for BS {year}")
        if starts[year] != cursor.isoformat():
            raise ValueError(
                f"first_baishakh_ad mismatch for BS {year}: "
                f"{starts[year]} != {cursor.isoformat()}"
            )
        cursor += dt.timedelta(days=sum(months))
    return years


def build() -> str:
    by_year, year_days, starts, tiers = read_calendar()
    years = validate(by_year, year_days, starts)
    encoded = "".join("".join(str(d - 29) for d in by_year[y]) for y in years)

    def tier_end(tier: str) -> int:
        return max(y for y in years if tier in tiers[y])

    return (
        "const BS_CALENDAR = {\n"
        f"        firstYear: {FIRST_YEAR},\n"
        f"        lastYear: {years[-1]},\n"
        f"        anchorAD: '{ANCHOR.isoformat()}',\n"
        "        // 12 chars per BS year (2000..2199); char = days in month - 29\n"
        f"        monthCodes: '{encoded}',\n"
        "        // Source-calendar confidence, shown in Settings\n"
        f"        tiers: {{ attestedThrough: {tier_end('attested')}, "
        f"corroboratedThrough: {tier_end('corroborated_projection')}, "
        f"projectionThrough: {tier_end('projection')} }}\n"
        "    };"
    )


def check() -> int:
    snippet = build()
    html = HTML_PATH.read_text(encoding="utf-8")
    match = re.search(r"const BS_CALENDAR = \{.*?\n    \};", html, re.S)
    if not match:
        print("BS_CALENDAR block not found in index.html", file=sys.stderr)
        return 1
    if match.group(0).strip() != snippet.strip():
        print("index.html BS calendar data is out of date; regenerate it.", file=sys.stderr)
        return 1
    print("index.html BS calendar data matches the CSV.")
    return 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    if args.check:
        raise SystemExit(check())
    print(build())
