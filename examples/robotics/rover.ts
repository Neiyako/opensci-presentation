import * as THREE from 'three';

export interface RoverLabel {
  title: string;
  detail: string;
  offset: [number, number, number];
}

export interface RoverPart {
  key: string;
  object: THREE.Object3D;
  explode: THREE.Vector3;
  label?: RoverLabel;
}

export interface Rover {
  group: THREE.Group;
  parts: RoverPart[];
  lidarHead: THREE.Object3D;
  scanRing: THREE.Mesh;
  beaconMaterial: THREE.MeshStandardMaterial;
  update(elapsed: number): void;
  setExplode(amount: number): void;
}

const materials = {
  body: new THREE.MeshStandardMaterial({ color: 0x1c3340, metalness: 0.78, roughness: 0.38 }),
  bodyLight: new THREE.MeshStandardMaterial({ color: 0x2b5061, metalness: 0.66, roughness: 0.42 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x0a141a, metalness: 0.5, roughness: 0.72 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x050b0e, metalness: 0.1, roughness: 0.95 }),
  cyan: new THREE.MeshStandardMaterial({
    color: 0x5fd4e8,
    emissive: 0x2a9fb5,
    emissiveIntensity: 0.9,
    metalness: 0.35,
    roughness: 0.25,
  }),
  amber: new THREE.MeshStandardMaterial({
    color: 0xffb454,
    emissive: 0x9a5a12,
    emissiveIntensity: 0.8,
    metalness: 0.3,
    roughness: 0.3,
  }),
  glass: new THREE.MeshStandardMaterial({
    color: 0x8fe6f2,
    transparent: true,
    opacity: 0.26,
    metalness: 0.1,
    roughness: 0.08,
  }),
};

function box(
  width: number,
  height: number,
  depth: number,
  material: THREE.Material,
): THREE.Mesh {
  return new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
}

function cylinder(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  segments: number,
  material: THREE.Material,
): THREE.Mesh {
  return new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
    material,
  );
}

export function buildRover(): Rover {
  const group = new THREE.Group();
  group.name = 'ORCA-1';
  const parts: RoverPart[] = [];
  const basePositions: THREE.Vector3[] = [];

  const add = (
    key: string,
    object: THREE.Object3D,
    explode: [number, number, number],
    label?: RoverLabel,
  ): THREE.Object3D => {
    group.add(object);
    parts.push({
      key,
      object,
      explode: new THREE.Vector3(...explode),
      label,
    });
    basePositions.push(object.position.clone());
    return object;
  };

  // Chassis
  const chassis = box(2.5, 0.3, 1.4, materials.body);
  chassis.position.set(0, 0.58, 0);
  add('chassis', chassis, [0, 0, 0]);

  const deck = box(2.18, 0.1, 1.22, materials.bodyLight);
  deck.position.set(0, 0.79, 0);
  add('deck', deck, [0, 0.9, 0]);

  // Battery
  const battery = box(0.98, 0.24, 0.84, materials.dark);
  battery.position.set(-0.15, 0.32, 0);
  const batteryStripe = box(0.98, 0.04, 0.06, materials.cyan);
  batteryStripe.position.set(0, 0, 0.44);
  battery.add(batteryStripe);
  add('battery', battery, [0, -0.75, 0], {
    title: '48V / 22Ah',
    detail: '磷酸铁锂电池组，标称续航 6.5 h；低电量自动返航。',
    offset: [0, -0.28, 0],
  });

  // Compute unit
  const compute = box(0.72, 0.16, 0.56, materials.dark);
  compute.position.set(0.35, 0.92, 0);
  const computeLine = box(0.6, 0.02, 0.02, materials.cyan);
  computeLine.position.set(0, 0.1, 0.05);
  compute.add(computeLine);
  add('compute', compute, [0.5, 0.55, 0], {
    title: 'EDGE COMPUTE',
    detail: '异构计算单元：CPU + GPU 推理，端到端感知预算 85 ms。',
    offset: [0, 0.26, 0],
  });

  // Wheels
  const wheelPositions: Array<[number, number, string]> = [
    [0.98, 0.76, 'FR'],
    [0.98, -0.76, 'RR'],
    [-0.98, 0.76, 'FL'],
    [-0.98, -0.76, 'RL'],
  ];
  wheelPositions.forEach(([x, z, key], index) => {
    const wheel = new THREE.Group();
    const tire = cylinder(0.44, 0.44, 0.3, 28, materials.rubber);
    tire.rotation.z = Math.PI / 2;
    wheel.add(tire);
    const hub = cylinder(0.2, 0.2, 0.32, 20, materials.cyan);
    hub.rotation.z = Math.PI / 2;
    wheel.add(hub);
    for (let spoke = 0; spoke < 5; spoke += 1) {
      const arm = box(0.34, 0.035, 0.04, materials.dark);
      arm.rotation.x = (spoke / 5) * Math.PI;
      wheel.add(arm);
    }
    wheel.position.set(x, 0.44, z);
    add(
      `wheel-${key}`,
      wheel,
      [0, -0.15, z > 0 ? 0.9 : -0.9],
      index === 0
        ? {
            title: 'DRIVE MODULE',
            detail: '四轮独立轮毂电机，单轮 250 W；差速转向，最小通道 0.9 m。',
            offset: [0.35, 0.3, 0.35],
          }
        : undefined,
    );
  });

  // Lidar
  const lidar = new THREE.Group();
  lidar.position.set(0.55, 1.02, 0);
  const lidarBase = cylinder(0.24, 0.26, 0.16, 24, materials.dark);
  lidar.add(lidarBase);
  const lidarHead = new THREE.Group();
  lidarHead.position.y = 0.11;
  const lidarDrum = cylinder(0.2, 0.2, 0.12, 24, materials.bodyLight);
  lidarHead.add(lidarDrum);
  const lidarGlass = cylinder(0.205, 0.205, 0.06, 24, materials.glass);
  lidarGlass.position.y = 0.03;
  lidarHead.add(lidarGlass);
  const lidarBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.205, 0.008, 8, 40),
    materials.cyan,
  );
  lidarBand.rotation.x = Math.PI / 2;
  lidarHead.add(lidarBand);
  lidar.add(lidarHead);
  add('lidar', lidar, [0, 1.05, 0], {
    title: '16-LINE LIDAR',
    detail: '16 线激光雷达：40 m 量程，10 Hz 扫描，水平 360°；用于定位与障碍检测。',
    offset: [0, 0.5, 0],
  });

  // Camera mast
  const cameraMast = new THREE.Group();
  cameraMast.position.set(-0.78, 0.95, -0.12);
  const mast = box(0.1, 0.72, 0.1, materials.dark);
  mast.position.y = 0.36;
  cameraMast.add(mast);
  const cameraHead = box(0.34, 0.2, 0.26, materials.bodyLight);
  cameraHead.position.set(0.08, 0.78, 0);
  cameraMast.add(cameraHead);
  const lens = cylinder(0.075, 0.075, 0.12, 20, materials.dark);
  lens.rotation.z = Math.PI / 2;
  lens.position.set(0.26, 0.78, 0);
  cameraMast.add(lens);
  const lensRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.085, 0.012, 8, 24),
    materials.cyan,
  );
  lensRing.rotation.y = Math.PI / 2;
  lensRing.position.set(0.32, 0.78, 0);
  cameraMast.add(lensRing);
  add('camera', cameraMast, [-0.65, 0.85, -0.4], {
    title: 'RGB-D CAMERA',
    detail: '640×480 深度相机，30 Hz，90° 视场；用于目标识别与近场避障。',
    offset: [-0.2, 0.55, 0],
  });

  // Sensor bar
  const sensorBar = box(0.12, 0.16, 1.28, materials.bodyLight);
  sensorBar.position.set(1.3, 0.62, 0);
  for (let i = -1; i <= 1; i += 1) {
    const sensor = cylinder(0.055, 0.055, 0.06, 16, materials.amber);
    sensor.rotation.z = Math.PI / 2;
    sensor.position.set(0.08, 0, i * 0.42);
    sensorBar.add(sensor);
  }
  add('sensor-bar', sensorBar, [1.1, 0.15, 0], {
    title: 'ULTRASONIC ARRAY',
    detail: '三路超声 + 补光灯：0.2–3 m 近距避障，弥补激光雷达近场盲区。',
    offset: [0.35, 0.2, 0.45],
  });

  // Antenna and beacon
  const antenna = new THREE.Group();
  antenna.position.set(-1.0, 0.86, -0.55);
  const antennaRod = cylinder(0.018, 0.018, 0.56, 8, materials.dark);
  antennaRod.position.y = 0.28;
  antenna.add(antennaRod);
  const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), materials.cyan);
  antennaTip.position.y = 0.57;
  antenna.add(antennaTip);
  add('antenna', antenna, [-0.5, 0.8, -0.6]);

  const beaconMaterial = materials.amber.clone();
  const beacon = cylinder(0.06, 0.06, 0.1, 12, beaconMaterial);
  beacon.position.set(1.0, 0.9, 0.48);
  add('beacon', beacon, [0.35, 0.7, 0.45]);

  // Scanning ring
  const scanRing = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.68, 64),
    new THREE.MeshBasicMaterial({
      color: 0x5fd4e8,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  scanRing.rotation.x = -Math.PI / 2;
  scanRing.position.y = 0.03;
  group.add(scanRing);

  group.rotation.y = -0.45;

  const update = (elapsed: number): void => {
    lidarHead.rotation.y = elapsed * 7.2;
    const pulse = (elapsed % 2.6) / 2.6;
    scanRing.scale.setScalar(1 + pulse * 2.6);
    (scanRing.material as THREE.MeshBasicMaterial).opacity = 0.32 * (1 - pulse);
    beaconMaterial.emissiveIntensity = 1.1 + Math.sin(elapsed * 5) * 0.9;
  };

  const setExplode = (amount: number): void => {
    parts.forEach((part, index) => {
      part.object.position.copy(basePositions[index]).addScaledVector(part.explode, amount);
    });
  };

  return { group, parts, lidarHead, scanRing, beaconMaterial, update, setExplode };
}

export function addEnvironment(scene: THREE.Scene, options: { platform?: boolean } = {}): void {
  const { platform = true } = options;

  scene.fog = new THREE.Fog(0x050f18, 15, 30);

  const hemisphere = new THREE.HemisphereLight(0x9fe8f5, 0x071018, 1.4);
  scene.add(hemisphere);

  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(5, 7, 6);
  scene.add(key);

  const cyanRim = new THREE.PointLight(0x5fd4e8, 26, 18);
  cyanRim.position.set(-5, 2.4, -4);
  scene.add(cyanRim);

  const amberRim = new THREE.PointLight(0xffb454, 18, 16);
  amberRim.position.set(5, 1.6, 3);
  scene.add(amberRim);

  const grid = new THREE.GridHelper(18, 36, 0x2b6272, 0x153540);
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.42;
  grid.position.y = 0.01;
  scene.add(grid);

  if (platform) {
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(3.3, 64),
      new THREE.MeshStandardMaterial({
        color: 0x08161d,
        metalness: 0.5,
        roughness: 0.7,
      }),
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0;
    scene.add(disc);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(3.28, 0.018, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0x5fd4e8, transparent: true, opacity: 0.4 }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.03;
    scene.add(rim);
  }
}
