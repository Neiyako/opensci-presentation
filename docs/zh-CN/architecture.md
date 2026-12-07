# 架构说明

OpenSci Presentation 是一个 MPA：一个首页、三个标杆案例入口、一份响应式报告入口，以及 `vite.config.ts` 中接入的其他示例入口，全部由 Vite 从共享引擎与设计系统构建。没有后端，没有运行时 API。

## 目录

```
opensci/
├─ SKILL.md                  主 Agent Skill（路由 + 硬规则）
├─ skills/                   21 个子技能，各一个 SKILL.md
├─ references/               按需读取：风格、版式、配色、验收量表、视觉引擎契约……
├─ design-system/            token、字体、版式、主题、材质、网格、背景、卡片
├─ engine/src/               演示运行时、转场、图表、3D、演讲者窗口
├─ components/               可复用图表/组件与 CSS
├─ layouts/                  共享布局原语
├─ examples/
│  ├─ scientific/            案例 A — 科研演讲
│  ├─ robotics/              案例 B — 工程答辩
│  ├─ product/               案例 C — 产品叙事
│  ├─ editorial/             响应式编辑报告（report 模式）
│  └─ …                      vite.config.ts 中接入的其他入口
├─ assets/previews/          真实构建截图（WebP）
├─ scripts/                  截图、交互测试、项目检查、素材/视觉审计、安装
├─ tests/                    Playwright 冒烟测试
├─ docs/                     安装、使用、技能、架构、验收、许可
└─ qa/                       验收证据（演示截图/报告、视觉审计）
```

## 运行时

`mountDeck(options)` 创建 `Deck`：

- 固定 **1600×900** 舞台。CSS 用一个 transform（`--deck-scale`）整体缩放，其余区域留黑；HUD 在画布之外。
- 每页是一个 `SlideMeta`：id、标题、可选章节/备注/转场与 `factory`。
- factory 收到上下文（`root`、`deck`、`signal`、`reducedMotion`、`quality`），可返回 `enter / leave / resize / dispose`。
- 两层容器承载进出页；转场用 WAAPI 写动画，结束后交换当前层。
- `[data-reveal]` 由 `motion.ts` 编排；减少动态时直接给最终态。
- 长期监听器使用页面的 `AbortController` signal；图表、Three.js 渲染器、RAF、observer 在离开/销毁时释放。

### 导航

| 动作 | 按键 |
| --- | --- |
| 下一页 / 上一页 | → ↓ PageDown Space N / ← ↑ PageUp B |
| 首页 / 末页 | Home / End |
| 总览 | G 或 O |
| 备注 | S |
| 演讲者窗口 | P |
| 全屏 | F |
| 计时 | T |
| 快捷键帮助 | ? |

Hash 路由（`#/slide-id`）与会话存储可在刷新后恢复当前页。滚轮有节流，触屏有水平阈值。

### 演讲者窗口

`presenter.html` 打开第二个窗口。两个窗口加入名为 `opensci:<deck-id>` 的 `BroadcastChannel`；演示页广播页码与计时，演讲者页发送命令。`BroadcastChannel` 不可用时，观众页继续工作，演讲者页退化为本地控制。

### 打印 / PDF

`?print=1` 把所有页面渲染成纵向 `.deck-print` 栈，每页 16:9，隐藏 HUD，并提供 `window.print()`。PDF 是浏览器打印输出，不是自研 PDF 生成器。

## 案例数据流

```
data.ts  →  slides/*.ts  →  deck.ts  →  main.ts  →  mountDeck
```

- `data.ts` 保存合成/演示内容，并在文件头注明。
- 每页自己拥有标记、SVG、图表与交互；`deck.ts` 只负责排序。
- 每个案例的 `deck.css` 定义艺术指导；共享 token 在 `design-system/`。
- 图表按需引入 ECharts 模块；3D 使用 Three.js 与 `CSS2DRenderer` 标签。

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
- Playwright 冒烟测试：导航、总览、备注、hash、首页、编辑报告
- `scripts/qa.mjs`：逐页截图、溢出/遮挡诊断、控制台/网络、交互断言、PASS/FAIL
- `scripts/check-assets.mjs`：素材清单结构、本地文件、sha256、评分/许可策略、作品内唯一性、`data-asset-id` 引用
- `scripts/audit-visual.mjs`：浏览器审计——背景/字体系统、卡片差异、素材使用与哈希、响应式溢出、控制台/网络、PASS/FAIL

## 有意的约束

- 不用客户端框架：运行时是小型、直接的 DOM 代码。
- 不做服务端渲染：产物是静态、可携带的。
- 不做 CMS：内容在带类型的 TypeScript 中，可审阅、可 diff。
- 不隐藏数据：每个合成数字都在页面与 `data.ts` 中标注。
