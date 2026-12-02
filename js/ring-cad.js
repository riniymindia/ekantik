/* ============================================================
   EKANTIK - the real ring, from the final CAD (HARDWARE/CAD/
   "ring counter final.STEP"), exported to assets/ring.bin.

   Parts: body (ivory, with the band), lid (smoked black), plate
   (smoked, under the lid) and display (with the live OLED).
   Returns the same shape as buildAssembly() so stage.js can
   use either.
   ============================================================ */
import { makeScreen } from './ekantik-parts.js';

let dataPromise = null;
export function loadRingData() {
  if (!dataPromise) {
    dataPromise = Promise.all([
      fetch(new URL('../assets/ring.json', import.meta.url)).then((r) => { if (!r.ok) throw new Error('ring.json ' + r.status); return r.json(); }),
      fetch(new URL('../assets/ring.bin', import.meta.url)).then((r) => { if (!r.ok) throw new Error('ring.bin ' + r.status); return r.arrayBuffer(); })
    ]).then(([meta, bin]) => ({ meta, bin }));
  }
  return dataPromise;
}

const geoCache = new Map();
function geometry(THREE, data, part) {
  if (geoCache.has(part.name)) return geoCache.get(part.name);
  const q = new Int16Array(data.bin, part.pos[0], part.pos[1]);
  const pos = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) pos[i] = q[i] * data.meta.unit;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(data.bin, part.idx[0], part.idx[1]), 1));
  g.computeVertexNormals();
  g.computeBoundingBox();
  geoCache.set(part.name, g);
  return g;
}

export function buildCadAssembly(THREE, data) {
  const group = new THREE.Group();
  const parts = [];
  const byName = Object.fromEntries(data.meta.parts.map((p) => [p.name, p]));

  const ivory = new THREE.MeshPhysicalMaterial({ color: 0xece4d3, roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  const smoked = new THREE.MeshPhysicalMaterial({
    color: 0x0b0b0f, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.86,
    clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.2
  });
  const smokedThin = smoked.clone(); smokedThin.opacity = 0.55;
  const panel = new THREE.MeshStandardMaterial({ color: 0x08090c, roughness: 0.3, metalness: 0.2 });

  const add = (key, label, mesh) => {
    mesh.userData.to = mesh.position.clone();
    mesh.userData.from = mesh.position.clone();
    mesh.userData.spin = new THREE.Vector3();
    group.add(mesh);
    parts.push({ key, label, dims: '', mesh });
  };

  add('shell', 'Body and band', new THREE.Mesh(geometry(THREE, data, byName.body), ivory));

  /* the display, with the live screen on its top face */
  const disp = new THREE.Group();
  disp.add(new THREE.Mesh(geometry(THREE, data, byName.display), panel));
  const screen = makeScreen();
  const tex = new THREE.CanvasTexture(screen.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const bb = byName.display.bbox;          /* [x0, y0, z0, x1, y1, z1] in mm */
  const act = new THREE.PlaneGeometry(21.74, 10.86);
  act.rotateX(-Math.PI / 2);
  act.rotateY(Math.PI / 2);    /* text reads upright from the default camera (yaw 3.7) */
  const active = new THREE.Mesh(act, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  active.position.set((bb[0] + bb[3]) / 2, bb[4] + 0.03, (bb[2] + bb[5]) / 2);
  disp.add(active);
  add('display', 'Display', disp);

  const lid = new THREE.Group();
  lid.add(new THREE.Mesh(geometry(THREE, data, byName.plate), smokedThin));
  const cover = new THREE.Mesh(geometry(THREE, data, byName.lid), smoked);
  cover.renderOrder = 2;
  lid.add(cover);
  add('lid', 'Top lid', lid);

  /* points on the ring for hotspots, in this model's millimetres */
  const top = byName.lid.bbox[4];
  const anchors = {
    light: [0, top + 0.1, -4],
    touch: [0, top + 0.1, byName.lid.bbox[5] - 3],
    band: [byName.body.bbox[0] + 0.2, byName.body.bbox[1] + 8, 0]
  };
  return { group, parts, screen, tex, anchors };
}
