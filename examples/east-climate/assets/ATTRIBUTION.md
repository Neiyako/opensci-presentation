# 素材与数据来源 · 华东地区气温变化

本作品的全部图版均由本地脚本从仓库内的数据副本生成，不使用图库照片或网络热链。

## 数据

| 数据 | 来源 | 许可 | 用途 |
| --- | --- | --- | --- |
| 城市逐日气温（2024） | Open-Meteo Historical Weather API，`model=ERA5`（9 km 再分析） | Copernicus Climate Change Service / ERA5，CC BY 4.0 | 8 城年均、月均、日值极值、高温日、霜冻日、日较差 |
| 全球年均距平 | NASA GISS GISTEMP v4，`GLB.Ts+dSST`，基准期 1951–1980 | NASA，注明出处后可公开使用 | 第 7 页全球背景序列 |
| 省界 | Natural Earth 1:10m admin-1 states/provinces | Public domain | 仅作示意性定位，非官方行政边界 |

采集日期与完整说明见 `data/SOURCES.json`。数据副本位于 `data/cities/`、`data/boundaries/`、`data/gistemp/`，绘图与统计不访问网络。

## 图版

六张 PNG 由 `figures/make_figures.py` 生成，统计值由 `figures/prepare_data.py` 写入 `data/stats.json`。图版版权归本作品（CC BY 4.0），署名 `OpenSci East Climate (generated plate)`；图内数据仍归上述数据提供方。

| 文件 | 图版 | 数据 |
| --- | --- | --- |
| `assets/map-annual.png` | 年均温分布 | ERA5 + Natural Earth |
| `assets/calendar-monthly.png` | 逐月气温日历 | ERA5 |
| `assets/dumbbell-extremes.png` | 高温日 ↔ 霜冻日 | ERA5 |
| `assets/series-shanghai.png` | 上海逐日序列 | ERA5 |
| `assets/gistemp-stripes.png` | 全球距平条纹 | GISTEMP v4 |
| `assets/scatter-diurnal.png` | 年均温 × 日较差 | ERA5 |

重新生成：

```bash
python3 examples/east-climate/figures/prepare_data.py
python3 examples/east-climate/figures/make_figures.py
```

## 边界声明

- ERA5 是网格再分析值，不是气象站观测；城市热岛与下垫面差异未在数据中分离。
- 2024 单年不构成长期趋势；GISTEMP 是全球背景，不构成地方归因。
- Natural Earth 省界为示意性数据，不作为行政边界依据。
