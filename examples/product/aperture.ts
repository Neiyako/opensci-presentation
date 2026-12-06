import * as THREE from 'three';

export interface Aperture {
  group: THREE.Group;
  update(elapsed: number): void;
}

function card(color: number, w = 0.86, h = 1.12): THREE.Group {
  const group = new THREE.Group();
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.86,
      metalness: 0,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.94,
    }),
  );
  group.add(face);
  const edge = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h)),
    new THREE.LineBasicMaterial({ color: 0xf2ece1, transparent: true, opacity: 0.26 }),
  );
  group.add(edge);
  const rule = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.64, 0.014),
    new THREE.MeshBasicMaterial({ color: 0x171310 }),
  );
  rule.position.set(0, h * 0.22, 0.006);
  group.add(rule);
  return group;
}

export function buildAperture(): Aperture {
  const group = new THREE.Group();

  const ambient = new THREE.AmbientLight(0xf6e7cf, 1.6);
  group.add(ambient);
  const key = new THREE.DirectionalLight(0xffd3a1, 3.2);
  key.position.set(4, 6, 5);
  group.add(key);
  const rim = new THREE.PointLight(0xff5a35, 18, 15);
  rim.position.set(-3.4, 1.6, -2.6);
  group.add(rim);
  const cool = new THREE.PointLight(0x83b7a4, 10, 12);
  cool.position.set(3.4, -1.4, 2.2);
  group.add(cool);

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.32, 96),
    new THREE.MeshPhysicalMaterial({
      color: 0xf2ece1,
      roughness: 0.16,
      metalness: 0.05,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  disc.rotation.x = -Math.PI / 2.28;
  group.add(disc);

  const ringSpecs = [
    { radius: 1.35, color: 0xff5a35, opacity: 0.9 },
    { radius: 1.92, color: 0xd9c9a3, opacity: 0.5 },
    { radius: 2.55, color: 0x83b7a4, opacity: 0.38 },
  ];
  const rings: THREE.Mesh[] = [];
  ringSpecs.forEach((spec, index) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(spec.radius, index === 0 ? 0.014 : 0.008, 10, 180),
      new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: spec.opacity,
      }),
    );
    ring.rotation.set(-Math.PI / 2.28 + index * 0.11, index * 0.16, index * 0.18);
    group.add(ring);
    rings.push(ring);
  });

  const cardSpecs = [
    { color: 0xf2ece1, angle: 0.2, radius: 1.85, y: 0.42, tilt: -0.22 },
    { color: 0xe8c96a, angle: 1.35, radius: 2.25, y: -0.18, tilt: 0.18 },
    { color: 0x83b7a4, angle: 2.6, radius: 1.7, y: 0.5, tilt: 0.25 },
    { color: 0xf2ece1, angle: 3.7, radius: 2.5, y: -0.3, tilt: -0.16 },
    { color: 0xff5a35, angle: 4.75, radius: 2.0, y: 0.24, tilt: 0.2 },
    { color: 0xe9dcc6, angle: 5.6, radius: 2.7, y: -0.1, tilt: -0.2 },
  ];
  const cards = cardSpecs.map((spec) => {
    const note = card(spec.color, 0.82 + (spec.radius % 0.3) * 0.5, 1.02);
    note.position.set(
      Math.cos(spec.angle) * spec.radius,
      spec.y,
      Math.sin(spec.angle) * spec.radius,
    );
    note.lookAt(0, spec.y * 0.4, 0);
    note.rotateZ(spec.tilt);
    group.add(note);
    return { note, baseY: spec.y, phase: spec.angle };
  });

  const nodes: THREE.Mesh[] = [];
  for (let i = 0; i < 26; i += 1) {
    const phi = i * 2.399;
    const radius = 2.1 + (i % 5) * 0.26;
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(i % 7 === 0 ? 0.035 : 0.018, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.7 }),
    );
    dot.position.set(Math.cos(phi) * radius, -0.7 + (i % 9) * 0.17, Math.sin(phi) * radius);
    group.add(dot);
    nodes.push(dot);
  }

  group.rotation.set(0.14, 0.2, 0);

  return {
    group,
    update(elapsed: number): void {
      group.rotation.y = 0.2 + elapsed * 0.06;
      rings[0].rotation.z = 0.18 + elapsed * 0.08;
      rings[2].rotation.y = 0.32 - elapsed * 0.045;
      cards.forEach((entry, index) => {
        entry.note.position.y = entry.baseY + Math.sin(elapsed * 0.55 + entry.phase) * 0.06;
        entry.note.rotation.y += (index % 2 === 0 ? 1 : -1) * 0.0012;
      });
      nodes.forEach((dot, index) => {
        (dot.material as THREE.MeshBasicMaterial).opacity =
          0.35 + Math.sin(elapsed * 0.9 + index) * 0.25;
      });
    },
  };
}
