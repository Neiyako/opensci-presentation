# Motion Engine 验收报告

生成时间：2026-12-08T12:26:39.113Z
环境：headless chromium; GPU may be SwiftShader
结论：**PASS**

> NOT_RUN ≠ PASS。以下判定来自真实 Chromium 运行，而非组件自述。

## 检查项

| 检查 | 结论 | 证据 |
| --- | --- | --- |
| 快速连续翻页不卡死 | PASS | 10 次快速方向键后 index=7, animating=false, motion.total=2 |
| 翻页响应（中位） | PASS | 中位 859 ms（含转场与页面入场） |
| 循环切页后内存增长 | PASS | 15 次切页后 JS 堆增长 10.18 MB（headless，advisory） |
| 离场场景释放 | PASS | 非当前层残留 3D canvas: 0 |
| 每页 Primary Motion ≤ 1 | PASS | 采样 18 页，最大 primary ticker=1 |
| reduced-motion 生效 | PASS | reduced=true, ambient=0, 画面差异=0.0000, active=0 |
| Lite 档位降级 | PASS | tier=lite, ambient=0, canvases=1, fps=60 |
| Balanced 档位 | PASS | tier=balanced, ambient=1, active=4, fps=61, 画面差异=0.7190 |
| 全局动态开关 | PASS | 关闭后 active=0, 静止差异=0.0000, 恢复差异=0.9937 |
| 页面隐藏时暂停 | PASS | hidden 时 running=false，恢复后 running=true |
| Motion Gallery 组件库 | PASS | 15 个可运行 demo，play/pause/reset 控件 15/15/15，fps=61 |
| Gallery 参数与实现说明 | PASS | 可调参数 28 个，实现说明 15/15，SIMULATED 标记 3 |
| Gallery 暂停 / 恢复 | PASS | 暂停后差异=0.0000，恢复后差异=0.9938，状态=live |
| Gallery 视口内自动播放 | PASS | 进入视口后处于 LIVE 的卡片 6 个 |

## 视口 / FPS

| 视口 | 幻灯片 | FPS | 画面变化率 | 画布 | ticker |
| --- | --- | --- | --- | --- | --- |
| desktop-1440x900 | cover | 34 | 0.9941 | 2 | 5/5 |
| desktop-1440x900 | architecture | 60 | 0.7208 | 3 | 4/4 |
| desktop-1440x900 | slam | 44 | 0.994 | 2 | 2/2 |
| desktop-1440x900 | planning | 61 | 0.8278 | 2 | 2/2 |
| desktop-1440x900 | perception | 61 | 0.6338 | 2 | 2/2 |
| desktop-1440x900 | roadmap | 61 | 0.9939 | 2 | 3/3 |
| stage-1920x1080 | cover | 31 | 0.9937 | 2 | 5/5 |
| stage-1920x1080 | architecture | 41 | 0.7124 | 3 | 4/4 |
| stage-1920x1080 | slam | 44 | 0.9431 | 2 | 2/2 |
| stage-1920x1080 | planning | 53 | 0.8331 | 2 | 2/2 |
| stage-1920x1080 | perception | 58 | 0.6614 | 2 | 2/2 |
| stage-1920x1080 | roadmap | 42 | 0.9553 | 2 | 3/3 |
| mobile-390x844 | cover | 55 | 0.9928 | 2 | 5/5 |
| mobile-390x844 | architecture | 61 | 0.9925 | 3 | 4/4 |
| mobile-390x844 | slam | 44 | 0.9934 | 2 | 2/2 |
| mobile-390x844 | planning | 60 | 0.9928 | 2 | 2/2 |
| mobile-390x844 | perception | 60 | 0.9927 | 2 | 2/2 |
| mobile-390x844 | roadmap | 61 | 0.9923 | 2 | 3/3 |

## 内存与开关

- 内存：10.18 MB / 15 次切页（9.7 → 19.9 MB）
- 全局开关：关闭后差异 0.0000，恢复后差异 0.9937
- reduced-motion：ambient=0, 差异=0.0000
- Lite 档位：tier=lite, ambient=0, fps=60
- Balanced 档位：tier=balanced, ambient=1, fps=61, 差异=0.7190

## 未覆盖 / 限制

- headless Chromium 可能使用 SwiftShader，FPS 只作相对参考。
- 3D 交互的真实 GPU 帧率需在目标演示机复测。
- 截图对比基于 PNG 字节差异，用于判定“是否在动”，不用于视觉回归评分。
