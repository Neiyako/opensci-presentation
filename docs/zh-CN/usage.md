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

## 选择视觉世界

不要从调色板开始，从主题自身的材料开始：

- 沉积柱论文 → 岩芯、深度、尺子、野外标签、实验记录本。
- 机器人 → 测试台、线束、公差、失效表。
- 产品 → 舞台、演示、价格、用户的手。

然后读 `skills/art-direction/SKILL.md`，在写代码前把规则写下来。每套演示至少需要三种字体声部、三种背景处理，以及两种有明确职责的强调色。

## 内容诚实

- 实测、模拟、设计、假设、缺失是不同状态，必须分别标注。
- 合成演示数据要在页面和 `data.ts` 中同时标注。
- 写「NOT DONE」「假设」「未做野外验证」比编造数字更有力。
- 每张图要有来源与样本量。
- 每个交互必须有可读的静态默认状态。

## 现场演示

| 按键 | 动作 |
| --- | --- |
| → / Space / N | 下一页 |
| ← / B | 上一页 |
| Home / End | 首页 / 末页 |
| G / O | 总览 |
| S | 讲者备注 |
| P | 演讲者窗口 |
| F | 全屏 |
| T | 计时器 |
| ? | 快捷键帮助 |

URL hash 会在刷新后恢复当前页。按 `P` 或 HUD 打开 `presenter.html`；把演讲者窗口放到第二块屏幕。

## 导出

- PDF：打开 `?print=1`，用浏览器打印。
- 离线：`npm run build`，再用 `npm run serve` 或任意静态服务器。
- 讲义：同一打印视图，开启「背景图形」。

## 交付前验收

1. `npm run check`
2. `npm run test`
3. `npm run qa`
4. 自己看一遍 contact sheet；不要只相信零错误控制台。
5. 修复后重新截图受影响的页面。

能编译不等于完成。每一页都在 1600×900 下看过，每一个交互都用过，才叫完成。
