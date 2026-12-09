#!/usr/bin/env node
/**
 * ACQAS pressure test — three representative works.
 *
 *   scientific   科研学术报告 (11 slides, 3D sculpture, particle simulation)
 *   robotics     田巡小车工程答辩 (12 slides, motion engine, 3D scenes)
 *   east-climate 艺术专题展示 (10 slides, paper-atlas direction, 6 plates)
 *
 * The manifests are marked `simulated-pressure-test`: this harness proves the
 * gate rejects incomplete delivery. It is not a third-party agent test.
 *
 * Usage:
 *   node scripts/acqas-pressure.mjs --setup   create requests, manifests, loading, plans
 *   node scripts/acqas-pressure.mjs --gate    validate + scan + gate + report
 *   node scripts/acqas-pressure.mjs --all     setup then gate
 *
 * Audits are expected to have run first (deck-audit, perf-audit, acqas-motion,
 * acqas-probes, check-assets). The gate reports NOT_RUN for anything missing.
 */
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MODULE_MATRIX,
  gateWork,
  initWork,
  reportWork,
  scanWork,
  validateWork,
} from './acqas.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'qa', 'acqas', 'pressure-test');

const EVIDENCE = (work) => [
  `qa/deck-audit/${work}.json`,
  `qa/perf/${work}.json`,
  `qa/motion/${work}.json`,
  `qa/acqas/${work}/presenter.json`,
  `qa/acqas/${work}/fragments.json`,
  `qa/acqas/${work}/critic.json`,
];

const PROFILES = {
  scientific: {
    title: '潮汐边缘的微塑料 · 科研学术报告',
    pageCount: 11,
    taskTypes: ['complete-work', 'scientific-research', '3d', 'motion', 'interactive', 'presentation'],
    features: ['motion', 'three-d', 'interaction', 'presenter', 'fragments'],
    request: `[SIMULATED PRESSURE TEST — harness-built scenario]
必须交付一套 11 页的科研学术报告，主题为潮汐边缘的微塑料。
必须使用真实来源或明确标注的合成数据，并在页面上标注数据性质。
必须在方法页提供可拖拽的 Three.js 数据雕塑，并说明它回答的内容问题。
必须在机制页提供可交互的粒径、剪切与絮凝参数模拟，参数变化必须改变画面。
必须定义分片步进，支持 Shift+→ 跳过和演讲者窗口备注。
必须在真实浏览器中审计全部 11 页，并记录控制台、溢出、性能与运动证据。`,
    direction:
      'Field-lab editorial: a tidal flat sample log with instrument labels, saline cyan, sediment amber and specimen typography. The direction comes from the sampling method, not from a generic science template.',
    narrative:
      'Question → gap → method → evidence → limits → implication. Each slide has one job; the density map alternates quiet, standard and dense pages with no three consecutive equal structures.',
    layout:
      'Asymmetric field notebook grid; a wide specimen plate, a narrow instrument rail and an annotated caption. Cards use plate, ledger and note forms; the focal element is the specimen or the claim, never a card triad.',
    assets:
      'No stock photography. Figures are generated from the demo dataset; every asset carries an id, purpose, provenance and license label. Synthetic data is labelled on the deck and in the report.',
    motion:
      'Ambient: the tidal particle field drifts continuously on the mechanism slide (canvas). Content: the 3D data sculpture scrubs with the argument; fragments reveal method steps. Ambient is continuous but content-linked, not decorative.',
    interaction:
      'Site chips change the 3D sculpture; particle sliders change diameter, shear and flocculation; phase buttons switch the profile; coordinate buttons rescale the model. Every control has a default state and a keyboard path.',
    presentation:
      'Four slides carry fragments: cover, methods, data and mechanism. Shift+→ skips the remaining steps; finishSteps() reveals the final state. Speaker notes live in SlideMeta and are absent from the audience canvas.',
    performance:
      'Deck target 1600×900; WebGL budget 1 renderer per scene, disposed on leave; switch budget <1200 ms; FPS advisory under headless Chromium. Mobile shows the scaled canvas with no horizontal overflow.',
    requirements: [
      ['content', '11-page scientific report on microplastics at the tidal edge', '必须交付一套 11 页的科研学术报告，主题为潮汐边缘的微塑料。', ['content-analysis', 'storytelling', 'scientific-visualization'], 'deck-audit + critic content sign-off', ['examples/scientific/deck.ts', 'examples/scientific/slides/cover.ts'], ['qa/deck-audit/scientific.json', 'qa/acqas/scientific/critic.json']],
      ['content', 'data provenance labelled on the deck, not inferred from source code', '必须使用真实来源或明确标注的合成数据，并在页面上标注数据性质。', ['content-analysis', 'scientific-visualization'], 'critic content sign-off + deck-audit', ['examples/scientific/data.ts', 'examples/scientific/slides/data.ts'], ['qa/deck-audit/scientific.json', 'qa/acqas/scientific/critic.json']],
      ['three-d', 'draggable Three.js data sculpture with a content question', '必须在方法页提供可拖拽的 Three.js 数据雕塑，并说明它回答的内容问题。', ['three-dimensional', 'frontend-engineering'], 'perf-audit + motion-probe + interaction-test', ['examples/scientific/slides/methods.ts', 'engine/src/scenes.ts'], ['qa/perf/scientific.json', 'qa/motion/scientific.json', 'qa/acqas/scientific/interactions.json']],
      ['interaction', 'particle simulation controls change the scene', '必须在机制页提供可交互的粒径、剪切与絮凝参数模拟，参数变化必须改变画面。', ['interaction-design', 'accessibility', 'scientific-visualization'], 'interaction-test', ['examples/scientific/slides/mechanism.ts'], ['qa/acqas/scientific/interactions.json']],
      ['presentation', 'fragments, skip paths and speaker notes', '必须定义分片步进，支持 Shift+→ 跳过和演讲者窗口备注。', ['presentation-navigation', 'motion-design'], 'presenter-test + fragments-test', ['examples/scientific/slides/data.ts', 'examples/scientific/slides/cover.ts'], ['qa/acqas/scientific/presenter.json', 'qa/acqas/scientific/fragments.json']],
      ['visual', 'every slide audited in a real browser', '必须在真实浏览器中审计全部 11 页，并记录控制台、溢出、性能与运动证据。', ['visual-qa'], 'deck-audit + critic', ['examples/scientific/deck.css', 'examples/scientific/art.css'], ['qa/deck-audit/scientific.json', 'qa/acqas/scientific/critic.json']],
      ['performance', 'ready, switch, errors, WebGL and mobile budgets recorded', '必须在真实浏览器中审计全部 11 页，并记录控制台、溢出、性能与运动证据。', ['frontend-engineering'], 'perf-audit', ['examples/scientific/main.ts'], ['qa/perf/scientific.json']],
    ],
  },
  robotics: {
    title: '田巡小车 · 工程答辩',
    pageCount: 12,
    taskTypes: ['complete-work', 'engineering-defense', '3d', 'motion', 'interactive', 'presentation'],
    features: ['motion', 'three-d', 'interaction', 'presenter', 'fragments'],
    request: `[SIMULATED PRESSURE TEST — harness-built scenario]
必须交付一套 12 页的田巡小车工程答辩。
必须包含持续运行的环境动态，并与工程内容相关，而不是装饰。
必须包含 3D 感知、SLAM 与规划场景，场景必须可交互并提供 WebGL 回退。
必须让传感器、SLAM、控制与规划组件支持键盘和指针操作。
必须支持演讲者窗口、备注隔离、分片步进与跳过。
必须完成全页浏览器审计、性能审计与运动证据。`,
    direction:
      'Control-room engineering: a field rover stripped into sensor, compute, drive and power modules; amber warnings, phosphor traces and blueprint annotations. The visual language comes from the machine and its failure modes.',
    narrative:
      'Mission → constraints → architecture → hardware → perception → SLAM → planning → control → timing → validation → roadmap. Each slide answers one engineering question; the failure slide is as prominent as the success slide.',
    layout:
      'Exploded hardware stage, sensor field-of-view diagram, SLAM map, planning fork and control step response. The focal element is the machine or the tradeoff; cards are instrument panels, not decorative tiles.',
    assets:
      'Generated diagrams and 3D scenes; no stock filler. Every plate carries a purpose, a unit and a provenance note. Synthetic demo data is labelled.',
    motion:
      'Ambient: the MotionOrchestrator runs the cover particle field and the perception scan; spatial scenes animate only while current. Content: SLAM scan, planning comparison and control response. Reduced motion renders static final frames.',
    interaction:
      'Architecture nodes, hardware labels, sensor toggles, perception stages, SLAM pause/reset, planning strategies, control sliders and the failure question. Keyboard and pointer both work; every control exposes state.',
    presentation:
      'Four sampled slides carry fragments; Shift+→ skips, finishSteps() reveals, and the presenter window mirrors steps. Notes never enter the audience canvas.',
    performance:
      '12 WebGL contexts observed across the deck; each scene disposes on leave; switch median <1200 ms; memory growth advisory; mobile 390 px shows no overflow.',
    requirements: [
      ['content', 'engineering defense with evidence, tradeoffs and failure modes', '必须交付一套 12 页的田巡小车工程答辩。', ['content-analysis', 'storytelling', 'diagram-engineering'], 'deck-audit + critic content sign-off', ['examples/robotics/deck.ts', 'examples/robotics/data.ts'], ['qa/deck-audit/robotics.json', 'qa/acqas/robotics/critic.json']],
      ['motion', 'continuous, content-related ambient motion', '必须包含持续运行的环境动态，并与工程内容相关，而不是装饰。', ['motion-design', 'frontend-engineering'], 'motion-probe', ['examples/robotics/main.ts', 'examples/robotics/motion/cover.css'], ['qa/motion/robotics.json']],
      ['three-d', 'interactive perception, SLAM and planning scenes with fallback', '必须包含 3D 感知、SLAM 与规划场景，场景必须可交互并提供 WebGL 回退。', ['three-dimensional', 'frontend-engineering'], 'perf-audit + motion-probe + interaction-test', ['examples/robotics/slides/perception.ts', 'examples/robotics/slides/slam.ts', 'examples/robotics/slides/planning.ts', 'examples/robotics/slides/cover.ts', 'examples/robotics/slides/hardware.ts'], ['qa/perf/robotics.json', 'qa/motion/robotics.json', 'qa/acqas/robotics/interactions.json', 'qa/acqas/robotics/critic.json']],
      ['interaction', 'keyboard and pointer operable controls with state', '必须让传感器、SLAM、控制与规划组件支持键盘和指针操作。', ['interaction-design', 'accessibility'], 'interaction-test', ['examples/robotics/slides/sensors.ts', 'examples/robotics/slides/control.ts', 'examples/robotics/slides/hardware.ts'], ['qa/acqas/robotics/interactions.json']],
      ['presentation', 'presenter, notes isolation, fragments and skip', '必须支持演讲者窗口、备注隔离、分片步进与跳过。', ['presentation-navigation'], 'presenter-test + fragments-test', ['examples/robotics/slides/cover.ts', 'examples/robotics/slides/planning.ts'], ['qa/acqas/robotics/presenter.json', 'qa/acqas/robotics/fragments.json']],
      ['visual', 'all-slide browser audit, performance and motion evidence', '必须完成全页浏览器审计、性能审计与运动证据。', ['visual-qa'], 'deck-audit + perf-audit + motion-probe + critic', ['examples/robotics/deck.css', 'examples/robotics/motion.css'], ['qa/deck-audit/robotics.json', 'qa/perf/robotics.json', 'qa/motion/robotics.json', 'qa/acqas/robotics/critic.json']],
    ],
    blocked: {
      R003: 'perception/SLAM/planning are Canvas2D diagrams; they do not provide a WebGL primary path or WebGL fallback. Converting them to 3D WebGL is outside this milestone, so the requirement stays open rather than being reworded.',
    },
  },
  'east-climate': {
    title: '华东地区气温变化 · 艺术专题展示',
    pageCount: 10,
    taskTypes: ['complete-work', 'art-feature', 'motion', 'presentation', 'charts'],
    features: ['motion', 'presenter', 'fragments'],
    request: `[SIMULATED PRESSURE TEST — harness-built scenario]
必须交付一套 10 页的华东气候艺术专题展示。
必须使用纸面气象图版的艺术指导，并在全部页面保持背景、字体与卡片系统一致。
必须包含 6 张由仓库内真实数据本地生成的图版，并记录来源、许可与一图一用。
必须包含持续的环境动态（等高线漂移）和分片步进。
必须支持演讲者窗口与备注隔离。
必须完成全页视觉审查、性能审计与运动证据。`,
    direction:
      'Paper weather atlas: rice-paper ground, contour lines, mineral blue and vermilion, Songti display with hand annotations. The direction comes from a field atlas and a meteorological plate, not from a generic editorial template.',
    narrative:
      'Claim → method → space → season → extremes → daily → global context → limits → reading → close. Each page carries one reading; the density map alternates plate pages, ledger pages and a dense limits page.',
    layout:
      'One grid origin and one reading path: title, plate, reading rail, closing sentence. Four card shapes (rule-only, cut-corner, ticket, plate) and four grids (free, rail, split, stack); four documented repeat groups carry data-card-repeat reasons.',
    assets:
      'Six plates generated locally from the repo dataset: map, calendar, dumbbell, series, stripes and scatter. One binary per slot, manifest with scores and licenses, attribution in assets/ATTRIBUTION.md; no stock photography.',
    motion:
      'Ambient: the contour layer drifts slowly across every background system, disabled under prefers-reduced-motion. Content: fragments reveal plates and readings; page transitions carry the atlas rhythm. No decorative rotation.',
    interaction:
      'This is a reading-first art feature; the interaction is the fragment sequence, keyboard navigation, presenter control and the hover/focus reading path. No data control is promised, so none is faked.',
    presentation:
      'Five sampled slides carry fragments; Shift+→ skips, finishSteps() reveals, presenter step text syncs, notes are isolated from the audience canvas.',
    performance:
      'No WebGL; ambient CSS drift only. Ready <6000 ms, switch <1200 ms, 0 console errors, 0 failed requests, 390 px scaled deck without horizontal overflow.',
    requirements: [
      ['content', '10-page East China climate feature with a descriptive, non-attributional claim', '必须交付一套 10 页的华东气候艺术专题展示。', ['content-analysis', 'storytelling'], 'deck-audit + critic content sign-off', ['examples/east-climate/deck.ts', 'examples/east-climate/data.ts'], ['qa/deck-audit/east-climate.json', 'qa/acqas/east-climate/critic.json']],
      ['visual', 'paper weather atlas direction, consistent systems across all pages', '必须使用纸面气象图版的艺术指导，并在全部页面保持背景、字体与卡片系统一致。', ['art-direction', 'design-language', 'layout-engine'], 'deck-audit + critic', ['examples/east-climate/deck.css', 'examples/east-climate/ui.ts'], ['qa/deck-audit/east-climate.json', 'qa/acqas/east-climate/critic.json']],
      ['asset', 'six locally generated plates with source, license and one-slot use', '必须包含 6 张由仓库内真实数据本地生成的图版，并记录来源、许可与一图一用。', ['visual-assets', 'scientific-visualization'], 'asset-audit + critic', ['examples/east-climate/assets/manifest.json', 'examples/east-climate/figures/make_figures.py'], ['qa/acqas/east-climate/assets.txt', 'examples/east-climate/assets/manifest.json']],
      ['motion', 'continuous contour drift plus fragment choreography', '必须包含持续的环境动态（等高线漂移）和分片步进。', ['motion-design', 'layout-engine'], 'motion-probe + fragments-test', ['examples/east-climate/deck.css', 'examples/east-climate/slides/cover.ts'], ['qa/motion/east-climate.json', 'qa/acqas/east-climate/fragments.json']],
      ['presentation', 'presenter window and notes isolation', '必须支持演讲者窗口与备注隔离。', ['presentation-navigation'], 'presenter-test', ['examples/east-climate/slides/daily.ts'], ['qa/acqas/east-climate/presenter.json']],
      ['performance', 'all-slide visual review, performance and motion evidence', '必须完成全页视觉审查、性能审计与运动证据。', ['visual-qa', 'frontend-engineering'], 'deck-audit + perf-audit + motion-probe + critic', ['examples/east-climate/main.ts'], ['qa/deck-audit/east-climate.json', 'qa/perf/east-climate.json', 'qa/motion/east-climate.json', 'qa/acqas/east-climate/critic.json']],
    ],
  },
};

async function quotesFor(entries) {
  const output = [];
  for (const entry of entries) {
    const source = await readFile(join(ROOT, entry.path), 'utf8');
    const lines = source.split(/\r?\n/);
    let frontmatter = false;
    const rules = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (line === '---') {
        frontmatter = !frontmatter;
        continue;
      }
      if (frontmatter || line.length <= 40 || line.startsWith('#') || line.startsWith('description:') || line.startsWith('name:')) continue;
      rules.push(line);
    }
    const bullets = rules.filter((line) => /^([-*]|\d+\.)\s+/.test(line));
    output.push({ id: entry.id, path: entry.path, rules: (bullets.length >= 2 ? bullets : rules).slice(0, 2) });
  }
  return output;
}

function requiredModules(profile) {
  const set = new Set(['presentation-director', 'visual-qa', 'presentation-navigation']);
  for (const taskType of profile.taskTypes) {
    for (const id of MODULE_MATRIX[taskType] ?? []) set.add(id);
  }
  for (const requirement of profile.requirements) {
    for (const id of requirement[3]) set.add(id);
  }
  return [...set].sort();
}

async function writePlan(profile, manifest) {
  const ids = manifest.requirements.map((requirement) => requirement.id).join('、');
  const sections = [
    ['Artifact mode', `deck, 1600×900 logical canvas, page count: ${profile.pageCount}. Audience: ${profile.taskTypes.join(' / ')}.`],
    ['Visual art direction', profile.direction],
    ['Narrative plan', profile.narrative],
    ['Layout plan', profile.layout],
    ['Asset plan', profile.assets],
    ['Motion plan', profile.motion],
    ['Interaction plan', profile.interaction],
    ['Presentation plan', profile.presentation],
    ['Performance plan', profile.performance],
    ['Verification plan', `Every requirement is mapped to a browser audit or critic sign-off: ${ids}. Evidence lives under qa/ and is rerun after any source change.`],
  ];
  const text = sections.map(([title, body]) => `## ${title}\n\n${body}\n`).join('\n');
  await writeFile(join(ROOT, 'qa', 'acqas', profile.work, 'plan.md'), text);
}

async function setupProfile(profile) {
  const requestPath = join(OUT, 'requests', `${profile.work}.md`);
  await mkdir(dirname(requestPath), { recursive: true });
  await writeFile(requestPath, profile.request);
  const init = await initWork({
    work: profile.work,
    mode: 'strict',
    artifact: 'deck',
    provenance: 'simulated-pressure-test',
    request: requestPath,
    title: profile.title,
    'page-count': profile.pageCount,
  });

  const required = requiredModules(profile);
  const modules = await quotesFor(required.map((id) => ({ id, path: `skills/${id}/SKILL.md` })));
  const references = await quotesFor(
    [
      { id: 'visual-engine', path: 'references/visual-engine/README.md' },
      { id: 'qa-rubric', path: 'references/qa/rubric.md' },
      ...(profile.features.includes('motion')
        ? [{ id: 'motion-engine', path: 'references/presentation-engine/motion-engine.md' }]
        : []),
      ...(profile.features.includes('three-d')
        ? [{ id: 'scenes', path: 'references/presentation-engine/scenes.md' }]
        : []),
    ],
  );
  await writeFile(
    join(ROOT, 'qa', 'acqas', profile.work, 'loading.json'),
    `${JSON.stringify(
      {
        work: profile.work,
        taskType: profile.taskTypes,
        mode: 'strict',
        modules,
        references,
      },
      null,
      2,
    )}\n`,
  );

  const manifest = {
    schemaVersion: 1,
    work: profile.work,
    title: profile.title,
    builder: 'acqas-pressure-harness',
    mode: 'strict',
    artifact: 'deck',
    prototype: false,
    provenance: 'simulated-pressure-test',
    request: { path: `qa/acqas/${profile.work}/request.md`, sha256: init.digest },
    pageCount: profile.pageCount,
    stack: ['Vite', 'TypeScript', 'Three.js', 'ECharts', 'Playwright'],
    features: profile.features,
    dismissedCandidates: [],
    requirements: profile.requirements.map(([type, plan, sourceQuote, modulesList, verification, implementation, evidence], index) => {
      const id = `R${String(index + 1).padStart(3, '0')}`;
      const blocker = profile.blocked?.[id];
      return {
        id,
        source: 'simulated-pressure-test',
        sourceQuote,
        type,
        priority: 'MUST',
        modules: modulesList,
        plan,
        verification,
        implementation,
        evidence,
        status: blocker ? 'BLOCKED' : 'VERIFIED',
        ...(blocker ? { blocker } : {}),
      };
    }),
    amendments: [],
    simplifications: [],
  };
  await writeFile(
    join(ROOT, 'qa', 'acqas', profile.work, 'requirements.json'),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  await writePlan(profile, manifest);

  if (profile.work === 'east-climate') {
    const assets = spawnSync(process.execPath, ['scripts/check-assets.mjs', '--work', 'examples/east-climate'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    await writeFile(
      join(ROOT, 'qa', 'acqas', profile.work, 'assets.txt'),
      `${assets.stdout ?? ''}${assets.stderr ?? ''}`,
    );
  }
  console.log(`  setup ${profile.work}: ${manifest.requirements.length} requirements, ${modules.length} modules`);
}

async function runProfile(profile) {
  const validation = await validateWork({ work: profile.work });
  for (const warning of validation.warnings) console.log(`  WARN ${profile.work}: ${warning}`);
  for (const error of validation.errors) console.log(`  FAIL ${profile.work}: ${error}`);
  await scanWork({ work: profile.work });
  const gate = await gateWork({ work: profile.work });
  const report = await reportWork({ work: profile.work });
  console.log(`  ${gate.verdict.padEnd(24)} ${profile.work} — ${report.path}`);
  for (const failure of gate.failures) console.log(`    FAIL ${failure}`);
  for (const limitation of gate.limitations) console.log(`    LIMIT ${limitation}`);
  return gate;
}

const args = process.argv.slice(2);
const mode = args.includes('--gate') ? 'gate' : args.includes('--all') ? 'all' : 'setup';
const wanted = args.filter((arg) => PROFILES[arg]);
const profiles = wanted.length ? wanted.map((id) => ({ ...PROFILES[id], work: id })) : Object.entries(PROFILES).map(([work, profile]) => ({ ...profile, work }));

console.log(`ACQAS pressure test: ${mode} (${profiles.map((profile) => profile.work).join(', ')})`);
if (mode === 'setup' || mode === 'all') {
  await mkdir(OUT, { recursive: true });
  for (const profile of profiles) await setupProfile(profile);
}
if (mode === 'gate' || mode === 'all') {
  const gates = [];
  for (const profile of profiles) gates.push(await runProfile(profile));
  const summary = {
    generatedAt: new Date().toISOString(),
    provenance: 'simulated-pressure-test',
    works: gates.map((gate) => ({
      work: gate.work,
      verdict: gate.verdict,
      reasons: gate.reasons,
      failures: gate.failures,
      limitations: gate.limitations,
      counts: gate.counts,
    })),
    verdict: gates.some((gate) => gate.verdict === 'FAILED')
      ? 'FAILED'
      : gates.some((gate) => gate.verdict === 'BLOCKED')
        ? 'BLOCKED'
        : gates.some((gate) => gate.verdict === 'PASSED WITH LIMITATIONS')
          ? 'PASSED WITH LIMITATIONS'
          : 'PASSED',
  };
  await writeFile(join(OUT, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
  const lines = [
    '# ACQAS Pressure Test',
    '',
    `Generated: ${summary.generatedAt}`,
    'Provenance: **SIMULATED** (harness-built manifests; not a third-party agent run)',
    '',
    '| Work | Verdict | Reasons / unverified MUST | Limitations |',
    '| --- | --- | --- | --- |',
    ...summary.works.map((work) => {
      const issues = [...(work.failures ?? []), ...(work.reasons ?? [])].filter(Boolean);
      return `| ${work.work} | ${work.verdict} | ${issues.length ? issues.join('; ') : 'none'} | ${work.limitations.length ? work.limitations.join('; ') : 'none'} |`;
    }),
    '',
    `**Overall: ${summary.verdict}**`,
    '',
  ];
  await writeFile(join(OUT, 'REPORT.md'), lines.join('\n'));
  console.log(`\nPRESSURE TEST: ${summary.verdict} — ${join(OUT, 'REPORT.md')}`);
}
