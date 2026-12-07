# 许可与致谢

## 项目许可

OpenSci Presentation 以 MIT License 发布，见 `LICENSE`。

子技能与参考文档属于本项目，除非文件另有说明，使用同一许可。

## 运行时依赖

| 包 | 版本 | 许可 | 用途 |
| --- | --- | --- | --- |
| `echarts` | 6.1.0 | Apache-2.0 | 三套案例的图表 |
| `three` | 0.187.0 | MIT | 3D 场景（机器人、产品封面） |
| `katex` | 0.16.47 | MIT | 数学公式 |
| `vite` | 8.4.1 | MIT | 构建与开发服务器 |
| `typescript` | 5.9.3 | Apache-2.0 | 类型检查 |
| `@playwright/test` | 1.65.2 | Apache-2.0 | 浏览器验收与测试 |

## 字体

所有随包分发的拉丁字体通过 Fontsource 安装，均为 SIL Open Font License 1.1。运行时自托管，不使用字体 CDN。

| 字体 | 包 | 许可 | 角色 |
| --- | --- | --- | --- |
| Fraunces | `@fontsource-variable/fraunces` | OFL-1.1 | 展示衬线（科研、产品） |
| Newsreader | `@fontsource-variable/newsreader` | OFL-1.1 | 阅读衬线 |
| Source Serif 4 | `@fontsource-variable/source-serif-4` | OFL-1.1 | 阅读衬线 / 正文 |
| Inter | `@fontsource-variable/inter` | OFL-1.1 | UI 无衬线 |
| Archivo | `@fontsource-variable/archivo` | OFL-1.1 | Grotesk / 压缩展示 |
| Space Grotesk | `@fontsource-variable/space-grotesk` | OFL-1.1 | 技术展示 |
| Caveat | `@fontsource-variable/caveat` | OFL-1.1 | 手写注释 |
| Comic Neue | `@fontsource/comic-neue` | OFL-1.1 | 人声 / 漫画声部 |
| IBM Plex Mono | `@fontsource/ibm-plex-mono` | OFL-1.1 | 数据、标签、代码 |

中文回退到操作系统提供的字体：PingFang SC、Songti SC、Hiragino Sans GB、Microsoft YaHei、Noto Sans/Serif CJK、Source Han Sans/Serif。**小赖字体（Xiaolai）、Chalkboard SE、Kaiti SC、STKaiti 仅作为可选系统回退被引用，不随仓库分发。** 是否存在取决于查看者的机器；没有它们，演示仍然可读。

数学使用 KaTeX 自带的 Computer Modern 字体（MIT）。

## 图片与截图

- `assets/previews/*.webp` 是项目自身案例的截图，由 `scripts/shots.mjs` 生成并为首页压缩。它们是项目产物，不是第三方图片。
- `references/style-atlas/assets/*.webp` 是**风格图谱的参考图**，来自 Wikimedia Commons，由 `scripts/fetch-style-atlas-assets.mjs` 限制为公有领域、CC0、CC BY 或 CC BY-SA。图片最长边压到 900 px 并转成 WebP。每个文件的标题、作者、许可与来源页记录在 `references/style-atlas/assets/manifest.json` 与 `references/style-atlas/assets/LICENSES.md`。这些图片是风格配方的研究参考，不属于三套标杆案例；MIT 许可不覆盖它们各自的许可。再分发本仓库时请保留署名与许可声明。
- `examples/editorial/assets/*.webp` 是编辑报告使用的 6 张公有领域 / CC0 / CC BY 档案图版，取自风格图谱参考素材，每张只使用一次。它们各自的许可继续适用，MIT 许可不覆盖。逐项的标题、作者、许可、来源页、哈希与评分记录在 `examples/editorial/assets.manifest.json`；更完整的来源台账见 `references/style-atlas/assets/LICENSES.md`。
- `qa/screenshots/` 是本地验收产物，已 git-ignore。
- 除上述风格图谱参考图外，不包含任何第三方图库照片、图标包、3D 模型或插画。

## 数据

三套标杆案例中的所有定量内容都是**合成 / 演示数据**，用于检验图表、交互与版式行为。每套案例与其 `data.ts` 都明确标注：

- 科研：沉积柱剖面与模型输出为合成数据；封面、数据图注与限制页均注明。
- 工程：ORCA-1 机器人、测试数字、时延预算与验证矩阵是设计场景，不是实测硬件。
- 产品：Aperture、知识图谱、市场规模、定价与竞争位置是虚构原型；市场与竞争数字明确标为假设 / 主观地图。

任何合成数值都不应被引用为科研结果或市场事实。

## 工具与先行工作

技能格式遵循 Claude Agent Skills 约定（`SKILL.md` + 支持文件）。设计方法借鉴编辑设计、瑞士国际主义、科学期刊、工程文档与产品编辑传统；没有复制任何专有模板或商业演示系统。

## 报告署名问题

如果你认为某个素材署名错误或授权不当，请提交 issue，附上文件路径与你认为适用的许可。我们会移除或替换该素材。
