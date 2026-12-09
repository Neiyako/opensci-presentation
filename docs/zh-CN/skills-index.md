# 技能索引

OpenSci Presentation 包含 1 个主技能与 22 个子技能。主技能负责路由；子技能各自回答一个具体问题。全部为带 YAML frontmatter 的 Markdown，兼容 Claude Agent Skills。

## 主技能

| # | 技能 | 何时使用 | 产出 |
| --- | --- | --- | --- |
| 00 | `opensci-presentation` | 任何演示任务 | 路由、硬规则、完成定义 |

## 方向与内容

| # | 技能 | 何时使用 | 产出 |
| --- | --- | --- | --- |
| 01 | `presentation-director` | 从零做或抢救整套演示 | 计划、主张链、阶段顺序、发布门禁 |
| 02 | `content-analysis` | 有材料、无结构 | 主张图、证据台账、删减 |
| 03 | `storytelling` | 有证据、无叙事 | 叙事弧、节拍、节奏、开场与结尾 |
| 04 | `art-direction` | 故事已定、视觉未定 | 概念、字体声部、色场、形状语言、反模板测试 |
| 05 | `design-language` | 有视觉方向、缺一致性 | token 层、构图语法、跨页审计 |

## 风格系统

| # | 技能 | 何时使用 | 产出 |
| --- | --- | --- | --- |
| 21 | `style-atlas` | 用户点名风格、需要风格库，或各章节要换气质 | 脊柱/幕次选择、70/22/8 融合、轮换表、`data-style` 挂载点 |

## 视觉工艺

| # | 技能 | 何时使用 | 产出 |
| --- | --- | --- | --- |
| 06 | `typography` | 选择或审计字体 | 多语言字体栈、字号、行宽、回退验收 |
| 07 | `color-design` | 选择或审计配色 | 语义色板、对比度、色觉检查 |
| 08 | `layout-engine` | 排一页或修一页 | 构图、焦点、密度、边缘检查 |
| 09 | `scientific-visualization` | 必须诚实展示数据 | 图表选择、统计完整性、多面板、来源 |
| 10 | `diagram-engineering` | 展示结构或流程 | 架构、数据流、控制环、装配、时间线 |
| 11 | `three-dimensional` | 展示空间或装配 | 3D 场景、镜头、标签、性能、回退 |
| 12 | `infographic-design` | 一个主张需要解释性图形 | 大数字、注释图、对比面板 |
| 13 | `visual-assets` | 需要图片、图标、纹理 | 已授权、已优化、可离线的素材 |

## 动效与交互

| # | 技能 | 何时使用 | 产出 |
| --- | --- | --- | --- |
| 14 | `motion-design` | 静态层级成立，变化需要表达 | 转场族、揭示语法、减少动态路径 |
| 15 | `interaction-design` | 观众应主动探索 | 模式、状态、键盘、回退 |

## 交付

| # | 技能 | 何时使用 | 产出 |
| --- | --- | --- | --- |
| 16 | `presentation-navigation` | 设计现场演讲 | 按键、总览、备注、计时、演讲者窗口、恢复 |
| 17 | `frontend-engineering` | 构建或调试运行时 | 固定画布、生命周期、资源释放、离线构建、性能预算 |
| 18 | `accessibility` | 交付前，或新增交互后 | 键盘、焦点、语义、对比度、减少动态 |
| 19 | `visual-qa` | 宣布完成前 | 截图、溢出/遮挡、控制台/网络、判定 |
| 20 | `deployment-delivery` | 在开发机之外运行 | 静态构建、离线服务、单文件回退、PDF、现场清单 |
| 22 | `pptx-export` | 必须交付 `.pptx` | 设计先行、原生文本/形状/图片/图表、保真报告、视觉验收 |

## 参考库

技能按需加载，不会一次读完。

| 路径 | 内容 |
| --- | --- |
| `references/visual-styles/` | 15 种视觉风格：色板、字体、材质、动效 |
| `references/style-atlas/` | 30 张风格配方（70/22/8 色板、英文提示词、融合对）、轮换手册、生成的 CSS、预览页与 30 张开放许可（PD/CC）参考图 |
| `references/layout-patterns/` | 30 种版式 + 构图规则 |
| `references/color-palettes/` | 20 套配色、明度阶、数据系列色 |
| `references/typography/` | 15 组多语言字体配对 + 中文排版 |
| `references/motion-patterns/` | 25 种动效 + 编排 |
| `references/interaction-patterns/` | 25 种交互 |
| `references/visualization/` | 20 个图表案例、工具选择、科学完整性 |
| `references/diagram-engineering/` | 12 种图示结构 |
| `references/3d/` | 10 种 3D 场景、预算、回退 |
| `references/design-principles/` | 叙事、层级、节奏、反模板 |
| `references/qa/` | 100 分验收量表与交付清单 |
| `references/frontend-engineering/` | 运行时、性能/离线、无障碍 |
| `references/visual-assets/` | 来源、许可、署名 |
| `references/visual-engine/` | 编辑视觉引擎契约：产物模式、背景/字体系统、卡片语法、素材策展、审计挂载点 |
| `references/presentation-engine/` | V3 运行时契约：分步、演讲者、交互组件、Three.js 场景、V3 背景/容器、性能预算与审计判定 |
| `references/pptx-export/` | 标注/图表 spec 格式、CSS→PPTX 映射、报告 schema、字体策略、视觉验收与排障 |

有八个技能直接落实视觉引擎：`presentation-director`（模式选择与发布门禁）、`art-direction`（视觉风格档案）、`design-language`（背景与字体系统）、`typography`（5–15 种角色与字色系统）、`style-atlas`（风格族与轮换）、`layout-engine`（卡片语法与差异）、`visual-assets`（清单、评分、唯一性）与 `visual-qa`（审计与浏览器证据）。

V3 演示运行时映射到以下技能：

| 模块 | 技能 | 参考 |
| --- | --- | --- |
| `deck.ts` 舞台、导航、打印 | `presentation-director`、`presentation-navigation` | `presentation-engine/presentation.md` |
| `steps.ts` 分步、跳过、`lifecycle.step` | `motion-design` | `presentation-engine/fragments.md` |
| `presenter.ts` 第二窗口协议 | `presentation-navigation` | `presentation-engine/presentation.md` |
| `interact.ts` 组件与状态 | `interaction-design`、`accessibility` | `presentation-engine/interactions.md` |
| `scenes.ts` / `three.ts` WebGL | `three-dimensional` | `presentation-engine/scenes.md` |
| 背景、容器、布局 | `design-language`、`layout-engine` | `presentation-engine/backgrounds.md`、`containers.md` |
| `qa.mjs`、`perf-audit`、`deck-audit` | `frontend-engineering`、`visual-qa` | `presentation-engine/performance.md` |

## 路由示例

| 请求 | 路由 |
| --- | --- |
| 「把这篇论文做成 10 分钟报告」 | director → content-analysis → storytelling → art-direction → … |
| 「把这份调研做成可滚动的网页报告，手机上也要能读」 | presentation-director（report 模式）→ art-direction → design-language → typography/layout-engine → visual-assets（素材清单）→ visual-qa（audit:assets / audit:visual） |
| 「这页太空了」 | layout-engine → color-design（色场）→ 必要时 visual-assets |
| 「图表看着不诚实」 | scientific-visualization（完整性）→ layout-engine |
| 「加一个能点的图谱」 | interaction-design → diagram-engineering → accessibility → visual-qa |
| 「按步骤讲，别一上来全亮」 | motion-design（`presentation-engine/fragments.md`）→ layout-engine → visual-qa |
| 「现场双屏：备注、计时、黑屏」 | presentation-navigation（`presentation-engine/presentation.md`）→ accessibility |
| 「这个 3D 场景到底证明了什么」 | three-dimensional（`presentation-engine/scenes.md`）→ scientific-visualization |
| 「交互能不能只用键盘」 | accessibility（`presentation-engine/interactions.md`）→ visual-qa |
| 「WebGL 会不会卡」 | frontend-engineering（`presentation-engine/performance.md`）→ visual-qa |
| 「答辩现场没网」 | deployment-delivery → frontend-engineering（离线）→ visual-qa |
| 「客户只收可编辑 PPT」 | pptx-export（设计先行、原生重建）→ visual-qa |
| 「这套 deck 一股 AI 味」 | art-direction（反模板）→ typography/color → design-language |
| 「每一章换一种风格，但整体要统一」 | style-atlas（脊柱+幕次+转场）→ design-language（token）→ art-direction（反模板） |
