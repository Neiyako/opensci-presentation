# 华东地区气温变化 · 设计说明

## 1. 作品与模式

- 作品：`examples/east-climate/`，OpenSci Presentation V3 运行时 + V5 Motion Engine（浏览器运行，非 `.pptx`）。
- 逻辑画布 1600×900，按窗口缩放；`data-artifact="deck"`。
- 10 页，双轮 QA 后主题为「纸面气象图版 / 野外记录」：宣纸底、等高线、朱砂与矿物蓝。
- 汇报主张：**华东的 2024 不是一个平均温度，而是一组同时成立的气候。**
- 证据只到描述层：2024 年 8 个城市查询点的 ERA5 再分析值；不做长期趋势与地方归因。

## 2. 五份前置方案

### 2.1 背景系统（3 套）

| 系统 | 使用页 | 构成 |
| --- | --- | --- |
| `atlas-paper` | 封面、方法、空间、季节、日尺度、读法、结论 | 纸纤维、等高线、矿物沉积，4 层渐变 + 纹理 |
| `monsoon-night` | 全球背景、证据边界 | 墨蓝夜底、季风环流线、低对比网格 |
| `heat-bloom` | 极端、收束 | 暖色晕染、热浪等高线、朱砂沉积 |

深色页另设 HUD 色板（--fg / --fg-2 / --fg-3），保证标题与脚注在墨底上可读。

### 2.2 字体角色（8 族）

| 字体 | 角色 |
| --- | --- |
| Songti SC | 中文标题与结论句 |
| Comic Neue | 数字、温度、页码重音 |
| PingFang SC | 中文正文与说明 |
| Newsreader | 英文引题、斜体副题 |
| IBM Plex Mono | 标签、坐标、数据注记 |
| Inter | 短英文说明 |
| Kaiti SC | 小号批注 |
| Caveat | 手写判断句 |

### 2.3 字体颜色系统（5 套）

| 系统 | 用途 |
| --- | --- |
| `ink-on-paper` | 纸面正文 |
| `vermilion-emphasis` | 标题强调、关键数字 |
| `ivory-on-noir` | 深色页正文 |
| `mineral-label` | 矿物蓝小标签 |
| `hand-note` | 赭石手写判断 |

新增 `--ochre-ink: #8f5a2a`，专用于浅色纸面上的小号赭石文字；对比度 4.79:1，避免原 `--ochre` 的 3.42:1。

### 2.4 卡片与网格

- 形状 4 种：`rule-only`、`cut-corner`、`ticket`、`plate`。
- 网格 4 种：`free`、`rail`、`split`、`stack`。
- 每页 1 个焦点 + 2–4 个次级卡片；卡片宽×高重复数为 0（deck-audit，2026-12-08 复核）。
- 4 组同尺寸卡片是记录在案的节奏重复，均带 `data-card-repeat` 理由：method 的 ledger 行（`ledger-row-rhythm`）、extremes 的极端对（`paired-extremes`）、implications 的对照对（`paired-comparison`）、close 的收束数字（`stat-triad`）。
- 版式遵循一个网格原点与一条阅读路径：标题左上 → 图版 → 右侧读数栏 → 底部判断句。

### 2.5 素材方案

- 不使用图库照片；6 张图版全部由本地 Python 脚本从仓库内真实数据生成。
- 一图一用，`data-asset-id` 与 manifest 一一对应；无热链。
- 图版为纸面配色、Songti SC + Comic Sans MS 字体，与页面的字体/色板同源。

### 2.6 动效方案（V5）

一个变更对应一个动效，不做全页入场：

| 层 | 动效 | 承担的内容变化 |
| --- | --- | --- |
| 环境 | 纸面等高线慢漂移；封面 / 全球 / 收束三页加 `waves` 环境场 | 让「气象图版」持续呼吸，不抢正文 |
| 内容 | 标题 `clip`、图版 `scale`、账本/边界组 `up` | 证据从纸面落下、图版落位 |
| 数字 | 收束页 7.9 / 65 / +1.28 从 0 数到终值 | 结论的体量本身就是信息 |
| 转场 | 空间 `spatial`、季节 `push-left`、极端 `zoom`、日尺度 `push-up`、全球 `depth`、边界 `blur`、读法 `crossfade`、收束 `mask` | 用位移、缩放与焦点变化表达论证的层级 |

降级：`prefers-reduced-motion` 下环境画布不挂载、转场即时完成、数字直接显示终值；`M` 键全局开关同样会停掉环境场并把数字落到终值。无 WebGL、无逐字正文动画。

## 3. 页面计划（每页一个任务）

| # | 页面 | 任务 |
| --- | --- | --- |
| 01 | 封面 | 标题与 14.5→22.4°C 两个端点，先给判断 |
| 02 | 数据与方法 | 证据账本：能说什么、不能说什么 |
| 03 | 空间 | 同一年南北差 7.9°C；海岸线把梯度拧弯 |
| 04 | 季节 | 同一个月八城不同季；1 月差 13.4°C |
| 05 | 极端 | 杭州 65 个高温日、济南 89 个霜冻日 |
| 06 | 日尺度 | 上海逐日波动；31 日滑动 31.5 / 5.3 |
| 07 | 全球背景 | 2024 年 +1.28°C 放回 146 年序列 |
| 08 | 证据边界 | 一年≠趋势、再分析≠站点、全球≠地方归因 |
| 09 | 读法 | 沿海 vs 内陆；日较差 5.2 vs 9.6 |
| 10 | 收束 | 7.9 / 65 / +1.28 三个数字收束 |

## 4. 素材台账

manifest：`assets/manifest.json`（12 项检查全 PASS）。

| id | 位置 | 评分 | 许可 |
| --- | --- | --- | --- |
| map-annual | space.plate.map | 96 | CC BY 4.0 |
| calendar-monthly | season.plate.calendar | 93 | CC BY 4.0 |
| dumbbell-extremes | extremes.plate.dumbbell | 95 | CC BY 4.0 |
| series-shanghai | daily.plate.series | 94 | CC BY 4.0 |
| gistemp-stripes | global.plate.stripes | 95 | CC BY 4.0 |
| scatter-diurnal | implications.plate.scatter | 92 | CC BY 4.0 |

署名与数据来源见 `assets/ATTRIBUTION.md`；统计复算见 `data/stats.json` 与 `figures/prepare_data.py`。

## 5. 两轮复核

### 第一轮（2026-12-08，初版）

- deck-audit：`CONDITIONAL_PASS`，10 页，背景 5，重复卡 0，裁切 0，软溢出 32，错误 0。
- 截图复核发现：地图页图版过小；证据边界页两卡藏起后留下大片空白；收束页底部空；方法页“能说/不能说”被分片藏起。
- 处理：空间页改为通栏地图 + 8 城查表；边界页卡片改为静态并加结论行；收束页引语落底；方法页两组声明常显；修正深色页 HUD 对比度与霜冻卡左边框。

### 第二轮（2026-12-08，终版）

- `node scripts/check-assets.mjs --work examples/east-climate`：**PASS**（6 项，12 检查）。
- `BASE_URL=http://localhost:5180 node scripts/deck-audit.mjs --deck east-climate`：**CONDITIONAL_PASS**，10 页，背景 5，字体 8/8，卡片 33，重复卡 0，裁切 0，软溢出 17，零透明 0，控制台错误 0。
- 1280×720 + `prefers-reduced-motion: reduce` + 演讲者窗口：**PASS**（10 页分片全部可见；演讲者窗口收到第 3 页“南北梯度”与备注；控制台 0 错误）。
- 生产构建 `npm run build`：**PASS**；`vite preview` 冒烟测试 10 页 **PASS**，6 张图全部加载，0 失败请求。
- 页面截图：`qa/deck-audit/east-climate/*.png`（1600×900）与 `qa/deck-audit/east-climate/1280/*.png`（1280×720）。

### 第三轮（2026-12-08，V5 动效升级）

- 接入 V5 Motion Engine：3 页 `waves` 环境场、17 个 `data-reveal` 元素、9 种论证转场、收束页数字计数；补齐 `engine/src/styles/motion.css` 导入（缺它会让环境画布按未样式化 DOM 撑到 2^24 px）。
- `BASE_URL=http://localhost:5180 node scripts/acqas-motion.mjs --work east-climate --url … --limit 10`：**PASS**。idle 0.9941、step 0.9954、interaction 0.9941；暂停后 0.0000、恢复后 0.9941；hidden-tab 停跑；reduced-motion delta 0、ambient 0；teardown 无孤儿画布；控制台 0 错误。
- deck-audit 复跑：**CONDITIONAL_PASS**，18 条软溢出、0 裁切、0 错误；新增的 ambient/reveal 未造成新的裁切或零透明。
- reduced-motion 实机：环境画布 0，标题/图版 reveal 终态 opacity 1，收束数字终值 7.9 / 65 / +1.28。
- 生产构建 `npm run build`：**PASS**；`vite preview` 冒烟 10 页 **PASS**，3 页环境画布 1600×900、6 张图加载、0 失败请求。
- 同时修正 ACQAS critic 指出的顺序缺陷：季节矩阵按实际纬度重排，南京（32.1°N）在合肥（31.8°N）之前，与“自北向南”标注一致；图版重新生成、hash 与资产证据已刷新。

### 审计口径说明

- 18 条软溢出均为大字号文本的字体墨迹框超过行盒 3–7px，`overflow: visible`、`clipped=0`，不是裁切。保留紧排是设计选择，未为清零而牺牲版面。
- `scripts/audit-visual.mjs` 结果 **FAIL（范围不匹配）**：该脚本只审当前首屏，而本作品是 10 页 deck。其报错为：首屏只渲染 1/3 背景系统、8 字体只出现 7、`ivory-on-noir` 不在封面、首屏卡片网格数为 0、6 张图未在首屏出现。这些是多页声明的正常结果；ACQAS 规则下 deck 的视觉门禁是 `deck-audit.mjs` 的全页聚合（字体/背景/类型系统/卡片/截图），`audit-visual.mjs` 的单页结果不作为 deck 门禁。首屏对比度问题已修复（原 3.42:1）。
- `check-assets.mjs` 的引用扫描已支持 TS 运行时 DOM 的 `'data-asset-id': '…'` 写法，仅扩展识别，不降低校验标准。

## 6. 完成度声明

**已实现并验证**：10 页演示、6 张真实数据图版、分片步进、V5 环境场/入场 reveal/论证转场/收束计数、演讲者窗口同步、键盘/滚轮/触点操作、1600 与 1280 缩放、reduced-motion、离线数据、生产构建。

**已设计未验证**：Safari/Firefox 实机、投影仪色彩、现场录音/计时、PDF 导出、4K 输出、观众理解度。

**证据限制**：ERA5 为 9 km 网格再分析，不是气象站；Natural Earth 省界为示意性数据；GISTEMP 是全球背景，不构成地方归因；2024 单年不构成趋势。

## 7. 复现命令

```bash
python3 examples/east-climate/figures/prepare_data.py
~/Desktop/GeoScience-Visual-Skills/.venv/bin/python examples/east-climate/figures/make_figures.py
node scripts/check-assets.mjs --work examples/east-climate
npm run dev
```
