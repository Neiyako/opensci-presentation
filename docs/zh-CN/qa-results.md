# 验收记录

最近一次完整运行：2026-12-09，覆盖发布收尾构建（双语首页、动效库、引擎采样器、SEO 文件、部署检查）。原始截图在 `qa/`（已 git-ignore）；JSON 判定与审计证据位于 `qa/deck-audit/`、`qa/perf/`、`qa/visual/` 与 `qa/release-audit/`。

## 判定

**PASS** — 附带下方限制。五套受审 deck 另带 `deck-audit` 的 `CONDITIONAL_PASS`，原因是不裁切的文本框软溢出（见「结构审计」）。

### 发布门禁（2026-12-09）

| 命令 | 结果 |
| --- | --- |
| `npm run check` | PASS — TypeScript、项目结构、17 项 SEO 检查、2 份素材清单、风格图谱完整性、ACQAS 自测 14/14 |
| `npm run test` | PASS — Playwright 24/24 |
| `npm run qa` | PASS — 6 套 deck、62 页、0 控制台错误、0 失败请求、0 内容溢出 |
| `npm run audit:assets` | PASS |
| `npm run build` | PASS — 静态产物在 `dist/` |
| `node scripts/check-links.mjs` | PASS — 13 个构建页面、407 个本地链接、10 个 sitemap URL、0 个开发主机 |

## 逐页 QA

| 案例 | 页数 | 控制台错误 | 失败请求 | 内容越出画布 | 文本被裁切 | 字体 |
| --- | --- | --- | --- | --- | --- | --- |
| 科研 | 11 | 0 | 0 | 0 | 0 | 已加载 |
| 工程 | 12 | 0 | 0 | 0 | 0 | 已加载 |
| 华东气候 | 10 | 0 | 0 | 0 | 0 | 已加载 |
| 产品 | 11 | 0 | 0 | 0 | 0 | 已加载 |
| 系统演示 | 10 | 0 | 0 | 0 | 0 | 已加载 |
| 信号 | 8 | 0 | 0 | 0 | 0 | 已加载 |

方法：Playwright Chromium，1600×900，`reducedMotion: 'reduce'`；通过演示 API 逐页切换，转场结束后截图。运行时检查所有文字、图片、图表、按钮与面板是否越过 1600×900 画布，以及所有 `overflow: hidden` 容器是否裁切内容。共 6 套 deck、62 页。

## 交互

`scripts/interact.mjs` 全部通过，`errors: []`：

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
| 系统演示 | 判定按钮 | `PASS`、`aria-pressed="true"` |
| 信号 | 采样率滑到 8 Hz | 状态「可重建」，读数 `fmax = 3 Hz · 奈奎斯特 6 Hz8.0 Hz` |
| 全部 | 总览打开 | 是 |
| 全部 | 备注打开 | 是 |

导航、分步（Space/Shift/End/Home）、黑屏、讲者备注、总览、演讲者同步、WebGL 回退、引擎采样器、英文首页与移动菜单由 Playwright 套件覆盖（**2026-12-09 通过 24 项**）。

## 结构审计

`npm run audit:deck`（需 dev server）截取五套 WebGL deck 的每一页，计算截图哈希、背景数量，并标记文本框溢出与零透明度内容。证据日期：2026-12-08–09。

- 五套均为 `CONDITIONAL_PASS`：0 重复截图、0 裁切文本、0 零透明度元素、0 控制台错误。
- 条件原因：不裁切的字框溢出——科研 44、工程 50、华东气候 18、信号 9、系统演示 2 条警告，通常只有几个像素的行盒外溢，出现在数字与大字号标题上。联系表复核未发现内容碰撞；警告保留在证据中，未被压制。

证据：`qa/deck-audit/<deck>.json`，逐页截图在 `qa/deck-audit/<deck>/`（已 git-ignore）。

## 性能

`npm run perf`（需 dev server）记录就绪时间、`go()` 延迟、FPS、WebGL 上下文、堆增量与移动端溢出。最近一次运行：Chromium 159 headless（darwin arm64）：

| 案例 | 判定 | 就绪 ms | 切换中位数 ms | FPS（参考） | WebGL 上下文 |
| --- | --- | --- | --- | --- | --- |
| 科研 | PASS | 340 | 715.3 | 60.4 | 3 |
| 工程 | PASS | 1235 | 781.8 | 60.0 | 12 |
| 系统演示 | PASS | 1261 | 775.9 | 39.6 | 12 |
| 信号 | PASS | 527 | 596.8 | 60.8 | 8 |
| 华东气候 | PASS | 272 | 818.7 | 38.0 | 0 |

五套均为 0 控制台错误、0 失败请求、0 px 移动端溢出。headless SwiftShader 下 FPS 仅作参考。完整表格与判定标准见 `references/presentation-engine/performance.md`。证据：`qa/perf/<deck>.json`、`qa/perf/summary.json`。

## 生产构建验收

构建产物由 `dist/` 在 `127.0.0.1:4173` 提供服务，全部公开路由在 1440×1000 与 390×844 下加载，`reducedMotion: 'reduce'`：

- 22 次「路由 × 视口」运行（11 条路由 × 2 视口），全部 HTTP 200。
- 0 控制台错误、0 页面异常、0 失败请求、0 水平溢出。
- 路由：`/`、`/en/`、`/gallery.html`、七个案例（`scientific`、`robotics`、`product`、`journal`、`signals`、`editorial`、`east-climate`）与 `/404.html`。
- 各页 title 唯一；构建共 13 个 HTML 文件（含 `presenter.html`），sitemap 列出 10 个可索引 URL。
- 截图：`qa/release-audit/prod/*.png`（桌面、移动、首页与动效库整页）。首页、英文首页、动效库、编辑报告、工程与气候案例截图已人工复核。

`404.html` 作为静态文件直接访问时返回 200；把未知路径映射到它是服务器配置的职责。nginx 改动在部署时应用（见发布报告）。

## SEO 与元数据

`npm run check` 内含 `scripts/check-seo.mjs`，在构建前校验源页面：

- 10 个可索引页面各有唯一 `<title>` 与 meta description、绝对 canonical、Open Graph/Twitter 卡片。
- `/` 与 `/en/` 互相声明 `hreflang`（`zh-CN`、`en`、`x-default`）。
- 两个首页有 JSON-LD `@graph`（Organization、WebSite、SoftwareApplication），动效库为 `CollectionPage`，每个案例为 `CreativeWork`。
- `public/` 与 `dist/` 含 `robots.txt`、`sitemap.xml`（10 个 canonical URL）、`manifest.webmanifest`、品牌 `404.html`、1200×630 OG 图与 favicon 套件。
- canonical 与资源属性均不指向开发主机；`scripts/check-links.mjs` 确认构建后 407 个本地链接可解析。

## 装饰性溢出

有 15 页的原始 `scrollHeight`/`scrollWidth` 大于 1600×900。这些是有意的装饰元素——超大章节数字、大圆环、越界色块——绘制到页面边缘之外，并被页面边界裁切。它们不是内容：诊断在这些页面上发现 **0 个越界元素**、**0 个被裁切文本框**，并已人工查看 contact sheet。

涉及：科研 cover、problem、system、methods、profile、mechanism、model、conclusions、repro；工程 architecture；产品 close；系统演示 cover、close；信号 cover、frequency。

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
- 首页、英文首页、动效库与全部案例加载期间 0 个外部请求、0 个控制台错误。
- 字体、预览图、图表与 3D bundle 全部本地。

## 首页

- `/` 与 `/en/` 采用编辑式首页：hero、案例索引、引擎采样器、技能、证据、开始与页脚。
- 动效采样器只在可见时启动，离屏暂停，提供暂停按钮与画质档位选择并显示状态；减少动态时加载静态帧。
- 两种语言页在 1440 与 390 px 下均无水平溢出；英文标题与手写标注有独立响应式规则。
- 旧的 `audit-visual` 首页报告早于本次改版，对当前设计记为 **NOT_RUN**；下方编辑报告审计仍然有效。
- 原先低对比度的 `PLATE 03 / PRODUCT` 标签已于 2026-12-08 修复（`src/landing/landing.css`，`#7a5310`，5.5:1）。

## 编辑报告审计

`examples/editorial/` 是 `report` 产物，与 deck 分开验收。

```bash
node scripts/check-assets.mjs --work examples/editorial
node scripts/audit-visual.mjs --url <dev-server>/examples/editorial/ --name editorial --require-manifest examples/editorial/assets.manifest.json
```

- `check-assets` — PASS：1 份清单、6 个条目、12 项检查（字段、文件、sha256、哈希/来源 URL/id 唯一、评分 ≥80 且相关度 ≥24、许可、每项唯一使用、6 处引用）。
- `audit-visual` — 在 1440×1000 与 390×844 下 PASS：11 种字体、3 套背景系统、5 套字色系统、10 张卡片、6 次图片使用、0 重复哈希/URL、0 水平溢出、0 控制台错误。
- 额外视口门禁：1440/1100/720/390 px 均无水平溢出，10 张卡片，0 重复宽×高组合；时间线按 ArrowRight 选中 1843 并更新面板。
- `npm run build` 输出 `dist/examples/editorial/index.html`。

证据：`qa/visual/editorial/audit.json`、桌面/移动截图与联系表位于 `qa/visual/editorial/`。

## ACQAS 证据

`acqas selftest` 通过 14/14。压测 harness 为科研、工程与华东气候重建 brief 并送入 ACQAS 门禁：

| 作品 | 结构审计 | 动效 | 交互 / 讲者 / 分步 | 性能 | 门禁 |
| --- | --- | --- | --- | --- | --- |
| 科研 | CONDITIONAL_PASS，11 页，0 裁切，0 重复 | PASS，idle/step/interaction 差分，暂停 + 减少动态 | 28 / 5 / 13 项 PASS（12 次键盘激活） | PASS，3 个 WebGL 上下文 | PASSED WITH LIMITATIONS |
| 工程 | CONDITIONAL_PASS，12 页，0 裁切，0 重复 | PASS，环境 + 暂停 + 销毁 | 49 项：47 PASS、2 CONDITIONAL_PASS（默认态控件）/ 5 / 13 PASS | PASS，12 个 WebGL 上下文 | BLOCKED（R003） |
| 华东气候 | CONDITIONAL_PASS，10 页，8/8 字体，33 卡片，0 重复 | PASS，CSS 漂移绑定到 `[data-motion="off"]` 后通过 | 2 项：1 PASS、1 NOT_APPLICABLE（未承诺数据控件）/ 5 / 16 PASS | PASS，0 WebGL | PASSED WITH LIMITATIONS |

清单标记为 `simulated-pressure-test`，位于 `qa/acqas/pressure-test/`。工程案例因 R003 的 3D 感知/SLAM/规划要求未满足（Canvas2D）而 **BLOCKED**；harness 保留要求，不改写。未闭合的审计差距记录在 `references/acqas/audit-2026-12.md`，不计入 PASS。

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
| 部署后的线上域名验收 | 单独记录在发布报告中，不计入本地 PASS |
| 外部链接可用性 | NOT RUN — 门禁只校验本地链接完整性，不轮询第三方 URL |

## 复跑

```bash
npm run check
npm run test
npm run qa
npm run audit:deck
npm run perf
node scripts/check-assets.mjs --work examples/editorial
node scripts/audit-visual.mjs --url <dev-server>/examples/editorial/ --name editorial --require-manifest examples/editorial/assets.manifest.json
npm run build
node scripts/check-links.mjs
```

证据：

- `qa/screenshots/<deck>/<nn>-<slide>.png`
- `qa/contact/<deck>.png`
- `qa/report.json`
- `qa/interactions.json`
- `qa/verdict.json`
- `qa/deck-audit/<deck>.json`
- `qa/perf/<deck>.json`
- `qa/visual/editorial/audit.json`
- `qa/release-audit/prod/*.png`
