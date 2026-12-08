# OpenSci Presentation

**面向科研、工程与产品叙事的开源 AI 原生演示与编辑设计系统。**

[English](README.md) · [安装](docs/zh-CN/install.md) · [使用](docs/zh-CN/usage.md) · [技能索引](docs/zh-CN/skills-index.md) · [验收记录](docs/zh-CN/qa-results.md)

![OpenSci Presentation 首页](assets/previews/landing.webp)

OpenSci Presentation 不是一套更漂亮的 PPT 模板，而是一条能跑通的流水线：先从主张与证据出发，为内容找到属于它的视觉世界，再把作品当作真正的前端项目来构建——固定 1600×900 画布或响应式滚动文档、有目的的动效、可用的交互、离线构建，以及真实浏览器验收。

它以 Agent Skill（1 个主技能 + 21 个子技能）和可运行的 Vite 项目两种形态发布，并附带三套标杆案例、两个附加案例和一份响应式编辑报告。

## 包含什么

- **22 个技能**——主技能负责编排；子技能分别处理内容分析、叙事、艺术指导、风格选择与轮换、设计语言、字体、色彩、版式、科学可视化、图示、3D、信息图、素材、动效、交互、导航、前端工程、无障碍、视觉验收与交付。
- **参考库**——15 种深度视觉风格 + 30 张风格配方（70/22/8 色板、英文提示词、融合对与轮换手册）、30 种版式、20 套配色、15 组多语言字体配对、20 个图表案例、25 种动效、25 种交互、12 种图示结构、10 种 3D 场景，以及验收量表、工程说明、编辑视觉引擎与 V3 演示引擎。按需读取，不一次性塞进上下文。
- **V3 演示引擎**——固定画布自适应缩放、演讲者驱动的分步、分层转场、幻灯片生命周期与资源释放、总览缩略图、讲者备注、计时器、演讲者同步、hash 路由、黑屏、全屏 HUD 自动隐藏与打印 / PDF 模式。
- **Motion Design Engine（V5）** —— 单一编排时钟、三档性能、六种粒子模式、SVG/网络/雷达线条引擎、九种环境背景、中文分词动态排版、滚动动效、电影转场，以及 `gallery.html` 的 15 个可运行 demo；`npm run motion:audit` 输出验收报告。
- **场景与交互库**——六个 Three.js 场景（粒子场、着色器背景、线框物体、数据雕塑、点球、网络场），带画质限制、减少动态静态帧、CSS 回退与资源释放；九个可键盘操作的组件（tabs、disclosure、reveal、range、compare、hotspots、lightbox、stepper、timeline）。
- **编辑视觉引擎**——一套共享契约与审计工具：2–3 套背景系统、5–15 种字体、3–5 套字色系统、内容驱动的卡片差异与一次性授权素材；支持两种产物模式：固定画布 deck 与响应式 report。
- **六个可运行入口**——每一页都是真实 DOM，每个图表与 3D 场景都是真实代码，每个交互都能用。

## 三套标杆案例

| | 案例 | 视觉方向 | 证明了什么 |
| --- | --- | --- | --- |
| **A** | 《潮汐边缘的微塑料》（科研） | 科学期刊 × 野簿；纸色、墨绿、赭石、朱砂 | 误差棒、对数轴、联动多面板、残差诊断、合成数据明确标注 |
| **B** | 《ORCA-1 自主巡检机器人》（工程） | 技术蓝本 × 电影级工程图；海军蓝/米色交替，青色/琥珀 | 程序化 Three.js 车体、爆炸视图、视场开关、SLAM 栅格、PID 滑杆、时延预算 |
| **C** | 《演示不是模板》（系统演示） | 柔和渐变期刊图版 + 实时 3D；Nature/Science/Lancet/NEJM/Cell 色板 | 分步、讲者备注、着色器场、数据图版、运行时走查 |

### 附加案例

- 《同一个世界，六种写法》（`examples/signals/`）——课程汇报，六种视觉语言本身就是论点；使用 Three.js 波场与自定义场景代码。
- 《Aperture 空间知识工作台》（`examples/product/`）——产品叙事：3D 光圈封面、可交互知识图谱、READ/MAP/COMPOSE 演示、定价切换、2×2 竞争图。未使用 V3 分步库。

每个入口都有独立的艺术指导、字体声部、色板与动效语法。共享的只有引擎。

### 预览

| 科研 | 工程 | 产品（附加） |
| --- | --- | --- |
| ![科研数据图版](assets/previews/scientific-data.webp) | ![机器人硬件爆炸图](assets/previews/robotics-hardware.webp) | ![产品知识图谱](assets/previews/product-insight.webp) |

| 期刊（附加） | 信号与系统（附加） |
| --- | --- |
| ![期刊封面](assets/previews/journal-cover.webp) | ![信号频域图](assets/previews/signals-frequency.webp) |

## 编辑报告

`examples/editorial/` 不是一套 deck，而是一份可滚动的响应式视觉论文——《图像的证词》——也是第一个以 `report` 模式构建的产物：桌面与手机版式都是一等公民，没有固定画布，也没有移动端例外。

它在根元素上声明构图：三套背景系统、五套字色系统与实际字体数量。构建计算 11 个字体家族、5 套字色系统、10 张卡片和 6 张档案图版；拉丁字体随包分发，三款中文使用 macOS 系统字体回退。每张图版只使用一次，来源、许可、sha256 与评分记录在 `examples/editorial/assets.manifest.json`。浏览器审计在 1440×1000 与 390×844 下通过：0 重复卡片、0 水平溢出、0 控制台错误。

引擎契约见 [`references/visual-engine/README.md`](references/visual-engine/README.md)，完整构建记录见 [`examples/editorial/DESIGN-NOTES.md`](examples/editorial/DESIGN-NOTES.md)。

## 快速开始

```bash
npm install
npm run dev
```

打开 `http://127.0.0.1:5173` 查看案例索引，或直接访问：

- `http://127.0.0.1:5173/examples/scientific/`
- `http://127.0.0.1:5173/examples/robotics/`
- `http://127.0.0.1:5173/examples/journal/`
- `http://127.0.0.1:5173/examples/signals/`
- `http://127.0.0.1:5173/examples/product/`
- `http://127.0.0.1:5173/examples/editorial/`

检查与验收：

```bash
npm run check         # TypeScript + 技能 frontmatter/目录/占位符检查
npm run test          # Playwright 冒烟测试（五套案例、首页、编辑报告）
npm run qa            # 逐页截图、溢出、控制台/网络、交互断言
npm run audit:assets  # 静态校验全部案例的素材清单
npm run audit:visual  # 编辑报告的浏览器审计（需 dev server 运行）
npm run build         # 静态构建到 dist/
```

含 WebGL 的 deck 运行 `npm run perf` 与 `npm run audit:deck`（需 dev server）。证据落在 `qa/perf/` 与 `qa/deck-audit/`，判定标准见 `references/presentation-engine/performance.md`；`npm run qa` 覆盖全部五套案例。

安装为 Agent Skill：

```bash
npm run install:skills
```

## 演讲操作

| 按键 | 动作 |
| --- | --- |
| → / ↓ / Space / PageDown / Enter | 下一分步，再下一页 |
| ← / ↑ / Backspace / PageUp | 上一分步，再上一页 |
| Shift + → / Shift + ← | 跳过分步并翻页 |
| Home / End | 首页 / 末页 |
| G / O | 页面总览 |
| N / S | 讲者备注 |
| P | 演讲者窗口 |
| F | 全屏 |
| H | 演示时切换 HUD |
| B | 黑屏 |
| T | 计时器 |
| ? | 快捷键帮助 |
| Esc | 退出黑屏 / 关闭浮层 |

在任意案例 URL 后加 `?print=1` 得到可打印的 16:9 序列；分步内容按最终态打印。用浏览器的「另存为 PDF」导出——输出是浏览器打印结果，不冒充矢量排版文件。

## 离线

构建使用相对资源路径，拉丁字体全部随包分发；中文回退到系统字体。运行时没有 API、CDN 字体或远程图片。构建一次，用任意静态服务器打开 `dist/`：

```bash
npm run serve
```

## 项目结构

```
SKILL.md                  主技能：路由与硬规则
skills/                   21 个子技能
references/               视觉风格、版式、配色、图表、验收、visual-engine、presentation-engine……
design-system/            设计 token、字体、主题、材质、网格、背景、卡片
engine/src/               演示引擎、分步、演讲者、场景、交互、图表、3D
examples/                 标杆案例、附加案例、响应式编辑报告
assets/previews/          首页使用的真实构建截图
scripts/                  截图、交互测试、项目检查、审计、安装脚本
tests/                    Playwright 冒烟测试
docs/                     安装、使用、技能、架构、验收、许可
```

## 诚实规则

- 合成与演示数据在每套案例、每个 `data.ts` 中明确标注。
- 实测、模拟、设计、假设、缺失是不同状态，必须分别命名。
- 没有经过视觉复核的页面，不叫完成。
- 检查失败就报 `FAIL` 或 `NOT_RUN`，不用平均分掩盖。
- 每份素材只使用一次，来源、许可、sha256 与评分记录在该作品的 manifest 中。
- V3 证据仍在收集中：现有 `qa` 覆盖 scientific/robotics/product，不含 journal/signals；性能审计与结构审计脚本是规范契约，当前检出尚未提供。这些状态是 `NOT_RUN`，不是通过。
- 不打包任何商业版权素材。见[许可与致谢](docs/zh-CN/attributions.md)。

## 文档

- [安装与部署](docs/zh-CN/install.md)
- [使用指南](docs/zh-CN/usage.md)
- [技能索引](docs/zh-CN/skills-index.md)
- [架构说明](docs/zh-CN/architecture.md)
- [演示引擎参考](references/presentation-engine/README.md)
- [验收记录](docs/zh-CN/qa-results.md)
- [许可与致谢](docs/zh-CN/attributions.md)

## 贡献

见 [CONTRIBUTING.md](CONTRIBUTING.md)。贡献必须遵守证据与许可规则；再好看但编造数据的页面不会被合并。

## 许可

MIT，见 [LICENSE](LICENSE)。
