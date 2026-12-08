import { readFileSync } from 'node:fs';

const report = readFileSync('qa/motion/REPORT.md', 'utf8');
const metrics = JSON.parse(readFileSync('qa/motion/metrics.json', 'utf8'));
const lines = report.split('\n');

const headerTime = lines.find((line) => line.startsWith('生成时间：'))?.slice('生成时间：'.length).trim();
const headerVerdict = lines.find((line) => line.startsWith('结论：'))?.replace('结论：', '').replaceAll('*', '').trim();

const checksStart = lines.findIndex((line) => line.trim() === '| 检查 | 结论 | 证据 |');
const reportChecks = [];
for (let i = checksStart + 2; i < lines.length; i += 1) {
  const line = lines[i];
  if (!line.startsWith('|')) break;
  const match = line.match(/^\| (.*?) \| (.*?) \| (.*) \|$/);
  if (!match) continue;
  reportChecks.push({
    name: match[1],
    status: match[2],
    detail: match[3].replaceAll('\\|', '|'),
  });
}

const checkMismatches = [];
const maxChecks = Math.max(reportChecks.length, metrics.checks.length);
for (let i = 0; i < maxChecks; i += 1) {
  const a = reportChecks[i];
  const b = metrics.checks[i];
  if (!a || !b || a.name !== b.name || a.status !== b.status || a.detail !== b.detail) {
    checkMismatches.push({ index: i, report: a ?? null, metrics: b ?? null });
  }
}

const viewStart = lines.findIndex((line) => line.trim() === '| 视口 | 幻灯片 | FPS | 画面变化率 | 画布 | ticker |');
const reportViewports = [];
for (let i = viewStart + 2; i < lines.length; i += 1) {
  const line = lines[i];
  if (!line.startsWith('|')) break;
  const match = line.match(/^\| (.*?) \| (.*?) \| (.*?) \| (.*?) \| (.*?) \| (.*?) \|$/);
  if (!match) continue;
  reportViewports.push({
    viewport: match[1],
    slide: match[2],
    fps: match[3],
    diff: match[4],
    canvases: match[5],
    tickers: match[6],
  });
}

const metricsViewports = metrics.viewports.flatMap((viewport) =>
  (viewport.slides ?? []).map((slide) =>
    slide.skipped
      ? { viewport: viewport.name, slide: slide.id, fps: '—', diff: '—', canvases: '—', tickers: 'skipped' }
      : {
          viewport: viewport.name,
          slide: slide.id,
          fps: String(slide.fps),
          diff: String(slide.diff),
          canvases: String(slide.state?.canvases ?? '—'),
          tickers: `${slide.stats?.active ?? '—'}/${slide.stats?.total ?? '—'}`,
        },
  ),
);

const viewportMismatches = [];
const maxViewports = Math.max(reportViewports.length, metricsViewports.length);
for (let i = 0; i < maxViewports; i += 1) {
  const a = reportViewports[i];
  const b = metricsViewports[i];
  if (!a || !b || JSON.stringify(a) !== JSON.stringify(b)) {
    viewportMismatches.push({ index: i, report: a ?? null, metrics: b ?? null });
  }
}

const memoryLine = lines.find((line) => line.startsWith('- 内存：'));
const expectedMemory = `- 内存：${metrics.memory.growthMB.toFixed(2)} MB / 15 次切页（${metrics.memory.beforeMB.toFixed(1)} → ${metrics.memory.afterMB.toFixed(1)} MB）`;
const switchLine = lines.find((line) => line.startsWith('- 全局开关：'));
const expectedSwitch = `- 全局开关：关闭后差异 ${metrics.motionSwitch.pausedDiff.toFixed(4)}，恢复后差异 ${metrics.motionSwitch.resumeDiff.toFixed(4)}`;
const reducedLine = lines.find((line) => line.startsWith('- reduced-motion：'));
const expectedReduced = `- reduced-motion：ambient=${metrics.reducedMotion.ambient}, 差异=${metrics.reducedMotion.diff.toFixed(4)}`;
const liteLine = lines.find((line) => line.startsWith('- Lite 档位：'));
const expectedLite = `- Lite 档位：tier=${metrics.lite.tier}, ambient=${metrics.lite.ambient}, fps=${metrics.lite.fps}`;
const balancedLine = lines.find((line) => line.startsWith('- Balanced 档位：'));
const expectedBalanced = `- Balanced 档位：tier=${metrics.balanced.tier}, ambient=${metrics.balanced.ambient}, fps=${metrics.balanced.fps}, 差异=${metrics.balanced.diff.toFixed(4)}`;

console.log(
  JSON.stringify(
    {
      headerTimeMatches: headerTime === metrics.generatedAt,
      headerTime,
      metricsGeneratedAt: metrics.generatedAt,
      headerVerdictMatches: headerVerdict === metrics.verdict,
      headerVerdict,
      metricsVerdict: metrics.verdict,
      reportChecks: reportChecks.length,
      metricsChecks: metrics.checks.length,
      checkMismatches,
      reportViewports: reportViewports.length,
      metricsViewports: metricsViewports.length,
      viewportMismatches,
      summaryLines: {
        memory: { report: memoryLine, expected: expectedMemory, match: memoryLine === expectedMemory },
        switch: { report: switchLine, expected: expectedSwitch, match: switchLine === expectedSwitch },
        reduced: { report: reducedLine, expected: expectedReduced, match: reducedLine === expectedReduced },
        lite: { report: liteLine, expected: expectedLite, match: liteLine === expectedLite },
        balanced: { report: balancedLine, expected: expectedBalanced, match: balancedLine === expectedBalanced },
      },
    },
    null,
    2,
  ),
);
