import * as THREE from 'three';

export interface ScenePiece {
  group: THREE.Group;
  update(elapsed: number): void;
}

const A = new THREE.Color('#7fffe0');
const B = new THREE.Color('#ffb454');
const C = new THREE.Color('#ff6fa8');

export function buildWaveField(): ScenePiece {
  const group = new THREE.Group();
  const cols = 150;
  const rows = 30;
  const count = cols * rows;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  for (let i = 0; i < cols; i += 1) {
    for (let j = 0; j < rows; j += 1) {
      const idx = i * rows + j;
      const x = (i / (cols - 1) - 0.5) * 11.5;
      const z = (j / (rows - 1) - 0.5) * 4.4;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = 0;
      positions[idx * 3 + 2] = z;
      const c = A.clone().lerp(B, j / (rows - 1));
      colors[idx * 3] = c.r;
      colors[idx * 3 + 1] = c.g;
      colors[idx * 3 + 2] = c.b;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 0.036,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geometry, material);
  group.add(points);
  group.rotation.x = -0.72;
  group.position.y = -0.1;

  const attr = geometry.getAttribute('position') as THREE.BufferAttribute;

  return {
    group,
    update(elapsed: number) {
      for (let i = 0; i < cols; i += 1) {
        for (let j = 0; j < rows; j += 1) {
          const idx = i * rows + j;
          const x = attr.getX(idx);
          const z = attr.getZ(idx);
          const y =
            Math.sin(x * 0.82 + elapsed * 1.15) * 0.42 +
            Math.sin(z * 1.9 + elapsed * 0.62) * 0.2 +
            Math.sin((x + z) * 1.5 + elapsed * 0.4) * 0.08;
          attr.setY(idx, y);
        }
      }
      attr.needsUpdate = true;
      group.rotation.z = Math.sin(elapsed * 0.08) * 0.05;
    },
  };
}

export function buildSpectralBars(): ScenePiece {
  const group = new THREE.Group();
  const bars = 56;
  const geometry = new THREE.BoxGeometry(0.12, 1, 0.12);
  const material = new THREE.MeshStandardMaterial({
    color: 0xffc46b,
    emissive: 0x8a4a12,
    emissiveIntensity: 1.15,
    metalness: 0.3,
    roughness: 0.3,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, bars);
  const dummy = new THREE.Object3D();
  const heights = new Float32Array(bars);
  for (let i = 0; i < bars; i += 1) {
    heights[i] = 0.3 + Math.abs(Math.sin(i * 0.9)) * 1.4;
  }

  group.add(mesh);
  group.position.y = -0.45;
  const color = new THREE.Color();
  for (let i = 0; i < bars; i += 1) {
    color.copy(i % 3 === 0 ? C : A);
    mesh.setColorAt(i, color);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  return {
    group,
    update(elapsed: number) {
      for (let i = 0; i < bars; i += 1) {
        const x = (i / (bars - 1) - 0.5) * 13.2;
        const h =
          0.28 +
          Math.abs(Math.sin(elapsed * 1.5 + i * 0.55)) * 1.3 +
          Math.abs(Math.sin(i * 1.7)) * 0.5;
        dummy.position.set(x, h / 2, 0);
        dummy.scale.set(1, h, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      group.rotation.y = Math.sin(elapsed * 0.18) * 0.14;
    },
  };
}
