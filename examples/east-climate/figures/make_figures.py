"""Render the six data plates used by the East China temperature deck.

All plates are drawn from the vendored real-data cache in ``../data`` with
Matplotlib + Cartopy and the GSVI palettes (``gsvi-temperature`` and
``gsvi-glacier``). The deck never loads a remote image.

Run with the GSVI virtualenv:

    /Users/apple/Desktop/GeoScience-Visual-Skills/.venv/bin/python \
      examples/east-climate/figures/make_figures.py

Outputs (transparent PNG, 300 dpi):
    assets/map-annual.png
    assets/calendar-monthly.png
    assets/dumbbell-extremes.png
    assets/series-shanghai.png
    assets/gistemp-stripes.png
    assets/scatter-diurnal.png
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")

import cartopy.crs as ccrs
import matplotlib.dates as mdates
import matplotlib.patheffects as pe
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.colors import LinearSegmentedColormap, Normalize
from matplotlib.cm import ScalarMappable

HERE = Path(__file__).resolve().parent
WORK = HERE.parent
DATA = WORK / "data"
ASSETS = WORK / "assets"
ASSETS.mkdir(parents=True, exist_ok=True)

GSVI_TOOLS = Path(
    os.environ.get("GSVI_TOOLS", "/Users/apple/Desktop/GeoScience-Visual-Skills/tools")
)
if GSVI_TOOLS.exists():
    sys.path.insert(0, str(GSVI_TOOLS))

try:  # GSVI cartography helpers; the palette is the deck's own atlas scheme.
    from gsvi.cartography import north_arrow, scale_bar  # type: ignore
    from gsvi.presets import load_preset  # type: ignore

    PRESET = load_preset("atlas")
except Exception:  # pragma: no cover
    north_arrow = scale_bar = None
    PRESET = None

TEMP = LinearSegmentedColormap.from_list(
    "ec_atlas_temperature",
    ["#173a4d", "#2e5a73", "#7d9aa6", "#cfc6b2", "#f2ead9",
     "#e3b98f", "#c97a4f", "#b23a2e", "#7f241c"],
)

PAPER = "#f2ead9"
PAPER_2 = "#e8dfcc"
INK = "#1c1a17"
MUTED = "#6f6658"
RULE = "#b9ae9b"
HEAT = "#b23a2e"
HEAT_DEEP = "#7f241c"
GLACIER = "#2e5a73"
GLACIER_DEEP = "#173a4d"
OCHRE = "#a97142"
JADE = "#5f7d6a"
IVORY = "#f2ead9"
HEAT_ON_DARK = "#d4675a"
OCHRE_ON_DARK = "#e0b36a"

plt.rcParams.update(
    {
        "font.family": ["Comic Sans MS", "Songti SC", "PingFang SC", "DejaVu Sans"],
        "font.size": 9,
        "axes.unicode_minus": False,
        "axes.edgecolor": RULE,
        "axes.labelcolor": MUTED,
        "xtick.color": MUTED,
        "ytick.color": MUTED,
        "text.color": INK,
        "savefig.transparent": True,
        "figure.facecolor": "none",
        "axes.facecolor": "none",
        "pdf.fonttype": 42,
    }
)

STATS = json.loads((DATA / "stats.json").read_text(encoding="utf-8"))
CITIES = {city["slug"]: city for city in STATS["cities"]}
CITY_ORDER = ["shanghai", "nanjing", "hangzhou", "hefei",
              "fuzhou", "nanchang", "jinan", "qingdao"]

# North-to-south order used by the calendar plate.
NORTH_TO_SOUTH = ["jinan", "qingdao", "nanjing", "hefei",
                  "shanghai", "hangzhou", "nanchang", "fuzhou"]

MONTHS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]


def save(fig: plt.Figure, name: str) -> None:
    path = ASSETS / name
    fig.savefig(path, dpi=300, transparent=True, bbox_inches=None,
                facecolor="none", edgecolor="none")
    plt.close(fig)
    print(f"wrote {path.relative_to(WORK)}")


def text_outline(size: float = 2.4, color: str = PAPER) -> list:
    return [pe.withStroke(linewidth=size, foreground=color)]


# --------------------------------------------------------------------------- #
# 1. Annual mean map
# --------------------------------------------------------------------------- #
def map_annual() -> None:
    import geopandas as gpd

    provinces = gpd.read_file(DATA / "boundaries" / "east_china_provinces.geojson")
    context = gpd.read_file(DATA / "boundaries" / "china_provinces.geojson")
    rivers = gpd.read_file(DATA / "boundaries" / "rivers.geojson")
    lakes = gpd.read_file(DATA / "boundaries" / "lakes.geojson")

    proj = ccrs.AlbersEqualArea(
        central_longitude=118.5, central_latitude=32,
        standard_parallels=(25.0, 40.0),
    )
    fig = plt.figure(figsize=(6.4, 6.7))
    ax = fig.add_axes([0.015, 0.135, 0.97, 0.815], projection=proj)
    ax.set_extent((113.5, 122.5, 23.2, 38.8), crs=ccrs.PlateCarree())
    ax.set_facecolor("none")

    ax.add_geometries(context.geometry, ccrs.PlateCarree(),
                      facecolor="#efe7d6", edgecolor="#d3c9b6",
                      linewidth=0.25, zorder=1)
    ax.add_geometries(provinces.geometry, ccrs.PlateCarree(),
                      facecolor="#e8dfcc", edgecolor="#8a8172",
                      linewidth=0.5, zorder=2)
    ax.add_geometries(lakes.geometry, ccrs.PlateCarree(),
                      facecolor="#cfdde2", edgecolor="#6e93a3",
                      linewidth=0.3, zorder=3)
    ax.add_geometries(rivers.geometry, ccrs.PlateCarree(),
                      facecolor="none", edgecolor="#6e93a3",
                      linewidth=0.35, zorder=3)

    gl = ax.gridlines(crs=ccrs.PlateCarree(), draw_labels=True,
                      xlocs=np.arange(114, 123, 2),
                      ylocs=np.arange(24, 39, 2),
                      color="#c6bca8", linewidth=0.3, alpha=0.9, zorder=4)
    gl.top_labels = False
    gl.right_labels = False
    gl.rotate_labels = False
    gl.xlabel_style = {"size": 6.2, "color": MUTED}
    gl.ylabel_style = {"size": 6.2, "color": MUTED}

    province_labels = {
        "CN-SD": (118.45, 36.15, "山东"),
        "CN-JS": (119.55, 33.25, "江苏"),
        "CN-AH": (116.35, 31.45, "安徽"),
        "CN-ZJ": (120.15, 29.15, "浙江"),
        "CN-JX": (115.10, 27.35, "江西"),
        "CN-FJ": (117.55, 25.85, "福建"),
    }
    for iso, (lon, lat, label) in province_labels.items():
        ax.text(lon, lat, label, transform=ccrs.PlateCarree(),
                ha="center", va="center", fontsize=6.8, color="#5c574d",
                zorder=5)

    norm = Normalize(14.0, 23.0)
    values = np.array([CITIES[slug]["annual"] for slug in CITY_ORDER])
    lons = np.array([CITIES[slug]["lon"] for slug in CITY_ORDER])
    lats = np.array([CITIES[slug]["lat"] for slug in CITY_ORDER])
    sizes = 55 + (values - 14.0) * 22
    ax.scatter(lons, lats, s=sizes, c=values, cmap=TEMP, norm=norm,
               transform=ccrs.PlateCarree(), edgecolor=PAPER,
               linewidth=1.1, zorder=10)

    offsets = {
        "shanghai": (-16, 14),
        "hangzhou": (-16, -18),
        "nanjing": (10, 6),
        "hefei": (-14, 8),
        "fuzhou": (18, 10),
        "nanchang": (-14, 6),
        "jinan": (-14, 6),
        "qingdao": (20, -18),
    }
    focal = {"fuzhou", "qingdao", "shanghai"}
    for slug in CITY_ORDER:
        if slug not in focal:
            continue
        city = CITIES[slug]
        dx, dy = offsets[slug]
        label = f"{city['name']} {city['annual']:.1f}"
        ax.annotate(label, xy=(city["lon"], city["lat"]),
                    xycoords=ccrs.PlateCarree()._as_mpl_transform(ax),
                    xytext=(dx, dy), textcoords="offset points",
                    fontsize=11.5, color=INK, zorder=11,
                    path_effects=text_outline(3.4))

    if scale_bar and PRESET:
        scale_bar(ax, length_km=200, location=(0.055, 0.055),
                  color=(INK, PAPER), preset=PRESET)
    if north_arrow and PRESET:
        north_arrow(ax, location=(0.93, 0.91), preset=PRESET, color=INK)

    cax = fig.add_axes([0.20, 0.065, 0.60, 0.012])
    cb = fig.colorbar(ScalarMappable(norm=norm, cmap=TEMP), cax=cax,
                      orientation="horizontal")
    cb.set_ticks([15, 17, 19, 21, 23])
    cb.ax.tick_params(labelsize=6.5, length=2.0, pad=1.5, colors=MUTED)
    cb.outline.set_visible(False)
    cax.set_title("2024 年均气温 (°C)", fontsize=7.0, color=MUTED, pad=4)

    path = ASSETS / "map-annual.png"
    fig.savefig(path, dpi=300, transparent=True, bbox_inches="tight",
                pad_inches=0.03, facecolor="none", edgecolor="none")
    plt.close(fig)
    print(f"wrote {path.relative_to(WORK)}")


# --------------------------------------------------------------------------- #
# 2. Monthly calendar
# --------------------------------------------------------------------------- #
def calendar_monthly() -> None:
    fig = plt.figure(figsize=(7.6, 4.8))
    ax = fig.add_axes([0.155, 0.19, 0.79, 0.67])

    rows = NORTH_TO_SOUTH
    values = np.array([CITIES[slug]["monthly"] for slug in rows])
    norm = Normalize(-1.0, 34.0)
    mesh = ax.pcolormesh(np.arange(13), np.arange(len(rows) + 1), values,
                         cmap=TEMP, norm=norm, edgecolors=PAPER,
                         linewidth=0.9, shading="flat")
    ax.set_xlim(0, 12)
    ax.set_ylim(len(rows), 0)

    ax.set_xticks(np.arange(12) + 0.5)
    ax.set_xticklabels(MONTHS, fontsize=7.4)
    ax.xaxis.tick_top()
    ax.tick_params(axis="x", length=0, pad=5)
    ax.set_yticks(np.arange(len(rows)) + 0.5)
    ax.set_yticklabels(
        [f"{CITIES[slug]['name']}  {CITIES[slug]['annual']:.1f}" for slug in rows],
        fontsize=8.2,
    )
    ax.tick_params(axis="y", length=0, pad=7)
    for spine in ax.spines.values():
        spine.set_visible(False)

    for row, slug in enumerate(rows):
        for col, value in enumerate(values[row]):
            red, green, blue, _alpha = TEMP(norm(value))
            luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue
            color = PAPER if luminance < 0.45 else INK
            ax.text(col + 0.5, row + 0.5, f"{value:.0f}",
                    ha="center", va="center", fontsize=7.2,
                    color=color, zorder=5)

    cax = fig.add_axes([0.22, 0.085, 0.56, 0.012])
    cb = fig.colorbar(mesh, cax=cax, orientation="horizontal")
    cb.set_ticks([0, 10, 20, 30])
    cb.ax.tick_params(labelsize=6.5, length=2.0, pad=1.5, colors=MUTED)
    cb.outline.set_visible(False)
    cax.set_title("月均气温 (°C) · 2024", fontsize=7.0, color=MUTED, pad=4)

    fig.text(0.035, 0.955, "MONTHLY MEAN / NORTH → SOUTH", ha="left", va="top",
             fontsize=6.6, color=MUTED, family="monospace")
    fig.text(0.035, 0.025,
             "ERA5 / Open-Meteo · 2024 日值月均 · 8 个城市查询点",
             ha="left", va="bottom", fontsize=5.8, color=MUTED)
    save(fig, "calendar-monthly.png")


# --------------------------------------------------------------------------- #
# 3. Hot days / frost days dumbbell
# --------------------------------------------------------------------------- #
def dumbbell_extremes() -> None:
    rows = sorted(CITIES.values(), key=lambda city: city["hot35"], reverse=True)
    fig = plt.figure(figsize=(7.4, 4.5))
    ax = fig.add_axes([0.20, 0.20, 0.72, 0.68])

    for index, city in enumerate(rows):
        hot = city["hot35"]
        frost = city["frost"]
        ax.plot([-frost, 0], [index, index], color=GLACIER, lw=2.2,
                solid_capstyle="round", zorder=2)
        ax.plot([0, hot], [index, index], color=HEAT, lw=2.2,
                solid_capstyle="round", zorder=2)
        ax.scatter([-frost], [index], s=46, color=GLACIER, edgecolor=PAPER,
                   linewidth=1.0, zorder=4)
        ax.scatter([hot], [index], s=46, color=HEAT, edgecolor=PAPER,
                   linewidth=1.0, zorder=4)
        ax.text(-frost - 5.0 if frost else -5.0, index, f"{frost}",
                ha="right", va="center", fontsize=7.6, color=GLACIER_DEEP)
        ax.text(hot + 5.0 if hot else 5.0, index, f"{hot}",
                ha="left", va="center", fontsize=7.6, color=HEAT_DEEP)

    ax.axvline(0, color=RULE, lw=0.8, zorder=1)
    ax.set_yticks(range(len(rows)))
    ax.set_yticklabels([city["name"] for city in rows], fontsize=8.8)
    ax.tick_params(axis="y", length=0, pad=8)
    ax.set_xlim(-108, 84)
    ax.set_ylim(len(rows) - 0.4, -0.6)

    ticks = [-100, -80, -60, -40, -20, 0, 20, 40, 60, 80]
    ax.set_xticks(ticks)
    ax.set_xticklabels([str(abs(value)) for value in ticks], fontsize=7.2)
    ax.tick_params(axis="x", length=2.2, pad=4)
    for spine in ("top", "right", "left"):
        ax.spines[spine].set_visible(False)

    fig.text(0.205, 0.925, "霜冻日  Tmin ≤ 0°C", ha="left", va="bottom",
             fontsize=8.0, color=GLACIER_DEEP, weight="bold")
    fig.text(0.675, 0.925, "高温日  Tmax ≥ 35°C", ha="left", va="bottom",
             fontsize=8.0, color=HEAT_DEEP, weight="bold")
    ax.text(0.5, -0.145, "天数", transform=ax.transAxes, ha="center",
            va="top", fontsize=7.2, color=MUTED)

    fig.text(0.035, 0.955, "EXTREMES / 2024", ha="left", va="top",
             fontsize=6.6, color=MUTED, family="monospace")
    fig.text(0.035, 0.025,
             "按高温日数降序 · 霜冻日 = 日最低气温 ≤ 0°C · 高温日 = 日最高气温 ≥ 35°C",
             ha="left", va="bottom", fontsize=5.8, color=MUTED)
    save(fig, "dumbbell-extremes.png")


# --------------------------------------------------------------------------- #
# 4. Shanghai daily series
# --------------------------------------------------------------------------- #
def series_shanghai() -> None:
    payload = json.loads((DATA / "cities" / "shanghai.json").read_text(encoding="utf-8"))
    daily = payload["daily"]
    frame = pd.DataFrame(
        {
            "tmean": daily["temperature_2m_mean"],
            "tmax": daily["temperature_2m_max"],
            "tmin": daily["temperature_2m_min"],
        },
        index=pd.to_datetime(daily["time"]),
    )
    rolling = frame["tmean"].rolling(31, center=True, min_periods=10).mean()
    warm_day = rolling.idxmax()
    cold_day = rolling.idxmin()
    city = CITIES["shanghai"]

    fig = plt.figure(figsize=(7.6, 4.0))
    ax = fig.add_axes([0.075, 0.20, 0.89, 0.68])

    ax.fill_between(frame.index, frame["tmin"], frame["tmax"],
                    color="#cfdde2", alpha=0.8, linewidth=0, zorder=1,
                    label="日最低—最高气温")
    ax.plot(frame.index, frame["tmean"], color="#5f8fa3", lw=0.6,
            alpha=0.95, zorder=2, label="日均气温")
    ax.plot(rolling.index, rolling.values, color=GLACIER_DEEP, lw=2.0,
            zorder=3, label="31 日滑动平均")

    ax.axhline(35, color=HEAT, lw=0.7, ls=(0, (4, 3)), zorder=0)
    ax.axhline(0, color=GLACIER, lw=0.7, ls=(0, (4, 3)), zorder=0)
    ax.text(frame.index[-1], 35.6, "35°C 高温阈值", ha="right", va="bottom",
            fontsize=6.6, color=HEAT_DEEP)
    ax.text(frame.index[-1], 0.6, "0°C 霜冻阈值", ha="right", va="bottom",
            fontsize=6.6, color=GLACIER_DEEP)

    ax.scatter([warm_day], [rolling.max()], s=34, color=HEAT, edgecolor=PAPER,
               linewidth=0.9, zorder=5)
    ax.annotate(f"31 日滑动最高 {rolling.max():.1f}°C\n{warm_day:%m-%d}",
                xy=(warm_day, rolling.max()), xytext=(14, 18),
                textcoords="offset points", fontsize=6.8, color=HEAT_DEEP,
                arrowprops={"arrowstyle": "-", "lw": 0.5, "color": HEAT_DEEP})
    ax.scatter([cold_day], [rolling.min()], s=34, color=GLACIER,
               edgecolor=PAPER, linewidth=0.9, zorder=5)
    ax.annotate(f"31 日滑动最低 {rolling.min():.1f}°C\n{cold_day:%m-%d}",
                xy=(cold_day, rolling.min()), xytext=(14, -16),
                textcoords="offset points", fontsize=6.8, color=GLACIER_DEEP,
                arrowprops={"arrowstyle": "-", "lw": 0.5, "color": GLACIER_DEEP})

    ax.set_ylabel("气温 (°C)", fontsize=7.6)
    ax.set_xlim(frame.index[0], frame.index[-1])
    ax.set_ylim(-9, 43)
    ax.xaxis.set_major_locator(mdates.MonthLocator(interval=1))
    ax.xaxis.set_major_formatter(mdates.DateFormatter("%m"))
    ax.set_xlabel("月份（2024）", fontsize=7.2)
    ax.tick_params(labelsize=6.8, length=2.2)
    ax.grid(axis="y", color="#ddd3c0", lw=0.35, alpha=0.8)
    ax.set_axisbelow(True)
    for spine in ("top", "right"):
        ax.spines[spine].set_visible(False)
    ax.legend(loc="upper left", fontsize=6.4, frameon=False,
              handlelength=1.8, borderpad=0.2, labelspacing=0.3,
              bbox_to_anchor=(0.0, 0.93))

    fig.text(0.035, 0.955, "SHANGHAI / DAILY 2024", ha="left", va="top",
             fontsize=6.6, color=MUTED, family="monospace")
    fig.text(0.035, 0.025,
             "ERA5 / Open-Meteo 2024 日值 · 上海查询点 · 非气象站观测",
             ha="left", va="bottom", fontsize=5.8, color=MUTED)
    save(fig, "series-shanghai.png")


# --------------------------------------------------------------------------- #
# 5. GISTEMP annual anomaly + warming stripes
# --------------------------------------------------------------------------- #
def gistemp_stripes() -> None:
    annual = {int(year): value for year, value in STATS["gistemp"]["annual"].items()}
    years = np.array(sorted(annual))
    values = np.array([annual[year] for year in years])

    fig = plt.figure(figsize=(7.6, 4.2))
    ax = fig.add_axes([0.075, 0.28, 0.885, 0.60])
    ax.axhline(0, color="#8fa6a3", lw=0.7, ls=(0, (4, 3)), zorder=1)
    ax.plot(years, values, color=IVORY, lw=1.2, zorder=3)
    ax.fill_between(years, 0, values, color=HEAT_ON_DARK, alpha=0.18, zorder=2)

    for year, color in ((2024, HEAT_ON_DARK), (2025, OCHRE_ON_DARK)):
        value = annual[year]
        ax.scatter([year], [value], s=38, color=color, edgecolor="#0b2226",
                   linewidth=1.0, zorder=5)
        ax.annotate(f"{year}\n{value:+.2f}°C", xy=(year, value),
                    xytext=(-10, 12 if year == 2024 else -18),
                    textcoords="offset points", fontsize=7.0, color=color,
                    ha="right", va="center")

    ax.text(1882, 1.38, "GISTEMP v4 · 全球年均距平 · 基准期 1951–1980",
            fontsize=7.6, color=IVORY, va="top")
    ax.text(1882, 1.02,
            f"1880–2025  +{STATS['gistemp']['slope_1880_2025']:.3f}°C/10年\n"
            f"1975–2025  +{STATS['gistemp']['slope_1975_2025']:.3f}°C/10年",
            fontsize=6.4, color="#b9cfc9", ha="left", va="top", linespacing=1.6)

    ax.set_xlim(1878, 2027)
    ax.set_ylim(-0.35, 1.42)
    ax.set_ylabel("距平 (°C)", fontsize=7.2, color="#b9cfc9")
    ax.tick_params(labelsize=6.6, colors="#b9cfc9", length=2.2)
    for spine in ("top", "right"):
        ax.spines[spine].set_visible(False)
    for spine in ("bottom", "left"):
        ax.spines[spine].set_color("#45605f")
    ax.grid(axis="y", color="#27403f", lw=0.35, alpha=0.8)
    ax.set_axisbelow(True)

    strip = fig.add_axes([0.075, 0.105, 0.885, 0.10])
    norm = Normalize(-0.6, 1.3)
    strip.imshow(values[np.newaxis, :], aspect="auto", cmap=TEMP, norm=norm,
                 interpolation="nearest")
    strip.set_yticks([])
    strip.set_xticks([0, 70, len(years) - 1])
    strip.set_xticklabels(["1880", "1950", "2025"], fontsize=6.2,
                          color="#b9cfc9")
    strip.tick_params(axis="x", length=0, pad=4)
    for spine in strip.spines.values():
        spine.set_visible(False)

    fig.text(0.075, 0.955, "GLOBAL CONTEXT / 1880–2025", ha="left", va="top",
             fontsize=6.6, color="#b9cfc9", family="monospace")
    fig.text(0.075, 0.025,
             "NASA GISTEMP v4 · 陆海年均距平 · 2024 年为序列最暖年 · 2025 年为第二",
             ha="left", va="bottom", fontsize=5.8, color="#8fa6a3")
    save(fig, "gistemp-stripes.png")


# --------------------------------------------------------------------------- #
# 6. Diurnal range scatter
# --------------------------------------------------------------------------- #
def scatter_diurnal() -> None:
    fig = plt.figure(figsize=(6.2, 4.3))
    ax = fig.add_axes([0.13, 0.20, 0.80, 0.68])

    for slug, city in CITIES.items():
        highlight = slug in ("jinan", "qingdao")
        color = HEAT if slug == "jinan" else GLACIER if slug == "qingdao" else "#8b9490"
        size = 64 if highlight else 40
        ax.scatter(city["annual"], city["diurnal"], s=size, color=color,
                   edgecolor=PAPER, linewidth=1.0, zorder=4 if highlight else 3)
        offsets = {
            "jinan": (-9, 5), "qingdao": (9, -10), "hefei": (-12, 8),
            "nanjing": (12, -12), "shanghai": (9, -10), "hangzhou": (9, 5),
            "nanchang": (-9, -11), "fuzhou": (9, 4),
        }
        dx, dy = offsets[slug]
        ha = "left" if dx > 0 else "right"
        ax.annotate(city["name"], xy=(city["annual"], city["diurnal"]),
                    xytext=(dx, dy), textcoords="offset points",
                    fontsize=7.2, color=INK if highlight else MUTED, ha=ha,
                    zorder=5)

    jinan = CITIES["jinan"]
    qingdao = CITIES["qingdao"]
    ax.plot([jinan["annual"], qingdao["annual"]],
            [jinan["diurnal"], qingdao["diurnal"]],
            color=OCHRE, lw=0.9, ls=(0, (3, 3)), zorder=2)

    ax.set_xlabel("2024 年均气温 (°C)", fontsize=7.6)
    ax.set_ylabel("平均日较差 (°C)", fontsize=7.6)
    ax.set_xlim(14.0, 23.2)
    ax.set_ylim(4.4, 10.4)
    ax.tick_params(labelsize=6.8, length=2.2)
    ax.grid(color="#ddd3c0", lw=0.35, alpha=0.5)
    ax.set_axisbelow(True)
    for spine in ("top", "right"):
        ax.spines[spine].set_visible(False)

    fig.text(0.035, 0.955, "CONTINENTALITY / DIURNAL RANGE", ha="left", va="top",
             fontsize=6.6, color=MUTED, family="monospace")
    fig.text(0.035, 0.025,
             "日较差 = 日最高气温 − 日最低气温 的全年平均 · ERA5 2024",
             ha="left", va="bottom", fontsize=5.8, color=MUTED)
    save(fig, "scatter-diurnal.png")


def main() -> None:
    map_annual()
    calendar_monthly()
    dumbbell_extremes()
    series_shanghai()
    gistemp_stripes()
    scatter_diurnal()


if __name__ == "__main__":
    main()
