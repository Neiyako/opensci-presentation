"""Derive the deck's statistics from the vendored GSVI real-data cache.

Input  : ../data/cities/*.json (Open-Meteo ERA5 daily 2024),
         ../data/gistemp/GLB.Ts+dSST.csv (NASA GISTEMP v4 annual means).
Output : ../data/stats.json — every number the deck prints.

The source cache is copied from GeoScience-Visual-Skills/data/real; this
script never touches the network. Run with the GSVI virtualenv:

    /Users/apple/Desktop/GeoScience-Visual-Skills/.venv/bin/python \
      examples/east-climate/figures/prepare_data.py
"""
from __future__ import annotations

import csv
import json
from datetime import date
from pathlib import Path

import pandas as pd

HERE = Path(__file__).resolve().parent
DATA = HERE.parent / "data"

CITIES = [
    ("shanghai", "上海", 31.2304, 121.4737),
    ("nanjing", "南京", 32.0603, 118.7969),
    ("hangzhou", "杭州", 30.2741, 120.1551),
    ("hefei", "合肥", 31.8206, 117.2272),
    ("fuzhou", "福州", 26.0745, 119.2965),
    ("nanchang", "南昌", 28.6820, 115.8579),
    ("jinan", "济南", 36.6512, 117.1201),
    ("qingdao", "青岛", 36.0671, 120.3826),
]


def city_stats(slug: str, name: str, lat: float, lon: float) -> dict:
    payload = json.loads((DATA / "cities" / f"{slug}.json").read_text(encoding="utf-8"))
    daily = payload["daily"]
    dates = [date.fromisoformat(value) for value in daily["time"]]
    tmean = daily["temperature_2m_mean"]
    tmax = daily["temperature_2m_max"]
    tmin = daily["temperature_2m_min"]

    months: dict[int, list[float]] = {month: [] for month in range(1, 13)}
    for day, value in zip(dates, tmean):
        months[day.month].append(value)
    monthly = {month: round(sum(values) / len(values), 2) for month, values in months.items()}

    hottest_i = max(range(len(tmean)), key=tmean.__getitem__)
    coldest_i = min(range(len(tmean)), key=tmean.__getitem__)
    tmax_i = max(range(len(tmax)), key=tmax.__getitem__)
    tmin_i = min(range(len(tmin)), key=tmin.__getitem__)

    series = pd.Series(tmean, index=pd.to_datetime(dates))
    rolled = series.rolling(31, center=True, min_periods=10).mean()

    return {
        "slug": slug,
        "name": name,
        "lat": lat,
        "lon": lon,
        "annual": round(sum(tmean) / len(tmean), 2),
        "monthly": [monthly[month] for month in range(1, 13)],
        "jan": monthly[1],
        "jul": monthly[7],
        "jan_to_jul": round(monthly[7] - monthly[1], 2),
        "annual_range": round(max(monthly.values()) - min(monthly.values()), 2),
        "peak_month": max(monthly, key=monthly.get),
        "hot30": sum(1 for value in tmax if value >= 30),
        "hot35": sum(1 for value in tmax if value >= 35),
        "frost": sum(1 for value in tmin if value <= 0),
        "tmax_max": round(tmax[tmax_i], 1),
        "tmax_max_date": dates[tmax_i].isoformat(),
        "tmin_min": round(tmin[tmin_i], 1),
        "tmin_min_date": dates[tmin_i].isoformat(),
        "warmest_day": round(tmean[hottest_i], 1),
        "warmest_date": dates[hottest_i].isoformat(),
        "coldest_day": round(tmean[coldest_i], 1),
        "coldest_date": dates[coldest_i].isoformat(),
        "rolling_max": round(float(rolled.max()), 1),
        "rolling_max_date": rolled.idxmax().date().isoformat(),
        "rolling_min": round(float(rolled.min()), 1),
        "rolling_min_date": rolled.idxmin().date().isoformat(),
        "diurnal": round(sum(hi - lo for hi, lo in zip(tmax, tmin)) / len(tmean), 2),
        "days": len(tmean),
    }


def gistemp_stats() -> dict:
    path = DATA / "gistemp" / "GLB.Ts+dSST.csv"
    with path.open(encoding="utf-8") as handle:
        next(handle)
        rows = list(csv.DictReader(handle))
    annual = {
        int(row["Year"]): float(row["J-D"])
        for row in rows
        if row["J-D"].strip() not in {"", "***", "****"}
    }
    years = sorted(annual)
    values = [annual[year] for year in years]

    def slope(start: int, end: int) -> float:
        xs = [year for year in years if start <= year <= end]
        ys = [annual[year] for year in xs]
        mean_x = sum(xs) / len(xs)
        mean_y = sum(ys) / len(ys)
        numerator = sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, ys))
        denominator = sum((x - mean_x) ** 2 for x in xs)
        return round(numerator / denominator * 10, 3)  # °C per decade

    ranked = sorted(annual.items(), key=lambda item: item[1], reverse=True)
    return {
        "annual": {str(year): value for year, value in annual.items()},
        "first_year": years[0],
        "last_year": years[-1],
        "top": [{"year": year, "anomaly": value} for year, value in ranked[:12]],
        "slope_1880_2025": slope(1880, 2025),
        "slope_1975_2025": slope(1975, 2025),
        "mean_2015_2025": round(sum(annual[y] for y in range(2015, 2026)) / 11, 2),
        "mean_1951_1980": 0.0,
        "base_period": "1951–1980",
    }


def main() -> None:
    cities = [city_stats(*city) for city in CITIES]
    stats = {
        "meta": {
            "title": "华东地区气温变化",
            "city_period": "2024-01-01..2024-12-31",
            "city_model": "ERA5 reanalysis via Open-Meteo, 9 km grid",
            "city_points": "8 city query points, not station observations",
            "global_series": "NASA GISTEMP v4 land-ocean annual mean, base 1951–1980",
            "boundaries": "Natural Earth 1:10m, schematic, not an official map",
            "prepared": date.today().isoformat(),
        },
        "cities": cities,
        "gistemp": gistemp_stats(),
    }
    target = DATA / "stats.json"
    target.write_text(json.dumps(stats, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {target}")


if __name__ == "__main__":
    main()
