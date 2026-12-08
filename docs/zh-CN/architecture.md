# 架构说明

OpenSci Presentation 是一个 MPA：一个首页、三个标杆案例入口、两个附加案例入口、一份响应式报告入口，以及 `vite.config.ts` 中接入的其他示例入口，全部由 Vite 从共享引擎与设计系统构建。没有后端，没有运行时 API。

## 目录

```
opensci/
├─ SKILL.md                  主 Agent Skill（路由 + 硬规则）
├─ skills/                   21 个子技能，各一个 SKILL.md
├─ references/               按需读取：风格、版式、配色、验收量表、visual-engine 与 presentation-engine 契约……
├─ design-system/            token、字体、版式、主题、材质、网格、背景、卡片
├─ engine/src/               演示运行时、分步、转场、演讲者窗口、场景、交互、图表、3D
├─ components/               可复用图表/组件与 CSS
├─ layouts/                  共享布局原语
├─ examples/
│  ├─ scientific/            案例 A — 科研演讲
│  ├─ robotics/              案例 B — 工程答辩
│  ├─ journal/               案例 C — 系统演示（分步、演讲者、场景）
│  ├─ signals/               附加案例 — 六种视觉语言
│  ├─ product/               附加案例 — 产品叙事
│  ├─ editorial/             响应式编辑报告（report 模式）
│  └─ …                      vite.config.ts 中接入的其他入口
├─ assets/previews/          真实构建截图（WebP）
├─ scripts/                  截图、交互测试、项目检查、素材/视觉审计、安装
├─ tests/                    Playwright 冒烟测试
├─ docs/                     安装、使用、技能、架构、验收、许可
└─ qa/                       验收证据（演示截图/报告、视觉审计、性能/结构审计）
```

## 模块图

运行时由 13 个模块组成。作品可以少用模块，但不能跳过所用模块负责的门禁。V3 契约见 `references/presentation-engine/README.md`。

| # | 模块 | 源码 | 负责 |
|---|---|---|---|
| 1 | 演示引擎 | `engine/src/deck.ts` | 舞台、图层、转场、导航、总览、备注、黑屏、全屏、打印、计时 |
| 2 | 动画编排 | `engine/src/steps.ts`、`engine/src/motion.ts` | `[data-step]` 分步、`[data-reveal]` 入场、分步队列、跳过 |
| 3 | 演讲者链路 | `engine/src/presenter.ts` | 第二窗口状态、备注、时钟、分步、黑屏、命令 |
| 4 | 交互组件 | `engine/src/interact.ts` | tabs、disclosure、reveal、range、compare、hotspots、lightbox、stepper、timeline |
| 5 | Three.js 场景库 | `engine/src/scenes.ts` | 粒子场、着色器背景、线框物体、数据雕塑、点球、网络场 |
| 6 | 舞台 / WebGL | `engine/src/three.ts` | 渲染器、尺寸、RAF、释放、画质 |
| 7 | 图表可视化 | `engine/src/charts.ts` | ECharts 核心注册与 token 桥接 |
| 8 | 背景生成器 | `design-system/backgrounds/backgrounds.css` | paper/cyan/ink 系统、mesh、aurora、noise、liquid |
| 9 | 容器形状库 | `design-system/cards/cards.css` | 方、切角、拱、圆窗、票券、有机、六边、叠层、字体面板、图片、无边框 |
| 10 | 布局构图 | `layouts/layouts.css`、`design-system/grids/grid.css` | 编辑、分栏、自由、对角、放射、重叠、瀑布、便当 |
| 11 | 字体系统 | `design-system/typography/` | 字族、角色、字号 |
| 12 | 截图评审 | `scripts/qa.mjs`、`scripts/audit-visual.mjs`、`scripts/shots.mjs` | 逐页截图、溢出/遮挡、构图差异、判定 |
| 13 | 性能审计 | `scripts/perf-audit.mjs`、`scripts/deck-audit.mjs` | 加载、导航延迟、FPS、堆增长、WebGL 回退、重复页/裁切/遮挡诊断 |

## 运行时

`mountDeck(options)` 创建 `Deck`：

- 固定 **1600×900** 舞台。CSS 用一个 transform（`--deck-scale`）整体缩放，其余区域留黑；HUD 在画布之外。
- 每页是一个 `SlideMeta`：id、标题、可选章节/备注/转场/`steps` 与 `factory`。
- factory 收到上下文（`root`、`deck`、`signal`、`reducedMotion`、`quality`），可返回 `enter / leave / resize / step / dispose`。
- 两层容器承载进出页；转场用 WAAPI 写动画，结束后交换当前层。
- `[data-reveal]` 由 `motion.ts` 编排；减少动态时直接给最终态。
- 长期监听器使用页面的 `AbortController` signal；图表、Three.js 渲染器、RAF、observer 在离开/销毁时释放。

### 分步生命周期

```text
factory(ctx) → lifecycle
prepareReveal(root)                  // [data-reveal]:not([data-step])
prepareSteps(root, def.steps ?? 0)   // 隐藏 [data-step]，统计最大值
图层可见 → enter()
runReveal()                          // 只播入场
advance() → revealStep(n) → lifecycle.step(n, 'forward')
retreat() → hideStep(n) → lifecycle.step(n - 1, 'back')
finishSteps() → revealAllSteps() → lifecycle.step(total, 'forward')
jumpStep(n) → 通过分步队列连续显示/回退
leave() → dispose() → abort signal → 移除图层
```

- 分步元素用 `is-step-pending` + `inert` + `aria-hidden` 隐藏，布局不跳动。减少动态时立即激活，但 `lifecycle.step` 仍会触发。
- `nextStep`/`prevStep` 与 `jumpStep` 在 `stepQueue` 中串行；`advance`/`retreat` 先分步后翻页，并受转场锁保护。
- 空号分步会被跳过，编号断档不会卡住队列。`Shift + →` 显示全部分步后翻页；`Shift + ←` 直接翻页。
- 切页后分步归零并重新统计。`SlideMeta.steps` 可预留仅生命周期用的分步；HUD 对 ≤ 10 步显示圆点。

细节见 `references/presentation-engine/fragments.md`。

### 导航

| 动作 | 按键 |
| --- | --- |
| 下一分步 / 下一页 | → ↓ PageDown Space Enter |
| 上一分步 / 上一页 | ← ↑ PageUp Backspace |
| 跳过分步并翻页 | Shift + → / Shift + ← |
| 首页 / 末页 | Home / End |
| 总览 | G 或 O |
| 备注 | N 或 S |
| 演讲者窗口 | P |
| 全屏 | F |
| 演示时切换 HUD | H |
| 黑屏 | B |
| 计时 | T |
| 快捷键帮助 | ? |
| 退出黑屏 / 关闭浮层 | Esc |

Hash 路由（`#slide-id` 或 `#/slide-id`）与会话存储可在刷新后恢复当前页；`DeckOptions.start` 指定首次入口。滚轮有节流，触屏有滑动阈值。点击翻页会忽略控件、`[data-interactive]`、`[data-no-advance]`、canvas 与文本选择。

### 演讲者协议

`presenter.html` 打开第二个窗口。两个窗口加入名为 `opensci:<deck-id>` 的 `BroadcastChannel`。

- 演示页广播 `PresenterState`：`index`、`total`、`slideTitle`、`chapter`、`notes`、`nextTitle`、`nextNotes`、`step`、`steps`、`elapsed`、`running`、`timerStarted`、`black`、`clock`。每次状态变化与每秒各广播一次。
- 演讲者页加载时发 `hello`，并可发命令：`advance`/`next`、`retreat`/`prev`、`first`、`last`、`jump-step`、`black`、`toggle-notes`、`timer:start`、`timer:pause`、`timer:reset`。
- 演讲者页在两次广播之间外推计时；它从不显示在观众画布内。
- `BroadcastChannel` 不可用或弹窗被拦截时，演示页退化为备注面板并继续工作。两个窗口必须同源（HTTP，不是 `file://`）。

细节见 `references/presentation-engine/presentation.md`。

### 场景与交互库

- **场景**（`engine/src/scenes.ts`）：`particleField`、`shaderBackground`、`wireObject`、`dataSculpture`、`dotSphere`、`networkField`。每个场景返回 `SceneHandle`（`el`、`canvas`、`stage`、`fallback`、`setProgress`、`setActive`、`dispose`），按 `ctx.quality` 限制 DPR/密度，页面隐藏或未激活时暂停，减少动态时渲染静态帧，WebGL 不可用时回退到 CSS 场。`dataSculpture` 是唯一由数据驱动的场景（柱高 = 数值）。
- **交互**（`engine/src/interact.ts`）：`tabs`、`disclosure`、`revealAnswer`、`rangeControl`、`compareSlider`、`hotspots`、`lightbox`、`stepper`、`timeline`。根节点带 `data-interactive`；状态通过 `aria-selected`/`aria-expanded`/`aria-live` 暴露；能用原生控件的地方使用原生键盘路径。
- 场景与交互继承演示 token，不需要为每个组件重写艺术方向。

细节见 `references/presentation-engine/scenes.md` 与 `interactions.md`。

### 打印 / PDF

`?print=1` 把所有页面渲染成纵向 `.deck-print` 栈，每页 16:9，隐藏 HUD，并提供 `window.print()`。factory 以 `reducedMotion: true`、`quality: 'low'` 运行，只调用 `enter()`；分步内容以最终态打印。PDF 是浏览器打印输出，不是自研 PDF 生成器。

## 案例数据流

```
data.ts  →  slides/*.ts  →  deck.ts  →  main.ts  →  mountDeck
```

- `data.ts` 保存合成/演示内容，并在文件头注明。
- 每页自己拥有标记、SVG、图表与交互；`deck.ts` 只负责排序。
- 每个案例的 `deck.css` 定义艺术指导；共享 token 在 `design-system/`。
- 图表按需引入 ECharts 模块；3D 使用 Three.js 与 `CSS2DRenderer` 标签或场景库。
- V3 案例加入分步、备注、场景与交互组件：scientific（数据雕塑）、robotics（网络场、revealAnswer、range）、journal（着色器场、stepper、分步）。signals 用原生 `createStage` 实现六种视觉语言；signals 与 product 均未使用 `[data-step]`。

## 为什么固定画布

科研与工程演示依赖精确对齐、图表可读性与可预测输出。响应式重排会改变每个屏幕尺寸下的构图，破坏验收基线。整个画布缩放意味着只需验证一套 1600×900 设计。首页是普通响应式网站，单独测试。

## report 模式

`report` 共享设计系统与质量门禁，但不共享画布。模式在根元素上声明：

```html
<html
  data-artifact="report"
  data-bg-systems="salt-paper,cyanotype-night,observatory-ink"
  data-type-systems="ink-on-paper,chalk-on-cyan,ochre-annotation,ivory-on-noir,vermillion-emphasis"
  data-font-count="11">
```

- 构图走正常 CSS 流——Grid/Flexbox 章节，没有 transform 缩放。桌面与移动都是一等公民；report 不得为移动端声明例外。
- `data-bg-systems` 声明 2–3 套背景系统，每个顶层章节声明 `data-bg-system`。`data-type-systems` 声明 3–5 套字色系统，内容块声明 `data-type-system`。`data-font-count` 是实际渲染的字体家族数（5–15），浏览器审计会重新计算。
- 卡片声明 `data-card`、`data-card-kind`、`data-shape` 与 `data-grid`。审计拒绝重复的宽×高组合，并要求至少两种网格结构、三种形状变体和一处跨栏/重叠。
- 图片与 CSS 背景图都带 `data-asset-id`。清单位于 `<work>/assets.manifest.json`（deck 为 `assets/manifest.json`），记录每项的来源、许可、sha256、评分与唯一一次使用。`scripts/check-assets.mjs` 校验文件；`scripts/audit-visual.mjs` 对照清单检查渲染页面。
- 审计写入 `qa/visual/<work>/audit.json` 以及桌面与移动截图。编辑报告在 1440×1000 与 390×844 下验收。

`examples/editorial/` 是参考实现，`references/visual-engine/README.md` 是契约。

## 离线

- Vite `base: './'`。
- 字体由 `@fontsource` 打包，无 CDN。
- 所有案例使用本地资源。
- `dist/` 可由任意静态服务器提供，或通过 `npm run serve`。

## 质量门禁

- `tsc --noEmit`
- `scripts/check-project.mjs`：技能 frontmatter、文件集、参考库数量、占位符/远程资源扫描、合成数据标注
- Playwright 冒烟测试：导航、分步、总览缩略图、备注、hash、黑屏、演讲者同步、首页、编辑报告（scientific/robotics/product/journal/signals）
- `scripts/qa.mjs`：逐页截图、溢出/遮挡诊断、控制台/网络、交互断言、PASS/FAIL
- `scripts/check-assets.mjs`：素材清单结构、本地文件、sha256、评分/许可策略、作品内唯一性、`data-asset-id` 引用
- `scripts/audit-visual.mjs`：浏览器审计——背景/字体系统、卡片差异、素材使用与哈希、响应式溢出、控制台/网络、PASS/FAIL
- `scripts/perf-audit.mjs`：已交付——加载/导航延迟、FPS、堆增长、WebGL context、移动端溢出、控制台/网络
- `scripts/deck-audit.mjs`：已交付——逐页截图、重复页哈希、背景差异、裁切/软溢出、零透明度内容、控制台错误

预算与判定读法见 `references/presentation-engine/performance.md`。脚本可以判失败，但不能单独判构图或层级通过；那仍由截图人工签署。

## 有意的约束

- 不用客户端框架：运行时是小型、直接的 DOM 代码。
- 不做服务端渲染：产物是静态、可携带的。
- 不做 CMS：内容在带类型的 TypeScript 中，可审阅、可 diff。
- 不隐藏数据：每个合成数字都在页面与 `data.ts` 中标注。
