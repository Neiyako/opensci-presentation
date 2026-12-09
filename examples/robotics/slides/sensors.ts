import { h, svg } from '../../../engine/src';
import type { SlideMeta } from '../../../engine/src';
import { SENSORS } from '../data';
import type { SensorInfo } from '../data';
import { note, tag } from '../ui';

const COMPLEMENTS: Record<string, string> = {
  lidar: '近场盲区由超声补齐；垂直视场与语义由 RGB-D 补足。',
  camera: '激光雷达提供尺度，IMU 提供高频姿态；相机不单独承担避障。',
  imu: '与轮速里程计融合，抑制打滑与短时漂移。',
  ultrasonic: '激光雷达的近距补丁；在雨雾与强反光下更稳。',
};

export const sensors: SlideMeta = {
  id: 'sensors',
  chapter: '系统',
  title: '四类传感器，互相补盲',
  kind: '传感器视场',
  transition: 'push-left',
  notes:
    '本页约 110 秒。先讲“补盲”而不是“堆料”：激光雷达负责 360° 与定位，相机负责语义，IMU 负责高频姿态，超声负责近场。\n\n点击左侧开关可以隐藏某一类传感器的视场；右侧可以查看参数与原理。强调所有参数都是设计目标或仿真值。\n\n如果时间紧，只讲 LiDAR 与超声的互补关系：一个看得远，一个看得近。',
  factory: ({ root, reducedMotion }) => {
    let raf = 0;
    let angle = 38;
    let lidarOn = true;

    const lidarGroup = svg('g', { class: 'rb-fov__group rb-fov__group--lidar' });
    const cameraGroup = svg('g', { class: 'rb-fov__group rb-fov__group--camera' });
    const imuGroup = svg('g', { class: 'rb-fov__group rb-fov__group--imu' });
    const ultrasonicGroup = svg('g', { class: 'rb-fov__group rb-fov__group--ultrasonic' });

    const beam = svg('g', { class: 'rb-fov__beam' },
      svg('line', {
        x1: 280,
        y1: 263,
        x2: 280,
        y2: 70,
        stroke: '#5fd4e8',
        'stroke-width': '1.4',
        'stroke-dasharray': '3 4',
      }),
      svg('circle', { cx: 280, cy: 70, r: 3.5, fill: '#5fd4e8' }),
    );

    for (let ring = 1; ring <= 3; ring += 1) {
      lidarGroup.append(
        svg('circle', {
          cx: 280,
          cy: 263,
          r: 55 + ring * 42,
          fill: 'none',
          stroke: 'rgba(95,212,232,.22)',
          'stroke-width': '1',
          'stroke-dasharray': ring === 3 ? '4 7' : '0',
        }),
      );
    }
    for (let i = 0; i < 70; i += 1) {
      const seed = Math.sin(i * 12.9898) * 43758.5453;
      const r = seed - Math.floor(seed);
      const a = (i / 70) * Math.PI * 2 + r * 0.4;
      const radius = 60 + ((i * 37) % 130);
      lidarGroup.append(
        svg('circle', {
          cx: 280 + Math.cos(a) * radius,
          cy: 263 + Math.sin(a) * radius,
          r: 1.1 + r * 1.2,
          fill: 'rgba(95,212,232,.55)',
        }),
      );
    }
    lidarGroup.append(beam);

    cameraGroup.append(
      svg('polygon', {
        points: '280,263 145,58 415,58',
        fill: 'url(#rb-fov-camera)',
        stroke: 'rgba(255,180,84,.6)',
        'stroke-width': '1',
      }),
      svg('line', {
        x1: 280,
        y1: 263,
        x2: 280,
        y2: 60,
        stroke: 'rgba(255,180,84,.55)',
        'stroke-dasharray': '4 5',
      }),
    );

    ultrasonicGroup.append(
      ...[55, 88, 122].map((radius) =>
        svg('path', {
          d: `M ${280 - radius} 230 A ${radius} ${radius} 0 0 1 ${280 + radius} 230`,
          fill: 'none',
          stroke: 'rgba(126,224,184,.55)',
          'stroke-width': '1.2',
          'stroke-dasharray': '3 5',
        }),
      ),
      svg('line', {
        x1: 235,
        y1: 230,
        x2: 325,
        y2: 230,
        stroke: 'rgba(126,224,184,.5)',
        'stroke-dasharray': '3 4',
      }),
    );

    imuGroup.append(
      svg('circle', {
        cx: 280,
        cy: 263,
        r: 18,
        fill: 'none',
        stroke: 'rgba(167,128,255,.55)',
        'stroke-width': '1',
      }),
      svg('line', { x1: 262, y1: 263, x2: 298, y2: 263, stroke: 'rgba(167,128,255,.5)' }),
      svg('line', { x1: 280, y1: 245, x2: 280, y2: 281, stroke: 'rgba(167,128,255,.5)' }),
    );

    const fov = svg('svg', {
      class: 'rb-fov__svg',
      viewBox: '0 0 560 460',
      role: 'img',
      'aria-label': 'ORCA-1 传感器视场示意：激光雷达 360 度、相机前向、超声近场、IMU 姿态',
    });
    fov.append(
      svg('defs', null,
        svg('pattern', {
          id: 'rb-fov-grid',
          width: '22',
          height: '22',
          patternUnits: 'userSpaceOnUse',
        },
          svg('path', { d: 'M 22 0 L 0 0 0 22', fill: 'none', stroke: 'rgba(95,212,232,.08)' }),
        ),
        svg('linearGradient', { id: 'rb-fov-camera', x1: '0', y1: '1', x2: '0', y2: '0' },
          svg('stop', { offset: '0', 'stop-color': 'rgba(255,180,84,.2)' }),
          svg('stop', { offset: '1', 'stop-color': 'rgba(255,180,84,.02)' }),
        ),
      ),
      svg('rect', { width: '560', height: '460', fill: 'url(#rb-fov-grid)' }),
      svg('circle', { cx: 280, cy: 263, r: 205, fill: 'none', stroke: 'rgba(95,212,232,.12)' }),
      lidarGroup,
      cameraGroup,
      ultrasonicGroup,
      imuGroup,
      svg('g', { class: 'rb-fov__rover' },
        svg('rect', {
          x: 218,
          y: 226,
          width: 124,
          height: 74,
          rx: 6,
          fill: 'rgba(10,26,36,.92)',
          stroke: '#5fd4e8',
          'stroke-width': '1.4',
        }),
        svg('path', {
          d: 'M 280 212 L 292 230 L 268 230 Z',
          fill: '#ffb454',
        }),
        svg('rect', { x: 232, y: 238, width: 30, height: 16, fill: 'rgba(95,212,232,.22)' }),
        svg('rect', { x: 296, y: 238, width: 30, height: 16, fill: 'rgba(95,212,232,.22)' }),
        svg('circle', { cx: 280, cy: 263, r: 9, fill: '#ffb454' }),
        svg('text', { x: 280, y: 316, 'text-anchor': 'middle', class: 'rb-fov__rover-label' }, 'ORCA-1'),
      ),
      svg('text', { x: 30, y: 38, class: 'rb-fov__label' }, 'SENSOR FIELD OF VIEW'),
      svg('text', { x: 30, y: 52, class: 'rb-fov__micro' }, 'TOP VIEW · SCHEMATIC'),
      svg('text', { x: 492, y: 100, class: 'rb-fov__label rb-fov__label--warm' }, 'RGB-D 90°'),
      svg('text', { x: 470, y: 250, class: 'rb-fov__label' }, 'LiDAR 360°'),
      svg('text', { x: 414, y: 218, class: 'rb-fov__label rb-fov__label--green' }, 'US 0.2–3 m'),
    );

    const detail = h('div', { class: 'rb-sensor-detail', 'aria-live': 'polite' });
    const toggles = new Map<string, HTMLButtonElement>();
    const rows = new Map<string, HTMLButtonElement>();
    const groups: Record<string, SVGElement> = {
      lidar: lidarGroup,
      camera: cameraGroup,
      imu: imuGroup,
      ultrasonic: ultrasonicGroup,
    };

    function select(sensor: SensorInfo): void {
      rows.forEach((row, id) => {
        row.classList.toggle('is-active', id === sensor.id);
        row.setAttribute('aria-pressed', String(id === sensor.id));
      });
      detail.replaceChildren(
        h(
          'div',
          { class: 'rb-sensor-detail__head' },
          h('span', { class: 'rb-kicker' }, sensor.role),
          tag(sensor.id.toUpperCase(), sensor.id === 'lidar' ? 'cyan' : 'amber'),
        ),
        h('h2', { class: 'rb-sensor-detail__title' }, sensor.name),
        h('p', { class: 'rb-sensor-detail__body' }, sensor.principle),
        h(
          'div',
          { class: 'rb-sensor-detail__metric' },
          h('strong', null, sensor.metric),
          h('span', null, sensor.metricUnit),
        ),
        h(
          'div',
          { class: 'rb-sensor-detail__pair' },
          h('span', { class: 'rb-kicker' }, 'COMPLEMENT / 互补'),
          h('p', null, COMPLEMENTS[sensor.id] ?? '与其他传感器互为冗余。'),
        ),
        h(
          'div',
          { class: 'rb-sensor-detail__foot' },
          h('span', { class: 'rb-mono' }, sensor.spec),
          h('span', { class: 'rb-mono' }, 'DESIGN TARGET'),
        ),
      );
    }

    function toggle(id: string, force?: boolean): void {
      const button = toggles.get(id);
      if (!button) return;
      const next = force ?? !button.classList.contains('is-active');
      button.classList.toggle('is-active', next);
      button.setAttribute('aria-pressed', String(next));
      const group = groups[id];
      if (group) group.style.display = next ? '' : 'none';
      if (id === 'lidar') {
        lidarOn = next;
        if (!next) beam.style.display = 'none';
        else beam.style.display = '';
      }
    }

    const toggleRow = h(
      'div',
      { class: 'rb-fov__toggles' },
      ...SENSORS.map((sensor) => {
        const button = h(
          'button',
          {
            class: 'rb-chip is-active',
            type: 'button',
            'aria-pressed': 'true',
            onclick: () => {
              toggle(sensor.id);
              select(sensor);
            },
          },
          sensor.id === 'ultrasonic' ? 'US' : sensor.id === 'camera' ? 'RGB-D' : sensor.id.toUpperCase(),
        );
        toggles.set(sensor.id, button);
        return button;
      }),
    );

    const list = h(
      'div',
      { class: 'rb-sensor-list' },
      ...SENSORS.map((sensor, index) => {
        const row = h(
          'button',
          {
            class: 'rb-sensor-row',
            type: 'button',
            'aria-pressed': 'false',
            onclick: () => {
              toggle(sensor.id, true);
              select(sensor);
            },
          },
          h('span', { class: 'rb-sensor-row__no' }, `0${index + 1}`),
          h(
            'span',
            { class: 'rb-sensor-row__main' },
            h('strong', null, sensor.name),
            h('span', { class: 'rb-mono' }, sensor.spec),
          ),
          h('span', { class: 'rb-sensor-row__arrow', 'aria-hidden': 'true' }, '↗'),
        );
        rows.set(sensor.id, row);
        return row;
      }),
    );

    root.append(
      h(
        'div',
        { class: 'rb-slide rb-sensors-slide' },
        h(
          'header',
          { class: 'rb-head' },
          h(
            'div',
            { class: 'rb-head__left' },
            h('div', { class: 'rb-kicker' }, '05 / SENSOR SUITE'),
            h('h1', { class: 'rb-title' }, '四类传感器，互相补盲'),
            h(
              'p',
              { class: 'rb-lede' },
              '看得远、看得懂、看得近、感知姿态——四件事不能由同一种传感器完成。',
            ),
          ),
          h(
            'div',
            { class: 'rb-head__meta' },
            h('span', { class: 'rb-index' }, '05'),
            h('span', { class: 'rb-mono' }, 'FOV / SCHEMATIC'),
            tag('INTERACTIVE', 'green'),
          ),
        ),
        h(
          'div',
          { class: 'rb-sensors__body' },
          h(
            'section',
            { class: 'rb-fov' },
            h(
              'div',
              { class: 'rb-fov__head' },
              h('span', { class: 'rb-kicker' }, 'FIELD OF VIEW / 视场'),
              toggleRow,
            ),
            h('div', { class: 'rb-fov__view' }, fov),
            h(
              'div',
              { class: 'rb-fov__foot' },
              h('span', { class: 'rb-mono' }, 'TOP VIEW · NOT TO SCALE'),
              h('span', { class: 'rb-hand' }, '一个看得远，一个看得近。'),
            ),
          ),
          h(
            'aside',
            { class: 'rb-sensor-panel' },
            list,
            detail,
            note('传感器参数与视场为设计目标；实际性能取决于标定、环境与目标反射率。'),
          ),
        ),
        h(
          'div',
          { class: 'rb-slide__foot' },
          h('span', { class: 'rb-mono' }, '4 SENSOR CLASSES / 16 CHANNELS'),
          h('span', null, 'LiDAR · RGB-D · IMU · Ultrasonic'),
          h('span', { class: 'rb-mono' }, '05 / 12'),
        ),
      ),
    );

    select(SENSORS[0]);

    const loop = (now: number): void => {
      if (!lidarOn) {
        raf = requestAnimationFrame(loop);
        return;
      }
      angle = (angle + 0.55) % 360;
      beam.setAttribute('transform', `rotate(${angle} 280 263)`);
      raf = requestAnimationFrame(loop);
    };

    return {
      enter: () => {
        if (!reducedMotion) raf = requestAnimationFrame(loop);
        else beam.setAttribute('transform', 'rotate(38 280 263)');
      },
      leave: () => cancelAnimationFrame(raf),
    };
  },
};
