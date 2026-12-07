# 验收记录

记录于 2026-12-06；编辑报告审计补充于 2026-12-07。本文件汇总 `npm run qa`、`npm run test`、`check-assets` 与 `audit-visual` 的证据；演示的原始截图在 `qa/`（已 git-ignore），视觉审计证据写入 `qa/visual/`。

## 判定

**PASS** — 附带下方限制。

| 案例 | 页数 | 控制台错误 | 失败请求 | 内容越出画布 | 文本被裁切 | 字体 |
| --- | --- | --- | --- | --- | --- | --- |
| 科研 | 11 | 0 | 0 | 0 | 0 | 已加载 |
| 工程 | 11 | 0 | 0 | 0 | 0 | 已加载 |
| 产品 | 11 | 0 | 0 | 0 | 0 | 已加载 |

方法：Playwright Chromium，1600×900，`reducedMotion: 'reduce'`；通过演示 API 逐页切换，转场结束后截图。运行时检查所有文字、图片、图表、按钮与面板是否越过 1600×900 画布，以及所有 `overflow: hidden` 容器是否裁切内容。

## 交互

`scripts/interact.mjs` 12 项断言全部通过，`errors: []`：

| 案例 | 断言 | 观察结果 |
| --- | --- | --- |
| 产品 | 模式切到 MAP | 地图面板可见 |
| 产品 | 模式切到 COMPOSE | 组稿面板可见 |
| 产品 | 图谱筛选 `method` + 搜索「记忆」 | 2 个节点可见 |
| 产品 | 年付切换 | `$0 / $15 / $27` |
| 产品 | 选择反例节点 | 详情标题「反例：熟悉度」 |
| 产品 | 流程第 3 步 | 阶段 `data-step="compose"` |
| 工程 | 选择 SAFETY 节点 | 详情标题 `SAFETY` |
| 工程 | 硬件爆炸 | `92%` |
| 工程 | 关闭 LiDAR | `aria-pressed="false"` |
| 工程 | 提高 Kp | 超调 `36%` |
| 全部 | 总览打开 | 是 |
| 全部 | 备注打开 | 是 |

导航、总览、备注、hash 恢复与逐页渲染另由 Playwright 冒烟测试覆盖（9 项通过）。

## 装饰性溢出

有 11 页的原始 `scrollHeight`/`scrollWidth` 大于 1600×900。这些是有意的装饰元素——超大章节数字、大圆环、越界色块——绘制到页面边缘之外，并被页面边界裁切。它们不是内容：诊断在這些页面上发现 **0 个越界元素**、**0 个被裁切文本框**，并已人工查看 contact sheet。

涉及：科研 cover、problem、system、methods、profile、mechanism、model、conclusions、repro；工程 architecture；产品 close。

`scripts/qa.mjs` 把原始滚动范围记为「装饰性溢出」，只有内容越出画布或被容器裁切才判定失败。

## 打印 / PDF

- `?print=1` 渲染 11 页，每页 1600×900。
- 浏览器打印为 11 页、1200×675 pt（16:9）PDF。
- 从 PDF 渲染并人工检查第 1、5、11 页：封面、ECharts 数据图版、可复现页均正常；图表出现在 PDF 中。
- 打印布局复用与交互版相同的 `.deck-layer[data-slide]` 上下文，因此逐页艺术指导生效。
- 3D 在打印中为静态或省略；PDF 是静态存档，不是交互产物。

## 离线构建

- `npm run build` 通过。
- `dist/` 由 `scripts/serve.mjs` 提供；所有请求都在 `127.0.0.1`。
- 首页与三套案例加载期间 0 个外部请求、0 个控制台错误。
- 字体、预览图、图表与 3D bundle 全部本地。

## 首页

- 列出 22 个技能、9 项规模数字；预览标签可切换。
- 在 1600、1280、820、390 px 下无水平溢出。
- 0 控制台错误；桌面与移动截图已检查。

## 编辑报告审计

`examples/editorial/` 是 `report` 产物，与三套演示分开验收。

```bash
node scripts/check-assets.mjs --work examples/editorial
node scripts/audit-visual.mjs --url <dev-server>/examples/editorial/ --name editorial --require-manifest examples/editorial/assets.manifest.json
```

- `check-assets` — PASS：1 份清单、6 个条目、12 项检查（字段、文件、sha256、哈希/来源 URL/id 唯一、评分 ≥80 且相关度 ≥24、许可、每项唯一使用、6 处引用）。
- `audit-visual` — 在 1440×1000 与 390×844 下 PASS：11 种字体、3 套背景系统、5 套字色系统、10 张卡片、6 次图片使用、0 重复哈希/URL、0 水平溢出、0 控制台错误。
- 额外视口门禁：1440/1100/720/390 px 均无水平溢出，10 张卡片，0 重复宽×高组合；时间线按 ArrowRight 选中 1843 并更新面板。
- `npm run check` 67/67、`npm run test` 9/9、`npm run build` 输出 `dist/examples/editorial/index.html`。

证据：`qa/visual/editorial/audit.json`、`qa/visual/editorial/desktop-full.png`、`qa/visual/editorial/desktop-hero.png`、`qa/visual/editorial/desktop-mid.png`、`qa/visual/editorial/desktop-footer.png`、`qa/visual/editorial/desktop-timeline.png`、`qa/visual/editorial/mobile-full.png`、`qa/visual/editorial/mobile-timeline.png`，以及联系表 `qa/visual/editorial/contact-desktop.jpg`、`contact-full.jpg`、`contact-mobile.jpg`。

## 未运行 / 限制

| 项目 | 状态 |
| --- | --- |
| Firefox / Safari 渲染 | NOT RUN |
| 双屏投影与演讲者窗口完整流程 | NOT RUN（窗口与 BroadcastChannel 已接线，页面可加载） |
| 自动化重叠/遮挡检测 | NOT RUN — 重叠通过逐页截图与 contact sheet 人工检查 |
| 跨系统中文字体一致性 | CONDITIONAL — 拉丁字体随包；中文使用系统回退 |
| 真实 Chrome/Safari 打印对话框 | CONDITIONAL — 已验证 Playwright PDF；边距设置因浏览器而异 |
| 低端硬件性能 | NOT RUN — 没有节流 CPU 基准 |
| 屏幕阅读器实测 | NOT RUN — 键盘/焦点/ARIA 已审阅并有测试，未进行辅助技术会话 |

## 复跑

```bash
npm run check
npm run test
npm run qa
node scripts/check-assets.mjs --work examples/editorial
node scripts/audit-visual.mjs --url <dev-server>/examples/editorial/ --name editorial --require-manifest examples/editorial/assets.manifest.json
npm run build
```

证据：

- `qa/screenshots/<deck>/<nn>-<slide>.png`
- `qa/contact/<deck>.png`
- `qa/report.json`
- `qa/interactions.json`
- `qa/verdict.json`
