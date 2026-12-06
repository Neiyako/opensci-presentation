/**
 * Demonstration data for the ORCA-1 engineering defense.
 * All performance values are design targets or simulation outputs, never real deployments.
 */

export const SIM_LABEL = 'SIMULATED / 设计目标与仿真';

export interface ArchNode {
  id: string;
  label: string;
  sub: string;
  layer: number;
  x: number;
  y: number;
  w: number;
  h: number;
  detail: {
    role: string;
    inputs: string;
    outputs: string;
    latency: string;
    failure: string;
  };
}

export const ARCH_LAYERS = ['感知层', '定位层', '决策层', '控制层', '执行层'];

export const ARCH_NODES: ArchNode[] = [
  {
    id: 'lidar',
    label: 'LiDAR',
    sub: '16 线 · 40 m · 10 Hz',
    layer: 0,
    x: 70,
    y: 42,
    w: 178,
    h: 52,
    detail: {
      role: '提供 360° 点云，用于定位、障碍检测与建图。',
      inputs: '环境反射 · 时间戳',
      outputs: '/points (10 Hz)',
      latency: '100 ms 帧周期',
      failure: '降级到视觉 + 超声，限速 0.5 m/s',
    },
  },
  {
    id: 'camera',
    label: 'RGB-D',
    sub: '640×480 · 30 Hz',
    layer: 0,
    x: 292,
    y: 42,
    w: 178,
    h: 52,
    detail: {
      role: '识别仪表、开关与人员，提供近场深度。',
      inputs: '可见光 + 深度',
      outputs: '/image, /depth (30 Hz)',
      latency: '33 ms 帧周期',
      failure: '失去识别能力，转入人工遥控',
    },
  },
  {
    id: 'imu',
    label: 'IMU',
    sub: '9 轴 · 200 Hz',
    layer: 0,
    x: 514,
    y: 42,
    w: 178,
    h: 52,
    detail: {
      role: '高频姿态与加速度，支持点云去畸变与短时航位推算。',
      inputs: '角速度 · 加速度 · 磁力',
      outputs: '/imu (200 Hz)',
      latency: '5 ms',
      failure: '定位漂移上升，触发安全停车',
    },
  },
  {
    id: 'ultrasonic',
    label: 'ULTRASONIC',
    sub: '3 路 · 0.2–3 m',
    layer: 0,
    x: 736,
    y: 42,
    w: 178,
    h: 52,
    detail: {
      role: '近距避障，弥补激光雷达近场盲区。',
      inputs: '声波回波',
      outputs: '/range (20 Hz)',
      latency: '50 ms',
      failure: '近场保护失效，限速 0.3 m/s',
    },
  },
  {
    id: 'slam',
    label: 'SLAM',
    sub: '点云配准 · 位姿图',
    layer: 1,
    x: 160,
    y: 150,
    w: 220,
    h: 52,
    detail: {
      role: '激光 SLAM：帧间配准、回环检测与位姿图优化。',
      inputs: '/points · /imu',
      outputs: '/pose · /map',
      latency: '35 ms',
      failure: '丢失定位 → 安全停并请求重定位',
    },
  },
  {
    id: 'fusion',
    label: 'SENSOR FUSION',
    sub: 'EKF · 时间同步',
    layer: 1,
    x: 460,
    y: 150,
    w: 220,
    h: 52,
    detail: {
      role: '融合激光、IMU 与轮速，输出连续位姿与速度。',
      inputs: '/pose · /imu · /wheel',
      outputs: '/odom (50 Hz)',
      latency: '8 ms',
      failure: '降级为轮速航位推算，置信度下降',
    },
  },
  {
    id: 'mission',
    label: 'MISSION',
    sub: '任务编排 · 状态机',
    layer: 2,
    x: 70,
    y: 258,
    w: 190,
    h: 52,
    detail: {
      role: '巡检任务编排、返航与充电状态机。',
      inputs: '任务文件 · 电池状态',
      outputs: '/goal · /mode',
      latency: '10 ms',
      failure: '原地安全停，保留遥控接管',
    },
  },
  {
    id: 'planner',
    label: 'PLANNER',
    sub: 'A* · 动态窗口',
    layer: 2,
    x: 330,
    y: 258,
    w: 220,
    h: 52,
    detail: {
      role: '全局路径 + 局部避障，输出速度指令。',
      inputs: '/map · /odom · /obstacles',
      outputs: '/cmd_vel',
      latency: '22 ms',
      failure: '退化为停障策略',
    },
  },
  {
    id: 'anomaly',
    label: 'ANOMALY',
    sub: '检测 · 分类 · 跟踪',
    layer: 2,
    x: 620,
    y: 258,
    w: 200,
    h: 52,
    detail: {
      role: '识别仪表读数、异物与人员闯入，输出事件。',
      inputs: '/image · /depth · /points',
      outputs: '/event · /bbox',
      latency: '60 ms',
      failure: '漏检率上升，任务转为人工复核',
    },
  },
  {
    id: 'motion',
    label: 'MOTION',
    sub: 'PID · 差速控制',
    layer: 3,
    x: 160,
    y: 366,
    w: 220,
    h: 52,
    detail: {
      role: '把速度指令转换为四轮差速控制量。',
      inputs: '/cmd_vel',
      outputs: 'PWM × 4',
      latency: '5 ms',
      failure: '单轮失效 → 降速并返航',
    },
  },
  {
    id: 'safety',
    label: 'SAFETY',
    sub: '看门狗 · 急停链',
    layer: 3,
    x: 460,
    y: 366,
    w: 220,
    h: 52,
    detail: {
      role: '独立安全链：心跳、急停、倾覆与超温保护。',
      inputs: '心跳 · 姿态 · 温度',
      outputs: '/estop',
      latency: '< 10 ms',
      failure: '失效即断电，默认安全态',
    },
  },
  {
    id: 'drive',
    label: 'DRIVE',
    sub: '4 × 250 W',
    layer: 4,
    x: 150,
    y: 474,
    w: 220,
    h: 52,
    detail: {
      role: '四轮独立驱动，差速转向。',
      inputs: 'PWM × 4 · /estop',
      outputs: '轮速 · 里程计',
      latency: '2 ms',
      failure: '单轮锁死 → 低速拖行返航',
    },
  },
  {
    id: 'payload',
    label: 'PAYLOAD',
    sub: '云台 · 补光 · 声光',
    layer: 4,
    x: 460,
    y: 474,
    w: 220,
    h: 52,
    detail: {
      role: '云台、补光与声光告警，完成现场交互。',
      inputs: '/event · /mode',
      outputs: '云台角度 · 告警',
      latency: '15 ms',
      failure: '保持当前位置，任务继续',
    },
  },
];

export const ARCH_EDGES: Array<{ from: string; to: string; kind: 'data' | 'control' }> = [
  { from: 'lidar', to: 'slam', kind: 'data' },
  { from: 'imu', to: 'slam', kind: 'data' },
  { from: 'imu', to: 'fusion', kind: 'data' },
  { from: 'slam', to: 'fusion', kind: 'data' },
  { from: 'camera', to: 'anomaly', kind: 'data' },
  { from: 'lidar', to: 'planner', kind: 'data' },
  { from: 'ultrasonic', to: 'safety', kind: 'data' },
  { from: 'fusion', to: 'planner', kind: 'data' },
  { from: 'fusion', to: 'mission', kind: 'data' },
  { from: 'mission', to: 'planner', kind: 'control' },
  { from: 'planner', to: 'motion', kind: 'control' },
  { from: 'planner', to: 'safety', kind: 'control' },
  { from: 'anomaly', to: 'payload', kind: 'control' },
  { from: 'motion', to: 'drive', kind: 'control' },
  { from: 'safety', to: 'drive', kind: 'control' },
  { from: 'safety', to: 'payload', kind: 'control' },
];

export interface SensorInfo {
  id: string;
  name: string;
  spec: string;
  role: string;
  principle: string;
  metric: string;
  metricUnit: string;
}

export const SENSORS: SensorInfo[] = [
  {
    id: 'lidar',
    name: '16 线激光雷达',
    spec: '40 m · 10 Hz · 360°',
    role: '主导航与建图',
    principle: '飞行时间测距：发射脉冲并测量回波延迟，旋转扫描形成点云。',
    metric: '±3',
    metricUnit: 'cm 定位误差（仿真）',
  },
  {
    id: 'camera',
    name: 'RGB-D 相机',
    spec: '640×480 · 30 Hz · 90°',
    role: '目标识别与近场避障',
    principle: '结构光/ToF 深度 + 可见光图像，用于检测仪表与人员。',
    metric: '0.93',
    metricUnit: '10 m 内召回率（仿真）',
  },
  {
    id: 'imu',
    name: '9 轴 IMU',
    spec: '200 Hz · 角速度/加速度/磁力',
    role: '姿态与短时航位推算',
    principle: 'MEMS 惯性测量，积分得到姿态变化，辅助点云去畸变。',
    metric: '0.08',
    metricUnit: '° 姿态漂移 / 分钟（仿真）',
  },
  {
    id: 'ultrasonic',
    name: '超声阵列',
    spec: '3 路 · 0.2–3 m · 20 Hz',
    role: '近距安全冗余',
    principle: '声波回波测距，覆盖激光雷达近场盲区。',
    metric: '0.2',
    metricUnit: 'm 最小探测距离',
  },
];

export interface TestRow {
  id: string;
  scenario: string;
  target: string;
  result: string;
  status: '通过' | '有条件通过' | '未通过';
}

export const TESTS: TestRow[] = [
  { id: 'T01', scenario: '直线通道巡检', target: '±3 cm 定位', result: '±2.1 cm', status: '通过' },
  { id: 'T02', scenario: '90° 转角通过', target: '≤ 2 次修正', result: '1 次修正', status: '通过' },
  { id: 'T03', scenario: '动态人员闯入', target: '≤ 0.5 m 停车距离', result: '0.42 m', status: '通过' },
  { id: 'T04', scenario: '强反光金属面', target: '召回 ≥ 0.85', result: '0.78', status: '有条件通过' },
  { id: 'T05', scenario: '暴雨模拟', target: '可安全返航', result: '需降速至 0.3 m/s', status: '有条件通过' },
  { id: 'T06', scenario: '48 h 连续运行', target: '无热失控', result: '第 39 h 降频', status: '未通过' },
];

export const RECALL_BY_RANGE = [
  { range: 5, recall: 0.99 },
  { range: 10, recall: 0.96 },
  { range: 15, recall: 0.93 },
  { range: 20, recall: 0.88 },
  { range: 25, recall: 0.81 },
  { range: 30, recall: 0.71 },
];

export const LOCALIZATION_ERROR = [
  { env: '室内', rmse: 0.08 },
  { env: '通道', rmse: 0.12 },
  { env: '室外', rmse: 0.18 },
  { env: '强反光', rmse: 0.35 },
];

export const TIMING = [
  { id: 'sensor', label: '传感器', ms: 20, color: '#5fd4e8' },
  { id: 'perception', label: '感知', ms: 85, color: '#ffb454' },
  { id: 'planning', label: '规划', ms: 30, color: '#7ee0b8' },
  { id: 'control', label: '控制', ms: 10, color: '#6a9cff' },
  { id: 'actuation', label: '执行', ms: 25, color: '#ff6459' },
  { id: 'margin', label: '余量', ms: 30, color: '#46606b' },
];

export const FAILURES = [
  {
    mode: '激光雷达丢失',
    response: '视觉 + 超声降级，限速 0.5 m/s',
    recovery: '自动重连；失败则返航',
  },
  {
    mode: '通信中断 > 2 s',
    response: '原地安全停，保持制动',
    recovery: '心跳恢复后人工确认',
  },
  {
    mode: '电量 < 15%',
    response: '中止任务，自动返航',
    recovery: '到坞后充电并上报',
  },
  {
    mode: '计算单元过热',
    response: '降频至 60%，关闭非关键感知',
    recovery: '温度恢复后自动解除',
  },
];

export const ROADMAP = [
  {
    phase: 'PHASE 01',
    period: '2026 Q1',
    title: '原型冻结',
    body: '机械、电气与感知架构冻结；完成安全链评审。',
    state: 'done',
  },
  {
    phase: 'PHASE 02',
    period: '2026 Q3',
    title: '实验室验证',
    body: '通道、反光、人员闯入等 6 类场景回归。',
    state: 'current',
  },
  {
    phase: 'PHASE 03',
    period: '2027 Q1',
    title: '现场中试',
    body: '真实变电站非侵入式试运行，建立故障库。',
    state: 'next',
  },
  {
    phase: 'PHASE 04',
    period: '2027 Q4',
    title: '认证与小批量',
    body: '完成防护、电磁兼容与功能安全认证。',
    state: 'next',
  },
];
