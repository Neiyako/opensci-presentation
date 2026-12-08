# 使用指南

## 两种工作方式

### 1. 与 Agent 协作（推荐）

安装技能后，直接描述演讲。有用的简报应包含：听众是谁、他们要做什么决定、你实际拥有什么证据、时长。

```
用 opensci-presentation 把这份研究做成 12 分钟的会议报告。
读者是沉积地球化学方向的审稿人；
核心主张：微塑料在盐跃层下方富集，而不是均匀混合。
数据在 data/cores.csv，误差棒已有。
不要编造结论；没有野外验证的地方标 NOT DONE。
```

主技能会按顺序路由到子技能：内容分析 → 叙事 → 艺术指导 → 设计语言 → 版式 → 动效/交互 → 前端工程 → 视觉验收。它不应一上来就写页面。如果各章节需要更换视觉风格，先读 `skills/style-atlas/SKILL.md`，在叙事确定后写出轮换表，再进入版式。

如果简报缺少证据，正确反应是索要材料或标注缺口，而不是发明一个数字。

### 2. 手工构建

先读 `SKILL.md` 的路由表，再读与任务匹配的子技能。三套案例是可运行的完整参考；复制最接近的一套，替换数据和视觉方向。

## 产物模式

引擎构建两种产物。先确定模式，再进入艺术指导；模式决定构图契约、验收基线与交付形态。

| 模式 | 何时使用 | 构图 |
| --- | --- | --- |
| `deck` | 演讲、答辩、路演 | 固定 1600×900 逻辑画布，单一 transform 缩放。手机看到的是整张画布缩放，不是重排；手机优先的简报必须用 `report`。 |
| `report` | 研究报告、编辑页面、可交互展示 | 滚动文档，用 CSS Grid/Flexbox 构建。桌面与移动重排都是一等公民，都要验收。 |

在根元素上用 `data-artifact="deck"` 或 `data-artifact="report"` 声明模式。report 不得为移动端声明例外；deck 可以为重排记录例外。

## 新建一套演示

```
my-talk/
├─ index.html          模块入口
├─ main.ts             引入 CSS + mountDeck
├─ deck.ts             幻灯片列表与元数据
├─ deck.css            这套演示的艺术指导
├─ data.ts             带类型的真实/合成内容（合成必须标注）
└─ slides/
   ├─ cover.ts
   ├─ problem.ts
   └─ …
```

`index.html`：

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>My Talk</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="./main.ts"></script>
  </body>
</html>
```

`main.ts`：

```ts
import '../../design-system/typography/fonts.css';
import '../../design-system/typography/type.css';
import '../../design-system/materials/materials.css';
import '../../engine/src/styles/base.css';
import '../../design-system/colors/themes.css';
import '../../design-system/grids/grid.css';
import '../../design-system/spacing/utilities.css';
import '../../layouts/layouts.css';
import '../../components/styles/components.css';
import './deck.css';
import { mountDeck } from '../../engine/src';
import { myDeck } from './deck';

mountDeck(myDeck);
```

`deck.ts`：

```ts
import type { DeckOptions } from '../../engine/src';
import { cover } from './slides/cover';
import { problem } from './slides/problem';

export const myDeck: DeckOptions = {
  id: 'my-talk',
  title: 'My Talk',
  theme: 'scientific',
  slides: [cover, problem],
};
```

一页幻灯片：

```ts
import { h } from '../../../engine/src';
import type { SlideFactory } from '../../../engine/src';

export const problem: SlideFactory = (ctx) => {
  ctx.root.append(
    h('section', { class: 'slide my-problem' },
      h('p', { class: 'my-eyebrow' }, '02 / PROBLEM'),
      h('h2', { class: 'my-title' }, '盐跃层下方，浓度不是均匀的'),
      h('p', { class: 'my-lede' }, '…'),
    ),
  );
};
```

只有当页面拥有资源（图表、3D、计时器、RAF）时才需要 `enter/leave/dispose`。监听器使用 `ctx.signal`。

可直接复制的完整入口：`examples/scientific/`（科研）、`examples/robotics/`（工程）、`examples/journal/`（系统演示，含分步、讲者备注与场景）、`examples/signals/`（六种视觉语言）、`examples/product/`（产品叙事）与 `examples/editorial/`（响应式报告）。

## V3 编写

### 分步（fragments）

`[data-reveal]` 在页面进入时播放；`[data-step]` 等待演讲者逐步展开：

```ts
factory: ({ root }) => {
  root.append(
    h('h1', { 'data-reveal': 'clip' }, '潮汐边缘的微塑料'),
    h('p', { 'data-step': '1', 'data-step-anim': 'up' }, '主张：盐跃层下方富集。'),
    h('p', { 'data-step': '2', 'data-step-anim': 'blur' }, '方法：18 根岩芯，0.5 cm 切片。'),
    h('figure', { 'data-step': '3', 'data-step-anim': 'scale' }, chart),
  );

  let scene: SceneHandle | null = null;
  return {
    enter: () => { scene = dataSculpture(ctx, host, { values }); },
    step: (n, direction) => scene?.setProgress(n / 3),
    leave: () => scene?.setActive(false),
    dispose: () => scene?.dispose(),
  };
};
```

- 编号从 1 开始；`0` 与负数属于基础内容。
- `step(n, direction)` 收到的是变化后的可见步数（基础态为 0），不是零基索引。
- `Shift + →` 显示全部分步后翻页；`Shift + ←` 直接翻页，不回放分步。
- 分步 DOM 在 factory 中创建，不要在 `enter()` 里追加；分步在 `enter` 之前就已收集。
- 队列、属性与常见错误见 `references/presentation-engine/fragments.md`。

### 挂载 Three.js 场景

```ts
import { h, networkField } from '../../engine/src';
import type { SceneHandle } from '../../engine/src';

const host = h('div', { class: 'my-scene' });
ctx.root.append(host);
let net: SceneHandle | null = null;

return {
  enter: () => {
    net = networkField(ctx, host, {
      nodes: SUBSYSTEMS,   // { id, x, y, z }
      edges: CONNECTIONS,  // { from, to }
      palette: ['#0d5c50', '#c98a2e', '#8fb9c9'],
      ariaLabel: 'ORCA-1 子系统网络',
    });
  },
  step: (n) => net?.setProgress(n / 3),
  leave: () => net?.setActive(false),
  dispose: () => net?.dispose(),
};
```

场景必须回答一个明确的内容问题；WebGL 不可用时回退到 CSS 场；离开页面时暂停并释放 GPU 资源。六个场景的契约与“场景为何存在”清单见 `references/presentation-engine/scenes.md`。

### 使用交互组件

```ts
import { tabs, rangeControl } from '../../engine/src';

const view = tabs({
  label: '数据口径',
  items: [
    { id: 'raw', label: '原始', panel: rawTable },
    { id: 'model', label: '模型', panel: modelChart },
  ],
});
const threshold = rangeControl({
  label: '阈值 (mg/kg)',
  min: 0, max: 10, step: 0.5, value: 4,
  format: (v) => `${v.toFixed(1)} mg/kg`,
  onInput: (v) => redraw(v),
});

host.append(view.el, threshold.el);
```

所有组件都可用键盘操作，通过 ARIA 暴露状态，根节点带 `data-interactive`，点击翻页不会误触发。页面仍需有可读的静态默认态。见 `references/presentation-engine/interactions.md`。

### 演讲者窗口流程

1. 讲者文字写进 `SlideMeta.notes`，不要放进页面可见标记。
2. 按 `P` 打开 `presenter.html`，放到第二块屏幕。
3. 两个窗口必须同源（`http://127.0.0.1:5173` 或同一个部署域名）；`file://` 无法连接。
4. 演讲者页显示当前页/下一页、备注、分步数、计时与黑屏状态。`Space`/`→` 先走分步再翻页。
5. 弹窗或 `BroadcastChannel` 失败时，演示页回退到备注面板（`N`）并继续工作。
6. `T` 开始/暂停计时，`B` 黑屏，`R` 重置。

### V3 键盘

| 按键 | 动作 |
| --- | --- |
| → / ↓ / Space / PageDown / Enter | 下一分步，再下一页 |
| ← / ↑ / Backspace / PageUp | 上一分步，再上一页 |
| Shift + → / Shift + ← | 跳过分步并翻页 |
| Home / End | 首页 / 末页 |
| G / O | 总览 |
| N / S | 讲者备注 |
| P | 演讲者窗口 |
| F | 全屏 |
| H | 演示时切换 HUD |
| B | 黑屏 |
| T | 计时 |
| ? | 快捷键帮助 |
| Esc | 退出黑屏 / 关闭浮层 |

### V3 审计

```bash
npm run check         # tsc + 项目/文件/参考库/素材检查
npm run test          # Playwright 冒烟测试
npm run qa            # 逐页截图、溢出、控制台/网络、交互断言
npm run audit:assets  # 素材清单校验
npm run audit:visual  # 浏览器视觉审计（需 dev server）
npm run build         # 静态构建
```

含 WebGL 的 deck 还应运行性能与结构审计（dev server 已启动）：

```bash
npm run perf
npm run audit:deck
```

证据写入 `qa/perf/` 与 `qa/deck-audit/`。`npm run qa` 覆盖 scientific、robotics、product、journal、signals 五套案例。

### 构建编辑报告

从 `examples/editorial/` 开始。根元素声明模式与审计会检查的视觉契约：

```html
<html
  lang="zh-CN"
  data-artifact="report"
  data-bg-systems="salt-paper,cyanotype-night,observatory-ink"
  data-type-systems="ink-on-paper,chalk-on-cyan,ochre-annotation,ivory-on-noir,vermillion-emphasis"
  data-font-count="11">
```

`data-bg-systems` 必须是 2–3 个 id，`data-type-systems` 3–5 个 id，`data-font-count` 是实际渲染的字体家族数（5–15）。章节声明 `data-bg-system`，内容块声明 `data-type-system`，卡片声明 `data-card`、`data-shape` 与 `data-grid`，每张图片声明 `data-asset-id`。

使用图片的作品必须在根目录旁提供清单：report 为 `<work>/assets.manifest.json`，deck 为 `assets/manifest.json`。每一项记录唯一 id、本地文件、来源页、许可、作者、sha256、评分与唯一一次使用。编辑报告的台账是 `examples/editorial/assets.manifest.json`；格式见 `references/visual-engine/README.md` 与 `references/visual-engine/asset-manifest.schema.json`。

审计报告：

```bash
npm run audit:assets   # 静态：清单字段、文件、哈希、评分、许可、每项只用一次
npm run audit:visual   # 浏览器：examples/editorial/ 的桌面与移动审计；需 dev server 运行
```

随包示例的预期证据：`audit:assets` 报告 1 份清单、6 个条目、12 项检查 PASS；`audit:visual` 在 1440×1000 与 390×844 下 PASS，11 种字体、3 套背景系统、5 套字色系统、10 张卡片、6 次图片使用、0 重复、0 溢出、0 控制台错误。浏览器审计写入 `qa/visual/editorial/audit.json` 与截图。其他作品直接调用脚本：`node scripts/audit-visual.mjs --url <dev-url>/<work>/ --name <work> --require-manifest <work>/assets.manifest.json`。

## 选择视觉世界

不要从调色板开始，从主题自身的材料开始：

- 沉积柱论文 → 岩芯、深度、尺子、野外标签、实验记录本。
- 机器人 → 测试台、线束、公差、失效表。
- 产品 → 舞台、演示、价格、用户的手。

然后读 `skills/art-direction/SKILL.md`，在写代码前把规则写下来。每个作品需要 5–15 个有明确角色的字体、2–3 套分层背景系统和 3–5 套字色系统；见 `references/visual-engine/README.md`。

## 内容诚实

- 实测、模拟、设计、假设、缺失是不同状态，必须分别标注。
- 合成演示数据要在页面和 `data.ts` 中同时标注。
- 写「NOT DONE」「假设」「未做野外验证」比编造数字更有力。
- 每张图要有来源与样本量。
- 每个交互必须有可读的静态默认状态。
- 每份素材在每个作品中只使用一次。同一文件的重新裁剪、翻转或转码不算新素材；每份素材都要在 manifest 中记录来源、许可、哈希与评分。

## 现场演示

| 按键 | 动作 |
| --- | --- |
| → / ↓ / Space / PageDown / Enter | 下一分步，再下一页 |
| ← / ↑ / Backspace / PageUp | 上一分步，再上一页 |
| Shift + → / Shift + ← | 跳过分步并翻页 |
| Home / End | 首页 / 末页 |
| G / O | 总览 |
| N / S | 讲者备注 |
| P | 演讲者窗口 |
| F | 全屏 |
| H | 演示时切换 HUD |
| B | 黑屏 |
| T | 计时器 |
| ? | 快捷键帮助 |
| Esc | 退出黑屏 / 关闭浮层 |

URL hash 会在刷新后恢复当前页。按 `P` 或 HUD 打开 `presenter.html`；把演讲者窗口放到第二块屏幕。全屏时 HUD 在 2.6 秒无操作后淡出，移动指针或按键恢复；`H` 手动切换。

## 导出

- PDF：打开 `?print=1`，用浏览器打印；分步内容按最终态打印，WebGL 为静态或省略。
- 离线：`npm run build`，再用 `npm run serve` 或任意静态服务器。
- 讲义：同一打印视图，开启「背景图形」。

## 交付前验收

1. `npm run check`
2. `npm run test`
3. `npm run qa`
4. report：`npm run audit:assets` 与 `npm run audit:visual`。
5. 含 WebGL 的 deck：运行 `scripts/perf-audit.mjs`（或人工记录 FPS/延迟/内存）；缺少该检查即 `NOT_RUN`，不算通过。
6. 自己看一遍 contact sheet；不要只相信零错误控制台。
7. 用 `→` 走完每个分步，用 `Shift + →` 跳过，打开演讲者窗口，检查打印视图。
8. 修复后重新截图受影响的页面。

能编译不等于完成。每一页都在 1600×900 下看过，每一个分步都前进与跳过过，每一个交互都用过，才叫完成。
