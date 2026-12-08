import * as THREE from 'three';

const PALETTE = ['#e64b35', '#dc3972', '#a5678e', '#7facd6', '#a5dee7', '#f7da72'];

function colorAt(t: number): THREE.Color {
  const x = (((t % 1) + 1) % 1) * (PALETTE.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  const a = new THREE.Color(PALETTE[i]);
  const b = new THREE.Color(PALETTE[Math.min(i + 1, PALETTE.length - 1)]);
  return a.lerp(b, f);
}

function seededRandom(): () => number {
  let state = 20261207;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

export interface ScenePiece {
  group: THREE.Group;
  update(elapsed: number): void;
}

export function buildField(): ScenePiece {
  const group = new THREE.Group();
  const rand = seededRandom();
  const count = 1800;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  for (let i = 0; i < count; i += 1) {
    const t = i / count;
    const angle = t * Math.PI * 9;
    const radius = 0.85 + t * 2.55 + (rand() - 0.5) * 0.16;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius * 0.55;
    const y = (t - 0.5) * 3.7 + Math.sin(angle * 2) * 0.14;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    const color = colorAt(t + rand() * 0.06);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: 0.052,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geometry, material);
  group.add(points);

  const ringA = new THREE.Mesh(
    new THREE.TorusKnotGeometry(1.55, 0.012, 180, 6, 2, 3),
    new THREE.MeshBasicMaterial({
      color: 0x7facd6,
      transparent: true,
      opacity: 0.32,
      wireframe: true,
    }),
  );
  ringA.rotation.set(0.5, 0.2, -0.3);
  group.add(ringA);

  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(2.25, 0.008, 6, 220),
    new THREE.MeshBasicMaterial({
      color: 0xa5678e,
      transparent: true,
      opacity: 0.26,
    }),
  );
  ringB.rotation.set(1.15, 0.1, 0.55);
  group.add(ringB);

  group.rotation.x = -0.12;
  group.rotation.z = -0.08;

  return {
    group,
    update(elapsed: number) {
      group.rotation.y = elapsed * 0.055;
      points.rotation.z = Math.sin(elapsed * 0.14) * 0.05;
      ringA.rotation.z = -0.3 + elapsed * 0.03;
      ringB.rotation.z = 0.55 - elapsed * 0.022;
    },
  };
}

export function buildOrbit(): ScenePiece {
  const group = new THREE.Group();
  const rand = seededRandom();
  const count = 1500;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  for (let i = 0; i < count; i += 1) {
    const t = i / count;
    const phi = Math.acos(1 - 2 * t);
    const theta = t * Math.PI * 13 + rand() * 0.3;
    const radius = 2.05 + rand() * 0.65;
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi) * 0.58;
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    const color = new THREE.Color(PALETTE[Math.floor(rand() * PALETTE.length)]);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      size: 0.032,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      sizeAttenuation: true,
    }),
  );
  group.add(points);

  const ringA = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.006, 6, 240),
    new THREE.MeshBasicMaterial({
      color: 0xa5dee7,
      transparent: true,
      opacity: 0.34,
    }),
  );
  ringA.rotation.x = Math.PI / 2.35;
  group.add(ringA);

  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(2.5, 0.005, 6, 240),
    new THREE.MeshBasicMaterial({
      color: 0xe9b7d4,
      transparent: true,
      opacity: 0.28,
    }),
  );
  ringB.rotation.x = Math.PI / 1.8;
  ringB.rotation.y = 0.5;
  group.add(ringB);

  group.rotation.x = 0.1;

  return {
    group,
    update(elapsed: number) {
      group.rotation.y = elapsed * 0.075;
      points.rotation.y = -elapsed * 0.025;
      ringA.rotation.z = elapsed * 0.04;
      ringB.rotation.z = -elapsed * 0.03;
    },
  };
}
