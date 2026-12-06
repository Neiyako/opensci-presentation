/* Synthetic demo content for the Aperture pitch. No real market, customer or
   revenue data is used; every number is explicitly labelled as a demo estimate. */

export interface GraphNode {
  id: string;
  label: string;
  type: 'theory' | 'method' | 'data' | 'claim';
  x: number;
  y: number;
  detail: string;
  source: string;
}

export interface GraphEdge {
  from: string;
  to: string;
  kind: 'supports' | 'contradicts' | 'extends';
}

export const GRAPH_NODES: GraphNode[] = [
  { id: 'attention', label: '注意力机制', type: 'theory', x: 34, y: 12, detail: '把「看哪里」变成可学习的权重；本项目的解释框架。', source: 'NOTE 01' },
  { id: 'working', label: '工作记忆', type: 'theory', x: 11, y: 31, detail: '容量有限，外部结构可以降低保持负担。', source: 'NOTE 04' },
  { id: 'spatial', label: '空间记忆', type: 'theory', x: 86, y: 27, detail: '位置本身是检索线索；空间布局影响回忆。', source: 'NOTE 07' },
  { id: 'eye', label: '眼动实验', type: 'method', x: 19, y: 59, detail: '用注视时长与回看次数，推断理解卡点。', source: 'PAPER 12' },
  { id: 'recall', label: '延迟回忆', type: 'method', x: 61, y: 62, detail: '24 小时后的自由回忆，检验结构化阅读收益。', source: 'PAPER 18' },
  { id: 'cluster', label: '聚类分析', type: 'method', x: 84, y: 82, detail: '把共引文献聚成主题，暴露隐藏的论证簇。', source: 'PAPER 21' },
  { id: 'sample', label: '38 人样本', type: 'data', x: 9, y: 84, detail: '研究生与产品研究者混合样本；演示用合成数据。', source: 'DEMO SET' },
  { id: 'notes', label: '批注密度', type: 'data', x: 38, y: 85, detail: '每千字批注数；用于衡量主动加工。', source: 'DEMO SET' },
  { id: 'claim', label: '核心论点', type: 'claim', x: 50, y: 45, detail: '空间化关系视图能降低跨文献综合的认知成本。', source: 'SYNTHESIS' },
  { id: 'counter', label: '反例：熟悉度', type: 'claim', x: 71, y: 13, detail: '领域熟悉度可能解释大部分收益，需分层控制。', source: 'NOTE 11' },
];

export const GRAPH_EDGES: GraphEdge[] = [
  { from: 'attention', to: 'claim', kind: 'supports' },
  { from: 'working', to: 'claim', kind: 'supports' },
  { from: 'spatial', to: 'claim', kind: 'supports' },
  { from: 'eye', to: 'claim', kind: 'supports' },
  { from: 'recall', to: 'claim', kind: 'supports' },
  { from: 'cluster', to: 'claim', kind: 'supports' },
  { from: 'sample', to: 'eye', kind: 'supports' },
  { from: 'notes', to: 'recall', kind: 'supports' },
  { from: 'counter', to: 'claim', kind: 'contradicts' },
  { from: 'spatial', to: 'counter', kind: 'extends' },
];

export const MODES = [
  {
    id: 'read',
    name: 'READ / 阅读',
    title: '把批注留在原文里',
    body: '双栏阅读、划词批注、引用自动落到右侧证据栏；不离开页面就能看到它和谁有关。',
    meta: '3 种批注 · 2 条反向链接',
  },
  {
    id: 'map',
    name: 'MAP / 图谱',
    title: '让关系先于目录出现',
    body: '主题、方法、数据与论点在同一张图上；拖动、筛选、点击，沿边追踪论证。',
    meta: '40 篇文献 · 126 条关系',
  },
  {
    id: 'compose',
    name: 'COMPOSE / 综合',
    title: '从证据直接长出一页论证',
    body: '把节点拖进大纲，引用与反例自动跟随；每一句都能回到来源。',
    meta: '12 个节点 · 1 页草稿',
  },
] as const;

export const STEPS = [
  {
    id: 'capture',
    no: '01',
    name: '捕捉',
    title: '先收进来，不急着分类',
    body: '网页、PDF、摘录、手写卡片统一落到收件箱；保留来源与时间。',
    metric: '1 次拖入',
    cards: ['PDF / 论文', '网页摘录', '手写卡片'],
  },
  {
    id: 'connect',
    no: '02',
    name: '连接',
    title: '用关系代替文件夹',
    body: '系统建议共引、对立与延续关系；你只需要确认或删除。',
    metric: '3 类关系',
    cards: ['支持', '反驳', '延伸'],
  },
  {
    id: 'compose',
    no: '03',
    name: '组成',
    title: '让论证保持可回溯',
    body: '每个段落带着引用出生；反例不会被藏起来，而是被标出来。',
    metric: '100% 可回溯',
    cards: ['主张', '证据', '反例'],
  },
] as const;

export const MARKET = {
  research: {
    label: '研究团队',
    tam: 12.4,
    sam: 3.1,
    som: 0.18,
    note: '高校实验室、企业研究院、独立研究者。',
  },
  strategy: {
    label: '战略 / 咨询',
    tam: 9.8,
    sam: 2.4,
    som: 0.14,
    note: '需要快速综合大量材料的分析与战略团队。',
  },
  legal: {
    label: '法务 / 政策',
    tam: 7.2,
    sam: 1.9,
    som: 0.095,
    note: '判例、法规与政策文本的高密度阅读场景。',
  },
} as const;

export type MarketKey = keyof typeof MARKET;

export const PRICING = [
  { id: 'reader', name: 'Reader', monthly: 0, annual: 0, seats: '1 人', features: ['20 篇文献', '基础图谱', '本地导出'] },
  { id: 'studio', name: 'Studio', monthly: 18, annual: 15, seats: '每席位', features: ['无限文献', '全文图谱', '协作批注'] },
  { id: 'lab', name: 'Lab', monthly: 32, annual: 27, seats: '每席位', features: ['SSO / 审计', '私有部署', 'API 与引用导出'] },
] as const;

export const COMPETITORS = [
  { name: 'Aperture', x: 74, y: 72, us: true, note: '关系优先的综合工作台' },
  { name: 'Notion', x: 66, y: 44, us: false, note: '文档协作强，阅读关系弱' },
  { name: 'Obsidian', x: 38, y: 60, us: false, note: '本地图谱强，协作弱' },
  { name: 'Zotero', x: 52, y: 22, us: false, note: '文献管理强，综合弱' },
  { name: 'Miro', x: 24, y: 74, us: false, note: '白板自由，文献语义弱' },
] as const;

export const WORKFLOW = [
  { count: '40', unit: '篇', label: '输入文献', note: 'PDF、网页与摘录混合' },
  { count: '126', unit: '条', label: '抽取关系', note: '共引、对立、延续' },
  { count: '12', unit: '个', label: '形成主题', note: '人工确认后聚合' },
  { count: '1', unit: '页', label: '输出论证', note: '每句都带来源' },
] as const;
