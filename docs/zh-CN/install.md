# 安装与部署

## 环境要求

- Node.js 20+（推荐 22 LTS）
- npm 10+
- 现代浏览器（Chromium / Firefox / Safari）
- 视觉验收需要 Playwright Chromium：`npx playwright install chromium`

不需要账号、API key、数据库或任何网络服务。

## 本地开发

```bash
npm install
npm run dev
```

打开 `http://127.0.0.1:5173`。首页列出七个入口：

- `/examples/scientific/` — 科研汇报
- `/examples/robotics/` — 工程答辩
- `/examples/product/` — 产品叙事
- `/examples/journal/` — 系统演示
- `/examples/signals/` — 概念教学演示
- `/examples/editorial/` — 可滚动视觉论文
- `/examples/east-climate/` — 气候数据案例

英文首页在 `/en/`，动效库在 `/gallery.html`。

## 安装为 Agent Skill

仓库本身就是合法的 Agent Skill：根目录 `SKILL.md`，子技能在 `skills/<name>/SKILL.md`，参考库在 `references/`。

```bash
npm run install:skills
```

默认目标：

```
${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}/opensci-presentation
```

安装脚本会复制 `SKILL.md`、`skills/`、`references/` 与 `LICENSE`。目标已存在时默认拒绝覆盖，需要显式加 `--force`：

```bash
npm run install:skills -- --force
```

只预览、不写入：

```bash
npm run install:skills -- --dry-run
```

安装后重启 Agent 会话。其他兼容 Agent Skills 的环境可以把同样四个路径复制到自己的技能目录。

## 构建

```bash
npm run build
```

先执行 TypeScript 检查，再由 Vite 构建；输出到 `dist/`，资源使用相对路径。

## 离线服务

任意静态服务器都可以。仓库自带一个：

```bash
npm run serve
```

它在 `http://127.0.0.1:4173` 提供 `dist/`。要证明离线可用：先构建，断开网络，再打开页面；字体、图表与 3D 资源都在本地。也可以把 `dist/` 拷进 U 盘，在没有网络的笔记本上直接服务。构建产物同时包含 `docs/`、`skills/`、`references/`、`SKILL.md` 与 README，离线包自带文档，也能直接作为技能安装。

## 验收命令

```bash
npm run check     # 类型检查 + 技能 frontmatter/目录/参考库数量/占位符检查
npm run test      # Playwright 冒烟测试
npm run qa        # 逐页截图 + 交互断言 + PASS/FAIL 判定
npm run verify    # check + test + build
```

`npm run qa` 在 5173 没有服务时会自动启动 Vite。复用已有服务器：

```bash
BASE_URL=http://127.0.0.1:8080 QA_SERVER=external npm run qa
```

证据写入 `qa/`（已 git-ignore）：逐页 PNG、`report.json`、`interactions.json`、`verdict.json`。

## 打印 / PDF

给任意案例 URL 加 `?print=1`：

```
http://127.0.0.1:4173/examples/scientific/?print=1
```

每一页按 16:9 独立渲染，使用浏览器打印对话框「另存为 PDF」。输出是浏览器打印结果，不是独立的 PDF 排版库；3D 与动画不会进入打印版。

## 排错

**端口被占用** — 开发服务器默认 5173；QA 与测试使用 `--strictPort`。停掉占用进程，或修改 `QA_PORT`。

**缺少 Playwright 浏览器** — 执行 `npx playwright install chromium`。

**换一台电脑后中文字体不同** — 拉丁字体随包分发；中文回退到系统字体（PingFang SC、Songti SC、Noto Serif CJK、Microsoft YaHei）。目标机器没有高质量中文字体时，请安装思源字体。

**3D 页空白** — 检查 WebGL。案例在 WebGL 不可用时会显示静态回退，其余页面不受影响。

**打印被裁切** — 使用 `?print=1` 视图，不要直接打印交互画布；页边距设为「无」，并开启「背景图形」。
