// The building site on the front page. A block of flats goes up stone by stone while two cranes work.
// The load on the hook is a real pendulum: it has weight, it swings when the crane moves, and it settles by itself.
// Everything that repeats (stones, planks, poles) is drawn in one go, so a phone can keep up.
import * as T from '../vendor/three.module.min.js';
import { clamp, smooth, rnd, slab, move, boxMap, join, picture } from './kit.js';

const FL = 4, // floors
  H = 3, // one floor, in metres
  BAY = 2.8,
  BAYS = 5,
  W = BAY * BAYS,
  FRONT = 3.8,
  BACK = -3.8;
export const DOORS = { paid: '#ffffff', part: '#f0a51e', owing: '#c01f2e', empty: '#3c353d' };
// one stone falls, hits, and gives one small bounce
const fall = (e) => {
  if (e < 0.62) return 1 - (e / 0.62) ** 2;
  const t = (e - 0.62) / 0.38;
  return 0.16 * (1 - (2 * t - 1) ** 2);
};
// a heavy thing on a hook comes down slowly and is set in place
const lower = (e) => (1 - e) ** 2.4;

export function site(host, { doors = [], at = 2.7, from = 1.5, onDoors, small = false } = {}) {
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches,
    lite = Math.min(innerWidth, innerHeight) < 700,
    r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }),
    cv = r.domElement;
  r.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.75 : 2));
  r.debug.checkShaderErrors = false;
  r.shadowMap.enabled = true;
  r.shadowMap.autoUpdate = false;
  r.shadowMap.type = T.PCFShadowMap;
  r.toneMapping = T.NeutralToneMapping;
  cv.setAttribute('role', 'img');
  cv.setAttribute(
    'aria-label',
    'A block of flats being built, with two tower cranes. It is finished as you scroll.',
  );
  host.append(cv);
  const sc = new T.Scene(),
    cam = new T.PerspectiveCamera(24, 1, 1, 400),
    g = new T.Group(),
    loader = new T.TextureLoader(),
    maps = {},
    aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
  sc.add(g);
  let alive = true,
    dirty = true;
  const tex = (m, slot, n, colour, k) => {
      const t = loader.load(`img/tex/${n}${lite ? '-m' : ''}.webp`, () => {
        if (!alive) return t.dispose();
        m[slot] = t;
        m.needsUpdate = dirty = true;
      });
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.anisotropy = aniso;
      t.repeat.set(k, k);
      if (colour) t.colorSpace = T.SRGBColorSpace;
      maps[n + slot + k] = t;
    },
    std = (o) => new T.MeshStandardMaterial(o),
    rough = (n, o, k, bump = 1) => {
      const m = std({ roughness: 1, ...o });
      m.normalScale = new T.Vector2(bump, bump);
      tex(m, 'map', n, true, k);
      tex(m, 'normalMap', n + '-n', false, k);
      return m;
    };
  const M = {
    conc: rough('concrete', { color: '#ddd8d2' }, 0.22, 0.8),
    stone: rough('concrete', { color: '#fff3e2' }, 0.55, 1.6),
    soil: rough('murram', { color: '#fff4ea' }, 1, 0.8),
    wood: std({ color: '#d9ad76', roughness: 0.85 }),
    pole: std({ color: '#9aa0a6', roughness: 0.42, metalness: 0.7 }),
    crane: std({ color: '#d4491c', roughness: 0.5, metalness: 0.15 }),
    crane2: std({ color: '#e9a91d', roughness: 0.5, metalness: 0.15 }),
    dark: std({ color: '#2b2930', roughness: 0.6, metalness: 0.3 }),
    rust: std({ color: '#8a4a2e', roughness: 0.75, metalness: 0.35 }),
    white: std({ color: '#f2efe9', roughness: 0.6 }),
    glass: std({ color: '#5b7383', roughness: 0.12, metalness: 0.2 }),
    tank: std({ color: '#19181c', roughness: 0.45 }),
    sheet: std({ color: '#3f7f8c', roughness: 0.45, metalness: 0.35, side: T.DoubleSide }),
    sand: rough('concrete', { color: '#ecc993' }, 0.4, 1.6),
    cab: std({ color: '#f4f1ec', roughness: 0.35 }),
  };
  tex(M.wood, 'map', 'wood', true, 0.7);
  M.soil.color.multiplyScalar(1.3);
  // light: a warm sun from the left, sky from above, red soil from below
  const skyT = picture(256, 128, (x) => {
    const v = x.createLinearGradient(0, 0, 0, 128);
    v.addColorStop(0, '#9dbfe2');
    v.addColorStop(0.47, '#f6f7f8');
    v.addColorStop(0.53, '#c4a08a');
    v.addColorStop(1, '#94705c');
    x.fillStyle = v;
    x.fillRect(0, 0, 256, 128);
  });
  skyT.mapping = T.EquirectangularReflectionMapping;
  sc.environment = skyT;
  sc.environmentIntensity = 0.55;
  const hemi = new T.HemisphereLight('#f4f8ff', '#d8a98c', 0.9),
    sun = new T.DirectionalLight('#fff0da', 3.6);
  sun.position.set(-26, 38, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(lite ? 1536 : 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, bottom: -20, top: 30, near: 5, far: 110 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 3;
  g.add(hemi, sun, sun.target);

  const mesh = (geo, m, p = g, cast = true) => {
      const x = new T.Mesh(geo, m);
      x.castShadow = cast;
      x.receiveShadow = true;
      p.add(x);
      return x;
    },
    q0 = new T.Quaternion(),
    v0 = new T.Vector3(),
    s0 = new T.Vector3(),
    X = new T.Matrix4(),
    UP = new T.Vector3(0, 1, 0);
  // a tube between two points
  const tube = (a, b, rad = 0.05, n = 5) => {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b),
      c = new T.CylinderGeometry(rad, rad, u.distanceTo(v), n, 1);
    c.applyQuaternion(q0.setFromUnitVectors(UP, v0.copy(v).sub(u).normalize()));
    return move(c, (u.x + v.x) / 2, (u.y + v.y) / 2, (u.z + v.z) / 2);
  };
  // ---- the ground: red soil that fades into the page
  {
    const c = new T.CircleGeometry(34, 72);
    c.rotateX(-Math.PI / 2);
    const u = c.attributes.uv,
      p = c.attributes.position;
    for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 0.09, p.getZ(i) * 0.09);
    M.soil.transparent = true;
    M.soil.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vG;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position.xz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vG;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
float far=length(vG*vec2(1.,1.18));
diffuseColor.a*=1.-smoothstep(15.,31.,far+1.6*sin(atan(vG.y,vG.x)*5.)+sin(vG.x*.9)*.7);
float rut=min(abs(vG.x+13.4-.05*vG.y*vG.y*.12),abs(vG.x+15.6-.05*vG.y*vG.y*.12));
diffuseColor.rgb*=1.-.24*smoothstep(.42,.1,rut)*step(-6.,vG.y);`,
        );
    };
    mesh(c, M.soil, g, false).receiveShadow = true;
    mesh(boxMap(move(slab(W + 1.8, 0.3, 11.2, 0.03), 0, 0.12, 0.7)), M.conc);
  }
  // ---- things that arrive one by one. b: when, on the building's own clock. d: how long. h: from how high
  const sets = [];
  const many = (geo, m, list, how, { colour, cast = true } = {}) => {
    const x = new T.InstancedMesh(geo, m, list.length);
    x.castShadow = cast;
    x.receiveShadow = true;
    x.frustumCulled = false;
    if (colour) list.forEach((o, i) => x.setColorAt(i, colour(o, i)));
    g.add(x);
    sets.push({ x, list, how, was: new Float32Array(list.length).fill(-1) });
    return x;
  };
  const box1 = (() => {
    // a stone with softened edges, one metre wide, to be stretched
    const b = new T.BoxGeometry(1, 1, 1);
    return boxMap(b);
  })();
  const cols = [],
    bars = [],
    planks = [],
    stones = [],
    poles = [],
    boards = [];
  for (let f = 0; f < FL; f++) {
    const y = 0.27 + f * H;
    let k = 0;
    for (const z of [FRONT - 0.15, 0, BACK + 0.15])
      for (let i = 0; i <= BAYS; i++) {
        const x = -W / 2 + i * BAY,
          b = f + 0.32 * (k++ / 18);
        cols.push({ x, y, z, w: 0.3, h: H - 0.24, d: 0.3, b: b + 0.1, t: 0.16 });
        for (const [a, c] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ])
          bars.push({
            x: x + a * 0.09,
            y,
            z: z + c * 0.09,
            w: 1,
            h: H + (f < FL - 1 ? 0.75 : -0.1),
            d: 1,
            b: b - 0.05,
            t: 0.12,
          });
      }
    const n = 10,
      pw = (W + 0.5) / n;
    for (let i = 0; i < n; i++)
      planks.push({
        x: -W / 2 - 0.25 + (i + 0.5) * pw,
        y: y + H - 0.12,
        z: 0.72,
        w: pw - 0.018,
        h: 0.24,
        d: 9.3,
        b: f + 0.4 + i * 0.05,
        t: 0.16,
        up: 3.4,
      });
    // stone walls, course by course, with real holes for doors and windows
    const CH = 0.345,
      CN = 8,
      wall = (put, len, holes, big, t0) => {
        for (let c = 0; c < CN; c++) {
          const y0 = c * CH,
            mid = y0 + CH / 2,
            cut = holes.filter((o) => mid > o[2] && mid < o[3]).sort((a, b) => a[0] - b[0]),
            runs = [];
          let s = 0;
          for (const o of cut) {
            if (o[0] > s) runs.push([s, o[0]]);
            s = o[1];
          }
          if (s < len) runs.push([s, len]);
          for (const [a, e] of runs) {
            let p = a,
              first = c % 2 ? big / 2 : big;
            while (p < e - 0.01) {
              let q = Math.min(e, p + first);
              if (e - q < 0.14) q = e;
              first = big;
              put((p + q) / 2, y0 + CH / 2, q - p, t0 + 0.72 * ((c + p / len) / CN));
              p = q;
            }
          }
        }
      };
    const holes = [];
    for (let i = 0; i < BAYS; i++)
      holes.push([i * BAY + 0.32, i * BAY + 1.24, -1, 2.1], [i * BAY + 1.62, i * BAY + 2.5, 0.95, 2.1]);
    const t0 = f + 1.12,
      th = 0.2;
    wall(
      (u, yy, len, b) =>
        stones.push({ x: -W / 2 + u, y: y + yy, z: FRONT, w: len, h: CH, d: th, b, t: 0.09, up: 0.9 }),
      W,
      holes,
      0.56,
      t0,
    );
    const sh = [1.2, 3.6, 5.9].map((c) => [c - 0.45, c + 0.45, 0.95, 2.1]);
    for (const s of [-1, 1])
      wall(
        (u, yy, len, b) =>
          stones.push({
            x: s * (W / 2 - 0.02),
            y: y + yy,
            z: BACK + u,
            w: th,
            h: CH,
            d: len,
            b,
            t: 0.09,
            up: 0.9,
          }),
        FRONT - BACK,
        sh,
        0.56,
        t0 + 0.06,
      );
    wall(
      (u, yy, len, b) =>
        stones.push({ x: -W / 2 + u, y: y + yy, z: BACK, w: len, h: CH, d: th, b, t: 0.09, up: 0.9 }),
      W,
      [],
      1.1,
      t0,
    );
    // scaffolding on the front and on the right
    const b = f + 0.72,
      off = 5.05 + (FL - 1 - f) * 0.13,
      zf = 6.35,
      xr = W / 2 + 1.45,
      P = (x1, y1, z1, x2, y2, z2, k = 0) =>
        poles.push({ a: [x1, y1, z1], c: [x2, y2, z2], b: b + k, t: 0.12, off });
    for (let i = 0; i <= BAYS; i++) {
      const x = -W / 2 + i * BAY,
        k = i * 0.02;
      for (const z of [zf - 0.95, zf]) P(x, y - 0.2, z, x, y + H + (f === FL - 1 ? 1 : 0), z, k);
      P(x, y + H - 0.2, zf - 1.05, x, y + H - 0.2, zf + 0.12, k);
      if (i < BAYS) P(x, y, zf, x + BAY, y + H - 0.2, zf, k + 0.05);
    }
    for (const yy of [H - 0.2, H + 0.85, H + 0.45])
      P(-W / 2 - 0.3, y + yy, zf, W / 2 + 0.3, y + yy, zf, 0.08);
    P(-W / 2 - 0.3, y + H - 0.2, zf - 0.95, W / 2 + 0.3, y + H - 0.2, zf - 0.95, 0.08);
    for (let i = 0; i < BAYS; i++)
      for (const z of [zf - 0.72, zf - 0.47, zf - 0.22])
        boards.push({
          x: -W / 2 + (i + 0.5) * BAY + (rnd(i + f + z) - 0.5) * 0.12,
          y: y + H - 0.13,
          z,
          w: BAY + 0.16,
          h: 0.05,
          d: 0.23,
          b: b + 0.1 + i * 0.012,
          t: 0.1,
          up: 1.4,
          off,
        });
    for (let i = 0; i <= 3; i++) {
      const z = BACK + 0.3 + i * 2.4;
      for (const x of [xr - 0.95, xr]) P(x, y - 0.2, z, x, y + H + (f === FL - 1 ? 1 : 0), z, i * 0.02);
      P(xr - 1.05, y + H - 0.2, z, xr + 0.12, y + H - 0.2, z, i * 0.02);
      if (i < 3) {
        P(xr, y, z, xr, y + H - 0.2, z + 2.4, 0.05);
        for (const x of [xr - 0.72, xr - 0.47, xr - 0.22])
          boards.push({
            x,
            y: y + H - 0.13,
            z: z + 1.2,
            w: 0.23,
            h: 0.05,
            d: 2.56,
            b: b + 0.12,
            t: 0.1,
            up: 1.4,
            off,
          });
      }
    }
    for (const yy of [H - 0.2, H + 0.85]) P(xr, y + yy, BACK, xr, y + yy, BACK + 7.8, 0.08);
  }
  const tint = new T.Color(),
    put = (x, i, a, b, c, w, h, d) =>
      x.setMatrixAt(i, X.compose(v0.set(a, b, c), q0.identity(), s0.set(w, h, d)));
  // how each kind of thing arrives; e runs from 0 to 1
  const grow = (x, i, o, e) => put(x, i, o.x, o.y + (o.h * e) / 2, o.z, o.w, Math.max(0.001, o.h * e), o.d),
    drop = (x, i, o, e, out) =>
      put(
        x,
        i,
        o.x,
        o.y + o.up * (o.up > 1 ? lower(e) : fall(e)) + out * 2,
        o.z,
        o.w * (out ? 1 - out : 1),
        o.h,
        o.d,
      );
  many(boxMap(new T.BoxGeometry(1, 1, 1)), M.conc, cols, grow);
  many(new T.CylinderGeometry(0.018, 0.018, 1, 5), M.rust, bars, grow, { cast: false });
  many(box1, M.conc, planks, drop);
  many(boxMap(new T.BoxGeometry(0.985, 0.955, 1)), M.stone, stones, drop, {
    colour: (o, i) =>
      tint.setHSL(0.085 + rnd(i) * 0.02, 0.24 + rnd(i + 0.3) * 0.14, 0.7 + rnd(i + 0.6) * 0.13),
  });
  {
    // a pole is a unit tube turned to run from a to c
    const u = new T.Vector3(),
      q = new T.Quaternion();
    for (const o of poles) {
      u.set(...o.c).sub(v0.set(...o.a));
      o.l = u.length();
      o.q = q.setFromUnitVectors(UP, u.normalize()).clone();
      o.m = o.a.map((v, i) => (v + o.c[i]) / 2);
    }
    const pole = (x, i, o, e, out) =>
      x.setMatrixAt(
        i,
        X.compose(
          v0.set(o.m[0], o.m[1] - out * 1.6, o.m[2] + out * 1.2),
          o.q,
          s0.set(1, Math.max(0.001, o.l * e * (1 - out)), 1),
        ),
      );
    many(new T.CylinderGeometry(0.042, 0.042, 1, 6), M.pole, poles, pole);
  }
  many(box1, M.wood, boards, drop);
  // ---- doors, windows, rails, roof
  const dl = [],
    wl = [],
    rl = [];
  for (let f = 0; f < FL; f++)
    for (let i = 0; i < BAYS; i++) {
      const y = 0.27 + f * H,
        x = -W / 2 + i * BAY,
        b = 3.55 + (f * BAYS + i) * 0.05;
      dl.push({ x: x + 0.78, y: y + 1.05, z: FRONT + 0.02, w: 0.9, h: 2.08, d: 0.07, b, t: 0.14, up: 0 });
      wl.push({ x: x + 2.06, y: y + 1.53, z: FRONT + 0.02, b: b + 0.03, t: 0.14 });
    }
  const swing = (x, i, o, e) => {
    // hung on its hinge, then closed
    const a = (1 - smooth(e)) * 1.9 + (o.open || 0),
      c = Math.cos(a),
      s = Math.sin(a);
    x.setMatrixAt(
      i,
      X.compose(
        v0.set(o.x - o.w / 2 + (o.w / 2) * c, o.y, o.z + (o.w / 2) * s),
        q0.setFromAxisAngle(UP, -a),
        s0.set(o.w * Math.min(1, e * 6), o.h, o.d),
      ),
    );
  };
  const doorM = std({ roughness: 0.55, color: '#ffffff' });
  tex(doorM, 'map', 'door', true, 1);
  const doorX = many(new T.BoxGeometry(1, 1, 1), doorM, dl, swing, { colour: () => tint.set('#a9a39c') });
  const winG = join([new T.BoxGeometry(0.88, 1.14, 0.02)]),
    frameG = join(
      [
        [0, 0.55, 0.92, 0.07],
        [0, -0.55, 0.92, 0.07],
        [-0.43, 0, 0.07, 1.1],
        [0.43, 0, 0.07, 1.1],
        [0, 0, 0.05, 1.1],
        [0, 0.16, 0.86, 0.04],
      ].map(([x, y, w, h]) => move(new T.BoxGeometry(w, h, 0.09), x, y, 0)),
    ),
    hung = (x, i, o, e) => {
      const k = Math.max(0.001, smooth(e));
      x.setMatrixAt(
        i,
        X.compose(v0.set(o.x, o.y, o.z + (1 - k) * 0.6), q0.setFromAxisAngle(UP, o.r || 0), s0.set(k, k, k)),
      );
    };
  for (let f = 0; f < FL; f++)
    for (const z of [1.2, 3.6, 5.9])
      for (const s of [-1, 1])
        wl.push({
          x: s * (W / 2 + 0.01),
          y: 0.27 + f * H + 1.53,
          z: BACK + z,
          r: (s * Math.PI) / 2,
          b: 4.3 + f * 0.1,
          t: 0.14,
        });
  many(winG, M.glass, wl, hung, { cast: false });
  many(frameG, M.white, wl, hung, { cast: false });
  for (let f = 0; f < FL; f++) {
    const y = 0.27 + f * H,
      z = 5.22;
    for (let i = 0; i <= 50; i++)
      rl.push({
        x: -W / 2 - 0.1 + (i * (W + 0.2)) / 50,
        y,
        z,
        w: 0.03,
        h: 1,
        d: 0.03,
        b: 4.55 + f * 0.08 + i * 0.002,
        t: 0.1,
      });
    for (const yy of [1, 0.12])
      rl.push({ x: 0, y: y + yy, z, w: W + 0.3, h: 0.05, d: 0.07, b: 4.62 + f * 0.08, t: 0.1 });
  }
  many(new T.BoxGeometry(1, 1, 1), M.dark, rl, grow);
  const roof = [
    { x: 0, y: 0.27 + FL * H, z: 5.28, w: W + 0.5, h: 0.75, d: 0.16, b: 4.7, t: 0.2 },
    { x: 0, y: 0.27 + FL * H, z: -3.85, w: W + 0.5, h: 0.75, d: 0.16, b: 4.75, t: 0.2 },
    { x: -W / 2 - 0.17, y: 0.27 + FL * H, z: 0.72, w: 0.16, h: 0.75, d: 9.2, b: 4.8, t: 0.2 },
    { x: W / 2 + 0.17, y: 0.27 + FL * H, z: 0.72, w: 0.16, h: 0.75, d: 9.2, b: 4.85, t: 0.2 },
  ];
  many(box1, M.conc, roof, grow);
  const tankG = new T.CylinderGeometry(0.95, 0.95, 1.7, 24);
  many(
    tankG,
    M.tank,
    [-1.6, 0.8].map((x, i) => ({
      x,
      y: 0.27 + FL * H + 1.15,
      z: -1.4,
      w: 1,
      h: 1,
      d: 1,
      b: 4.95 + i * 0.12,
      t: 0.2,
      up: 4,
    })),
    drop,
  );
  // ---- the yard: sand, stones on pallets, steel, a sheet fence, a mixer truck
  {
    const heap = (x, z, rad, h, seed) => {
      const c = new T.ConeGeometry(rad, h, 26, 7),
        p = c.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = (p.getY(i) + h / 2) / h,
          a = Math.atan2(p.getZ(i), p.getX(i)),
          k = 1 + 0.1 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 7 + seed * 2);
        p.setXYZ(
          i,
          p.getX(i) * k,
          (Math.pow(clamp(t), 1.15) - 0.02) * h * (0.94 + 0.06 * Math.sin(a * 5)),
          p.getZ(i) * k,
        );
      }
      c.computeVertexNormals();
      return move(c, x, 0, z);
    };
    mesh(heap(11.2, 9.4, 2.3, 1.7, 1), M.sand);
    mesh(heap(14.1, 8.3, 1.5, 1.05, 4), M.conc);
    const st = [],
      pl = [];
    for (const [px, pz, n] of [
      [-10.6, 9.3, 4],
      [5.4, 11, 3],
      [11.4, 4.6, 4],
    ]) {
      pl.push(move(new T.BoxGeometry(1.5, 0.12, 1.2), px, 0.1, pz));
      for (let l = 0; l < n; l++)
        for (let a = 0; a < 3; a++)
          for (let c = 0; c < 4; c++)
            st.push(
              move(
                boxMap(new T.BoxGeometry(0.46, 0.27, 0.27)),
                px - 0.48 + a * 0.48 + (rnd(a + c * 3 + l) - 0.5) * 0.03,
                0.31 + l * 0.285,
                pz - 0.42 + c * 0.285,
              ),
            );
    }
    mesh(join(st), M.stone);
    mesh(join(pl), M.wood);
    const rb = [];
    for (let i = 0; i < 16; i++)
      rb.push(
        tube(
          [-2.4 + rnd(i) * 0.5, 0.08 + (i % 4) * 0.05, 10 + (i % 8) * 0.07],
          [3.1 + rnd(i + 0.4) * 0.5, 0.08 + (i % 4) * 0.05, 10.1 + (i % 8) * 0.07],
          0.025,
          5,
        ),
      );
    mesh(join(rb), M.rust);
    // iron sheet fence, as on every site in town
    const sheet = (len) => {
      const n = Math.round(len / 0.09),
        p = new T.PlaneGeometry(len, 2, n, 1),
        a = p.attributes.position;
      for (let i = 0; i < a.count; i++) a.setZ(i, 0.035 * Math.sin((a.getX(i) / 0.36) * Math.PI * 2));
      p.computeVertexNormals();
      return p;
    };
    const back = [],
      side = [];
    for (let i = 0; i < 9; i++)
      back.push(move(sheet(2.9), -12 + i * 2.95, 1.05 + (rnd(i) - 0.5) * 0.06, -8.4));
    for (let i = 0; i < 4; i++)
      side.push(move(sheet(2.9).rotateY(Math.PI / 2), 14.4, 1.05 + (rnd(i + 9) - 0.5) * 0.06, -7 + i * 2.95));
    mesh(join([...back, ...side]), M.sheet);
    const fp = [];
    for (let i = 0; i <= 9; i++)
      fp.push(move(new T.BoxGeometry(0.1, 2.3, 0.1), -13.45 + i * 2.95, 1.1, -8.52));
    mesh(join(fp), M.wood);
  }
  // the mixer truck. Its drum turns
  const truck = new T.Group(),
    drum = new T.Group();
  {
    truck.position.set(-14.5, 0, 3.6);
    truck.rotation.y = 0.06;
    g.add(truck);
    mesh(
      join([move(slab(2.1, 1.35, 1.5, 0.12), 0, 1.75, 3), move(slab(2.06, 0.75, 1.7, 0.1), 0, 0.98, 3)]),
      M.crane,
      truck,
    );
    mesh(
      join([
        move(new T.BoxGeometry(1.8, 0.66, 0.05), 0, 1.98, 3.76),
        move(new T.BoxGeometry(2.13, 0.56, 0.8), 0, 2, 3.1),
      ]),
      M.glass,
      truck,
    );
    mesh(
      join([
        move(new T.BoxGeometry(0.9, 0.24, 6.4), 0, 0.82, 0.4),
        move(new T.BoxGeometry(2, 0.16, 0.5), 0, 0.62, 3.8),
        move(new T.BoxGeometry(1.5, 1.5, 0.16), 0, 1.5, 1.7),
        move(new T.BoxGeometry(1.7, 1.3, 0.14), 0, 1.5, -1.9),
      ]),
      M.dark,
      truck,
    );
    const wh = [];
    for (const z of [3, -0.8, -2])
      for (const s of [-1, 1]) {
        const c = new T.CylinderGeometry(0.52, 0.52, 0.36, 20);
        c.rotateZ(Math.PI / 2);
        wh.push(move(c, s * 0.9, 0.52, z));
      }
    mesh(join(wh), M.tank, truck);
    const pts = [
      [0.02, -2.2],
      [0.72, -2.2],
      [0.78, -2],
      [1.22, -0.5],
      [1.24, 0.3],
      [0.82, 1.6],
      [0.02, 1.62],
    ].map((a) => new T.Vector2(...a));
    const dg = new T.LatheGeometry(pts, 30);
    dg.rotateX(Math.PI / 2);
    mesh(dg, M.cab, drum);
    // two fins wound round the drum, so the eye sees it turn
    const fin = (ph) => {
      const c = new T.CatmullRomCurve3(
        Array.from({ length: 26 }, (_, i) => {
          const t = i / 25,
            z = -1.9 + t * 3.3,
            rad = z < -0.5 ? 0.8 + ((z + 2) / 1.5) * 0.42 : z < 0.3 ? 1.235 : 1.24 - ((z - 0.3) / 1.3) * 0.42,
            a = ph + t * 5.2;
          return new T.Vector3(Math.cos(a) * rad, Math.sin(a) * rad, z);
        }),
      );
      return new T.TubeGeometry(c, 60, 0.05, 5);
    };
    mesh(join([fin(0), fin(Math.PI)]), M.crane, drum);
    drum.position.set(0, 2.15, -0.1);
    drum.rotation.x = 0.2;
    const hold = new T.Group();
    hold.add(drum);
    truck.add(hold);
  }
  // ---- a tower crane
  const lattice = (len, s, step, out, tri) => {
    // a square or three-sided frame of thin tubes along x
    for (let k = 0; k < Math.round(len / step); k++) {
      const a = k * step,
        b = a + step,
        A = tri
          ? [
              [0, s],
              [0, -s],
              [s * 1.5, 0],
            ]
          : [
              [-s, -s],
              [-s, s],
              [s, s],
              [s, -s],
            ];
      for (let i = 0; i < A.length; i++) {
        const p = A[i],
          q = A[(i + 1) % A.length];
        out.push(
          [a, ...p, b, ...p, 0.065],
          [a, ...p, a, ...q, 0.032],
          k % 2 ? [a, ...p, b, ...q, 0.032] : [b, ...p, a, ...q, 0.032],
        );
      }
    }
  };
  function crane(x, z, high, reach, mat, { yaw = 0 } = {}) {
    const c = new T.Group(),
      top = new T.Group();
    c.position.set(x, 0, z);
    g.add(c);
    const mast = [],
      L = [];
    lattice(high, 0.72, 1.44, L, false);
    for (const [a, p, q, b, u, v, rad] of L) mast.push(tube([p, a, q], [u, b, v], rad * 1.15, 5));
    mesh(join(mast), mat, c);
    mesh(move(slab(4.4, 0.5, 4.4, 0.04), 0, 0.2, 0), M.conc, c);
    top.position.y = high;
    top.rotation.y = yaw;
    c.add(top);
    const jib = [];
    L.length = 0;
    lattice(reach, 0.55, 1.2, L, true);
    for (const [a, p, q, b, u, v, rad] of L) jib.push(tube([a, p + 0.9, q], [b, u + 0.9, v], rad, 4));
    L.length = 0;
    lattice(7.2, 0.55, 1.2, L, false);
    for (const [a, p, q, b, u, v, rad] of L)
      jib.push(tube([-a, p * 0.4 + 1.1, q], [-b, u * 0.4 + 1.1, v], rad, 4));
    // the peak and the ties that hold the arms
    for (const s of [-0.5, 0.5])
      jib.push(tube([-0.6, 0.9, s], [0, 5.4, 0], 0.07), tube([0.6, 0.9, s], [0, 5.4, 0], 0.07));
    jib.push(
      tube([0, 5.4, 0], [reach * 0.42, 1.75, 0], 0.035, 4),
      tube([0, 5.4, 0], [reach * 0.82, 1.75, 0], 0.035, 4),
      tube([0, 5.4, 0], [-6.6, 1.3, 0], 0.035, 4),
    );
    jib.push(move(new T.CylinderGeometry(0.95, 0.95, 0.5, 20), 0, 0.42, 0));
    mesh(join(jib), mat, top);
    mesh(join([-6.6, -5.9, -5.2].map((a) => move(slab(0.6, 1.9, 1.5, 0.04), a, 0.2, 0))), M.conc, top);
    mesh(move(slab(1.2, 1.5, 1.1, 0.08), 0.9, 0.1, 1.05), M.cab, top);
    mesh(
      join([
        move(new T.BoxGeometry(0.05, 0.85, 0.9), 1.5, 0.25, 1.05),
        move(new T.BoxGeometry(1, 0.7, 0.05), 0.95, 0.3, 1.61),
      ]),
      M.glass,
      top,
    );
    const trolley = mesh(
      join([
        move(new T.BoxGeometry(0.9, 0.18, 1.1), 0, 0.72, 0),
        move(new T.CylinderGeometry(0.16, 0.16, 0.7, 12).rotateX(Math.PI / 2), 0, 0.55, 0),
      ]),
      M.dark,
      top,
    );
    // ropes: two down to the hook, four to the load
    const ropeG = new T.CylinderGeometry(0.022, 0.022, 1, 4),
      ropes = new T.InstancedMesh(ropeG, M.dark, 6);
    ropes.frustumCulled = false;
    g.add(ropes);
    const hook = mesh(
      join([slab(0.34, 0.5, 0.26, 0.05), move(new T.TorusGeometry(0.13, 0.04, 6, 12, 4.4), 0, -0.4, 0)]),
      mat,
    );
    return { c, top, trolley, ropes, hook, high, reach, yaw, wy: 0, ex: reach * 0.6, vx: 0, len: 6, vl: 0 };
  }
  const A = crane(-10.4, -5.2, 18.72, 22.8, M.crane, { yaw: -0.5 }),
    B2 = crane(13.6, -14.5, 20.16, 20.4, M.crane2, { yaw: 2.75 });
  // what hangs on the hook
  const loads = new T.Group(),
    cargo = [];
  g.add(loads);
  {
    const a = [];
    for (let l = 0; l < 3; l++)
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 4; k++)
          a.push(
            move(
              boxMap(new T.BoxGeometry(0.46, 0.27, 0.27)),
              -0.48 + i * 0.48,
              -0.78 + l * 0.285,
              -0.42 + k * 0.285,
            ),
          );
    const one = new T.Group();
    mesh(join(a), M.stone, one);
    mesh(move(new T.BoxGeometry(1.5, 0.12, 1.2), 0, -0.98, 0), M.wood, one);
    const two = new T.Group();
    mesh(move(slab(4.6, 0.24, 1.38, 0.02), 0, -0.9, 0), M.conc, two);
    const three = new T.Group(),
      b = [];
    for (let i = 0; i < 22; i++)
      b.push(
        tube(
          [-2.9, -0.9 + (i % 5) * 0.055, -0.14 + Math.floor(i / 5) * 0.06],
          [2.9 + rnd(i) * 0.25, -0.9 + (i % 5) * 0.055, -0.14 + Math.floor(i / 5) * 0.06],
          0.024,
          5,
        ),
      );
    mesh(join(b), M.rust, three);
    cargo.push(one, two, three);
    cargo.forEach((c, i) => {
      c.userData.w = [0.62, 1.9, 2.1][i];
      c.visible = false;
      loads.add(c);
    });
  }
  // The load. p: where it is, v: how fast it goes. Weight pulls it down, the rope holds it at one length.
  const swingOf = () => ({ p: new T.Vector3(), v: new T.Vector3(), yaw: 0, spin: 0 }),
    LA = swingOf(),
    LB = swingOf(),
    pivot = new T.Vector3(),
    d3 = new T.Vector3(),
    rope = (x, i, a, b) => {
      d3.copy(b).sub(a);
      const l = d3.length() || 0.001;
      x.setMatrixAt(
        i,
        X.compose(
          v0.copy(a).add(b).multiplyScalar(0.5),
          q0.setFromUnitVectors(UP, d3.divideScalar(l)),
          s0.set(1, l, 1),
        ),
      );
    },
    hang = (k) =>
      pivot.set(
        k.c.position.x + Math.cos(k.yaw) * k.ex,
        k.high + 0.5,
        k.c.position.z - Math.sin(k.yaw) * k.ex,
      ),
    // a motor speeds up, holds its speed, and slows down in time to stop at the right place
    drive = (x, v, to, max, acc, dt) => {
      const d = to - x,
        want = Math.sign(d) * Math.min(max, Math.sqrt(2 * acc * 0.8 * Math.abs(d)));
      v += clamp2(want - v, acc * dt);
      return [x + v * dt, v];
    },
    clamp2 = (v, m) => Math.max(-m, Math.min(m, v));
  const pend = (k, w, dt) => {
    // small steps keep the swing true on a slow phone
    const n = Math.max(1, Math.ceil(dt / 0.004)),
      h = dt / n;
    hang(k);
    for (let i = 0; i < n; i++) {
      w.v.y -= 9.81 * h;
      // air, and a careful driver: winding in the rope would make any swing grow
      w.v.multiplyScalar(1 - (0.3 + 3 * Math.max(0, -k.vl / k.len)) * h);
      const old = d3.copy(w.p);
      const ox = old.x,
        oy = old.y,
        oz = old.z;
      w.p.addScaledVector(w.v, h);
      d3.copy(w.p).sub(pivot);
      const l = d3.length();
      // the rope is always tight: the load can swing, but it cannot float or fly over the arm
      w.p.copy(pivot).addScaledVector(d3, k.len / l);
      w.v.set((w.p.x - ox) / h, (w.p.y - oy) / h, (w.p.z - oz) / h);
      // past 24 degrees the driver slows it down
      const low = (pivot.y - w.p.y) / k.len;
      if (low < 0.91) w.v.multiplyScalar(1 - Math.min(0.5, (0.91 - low) * 40 * h));
      if (low < 0.5) {
        w.p.set(pivot.x, pivot.y - k.len, pivot.z);
        w.v.set(0, 0, 0);
      }
    }
    w.spin += (-(w.yaw + k.yaw) * 0.5 - w.spin * 0.35) * dt;
    w.yaw += w.spin * dt;
  };
  for (const [k, w] of [
    [A, LA],
    [B2, LB],
  ]) {
    hang(k);
    w.p.copy(pivot);
    w.p.y -= k.len;
    w.yaw = -k.yaw;
  }
  const up3 = new T.Vector3(),
    p1 = new T.Vector3(),
    p2 = new T.Vector3(),
    qa = new T.Quaternion(),
    qb = new T.Quaternion();
  const dress = (k, w, load) => {
    k.top.rotation.y = k.yaw;
    k.trolley.position.x = k.ex;
    hang(k);
    // hook block follows the rope's own direction
    up3.copy(pivot).sub(w.p).normalize();
    qa.setFromUnitVectors(UP, up3);
    qb.setFromAxisAngle(UP, w.yaw + (load ? 0 : k.yaw));
    k.hook.position.copy(w.p);
    k.hook.quaternion.copy(qa);
    for (const s of [0, 1]) {
      const o = s ? 0.11 : -0.11;
      p1.copy(pivot);
      p1.x += Math.cos(k.yaw) * o;
      p1.z -= Math.sin(k.yaw) * o;
      p2.set(o, 0.22, 0).applyQuaternion(qa).add(w.p);
      rope(k.ropes, s, p1, p2);
    }
    if (load) {
      load.position.copy(w.p);
      load.position.addScaledVector(up3, -1.1);
      load.quaternion.copy(qa).multiply(qb);
    }
    for (let i = 0; i < 4; i++) {
      p1.set(0, -0.42, 0).applyQuaternion(qa).add(w.p);
      if (load) {
        const u = load.userData.w;
        p2.set(i & 1 ? u : -u, -0.72, i & 2 ? 0.3 : -0.3)
          .applyQuaternion(load.quaternion)
          .add(load.position);
      } else p2.copy(p1);
      rope(k.ropes, 2 + i, p1, p2);
    }
    k.ropes.instanceMatrix.needsUpdate = true;
  };
  // ---- the crane's work: lift from the yard, carry, set down on the top floor, come back
  const job = { step: 0, n: 0, wait: 0, hand: 0 },
    YARD = [
      [5.4, 11],
      [2, 9.4],
      [0.4, 10.1],
    ],
    polar = (x, z) => {
      const dx = x - A.c.position.x,
        dz = z - A.c.position.z;
      return [Math.atan2(-dz, dx), clamp(Math.hypot(dx, dz) / A.reach) * A.reach];
    },
    near = (a, b) => {
      while (a - b > Math.PI) a -= Math.PI * 2;
      while (b - a > Math.PI) a += Math.PI * 2;
      return a;
    };
  let goalYaw = A.yaw,
    goalEx = A.ex,
    goalLen = A.len,
    load = null;
  const roofY = () => 0.27 + clamp(Math.floor(B + 0.05) / FL) * FL * H; // the level the load must clear
  function work(dt) {
    job.wait -= dt;
    const c = job.n % 3,
      tx = -4 + rnd(job.n + 0.5) * 8,
      tz = -1.5 + rnd(job.n + 0.8) * 3,
      still_ = Math.abs(A.wy) < 0.02 && Math.abs(A.vx) < 0.1 && Math.abs(A.vl) < 0.1,
      there = Math.abs(goalYaw - A.yaw) < 0.03 && Math.abs(goalEx - A.ex) < 0.2,
      deep = Math.abs(goalLen - A.len) < 0.15,
      high = A.high - Math.min(A.high - 4, roofY() + 6.5);
    if (job.hand > 0) {
      // someone tapped the site: the crane goes there first
      job.hand -= dt;
      goalLen = Math.min(high, A.high - 5);
    } else if (job.step === 0) {
      [goalYaw, goalEx] = polar(...YARD[c]);
      goalYaw = near(goalYaw, A.yaw);
      goalLen = high;
      if (there && still_) job.step = 1;
    } else if (job.step === 1) {
      goalLen = A.high - 1.7;
      if (deep && still_) {
        load = cargo[c];
        load.visible = true;
        job.step = 2;
        job.wait = 0.9;
      }
    } else if (job.step === 2 && job.wait < 0) {
      goalLen = high;
      if (deep) job.step = 3;
    } else if (job.step === 3) {
      [goalYaw, goalEx] = polar(tx, tz);
      goalYaw = near(goalYaw, A.yaw);
      if (there && still_) job.step = 4;
    } else if (job.step === 4) {
      goalLen = A.high - roofY() - 2;
      if (deep && still_) {
        if (load) load.visible = false;
        load = null;
        job.n++;
        job.step = 5;
        job.wait = 0.6;
      }
    } else if (job.step === 5 && job.wait < 0) {
      goalLen = high;
      if (deep) job.step = 0;
    }
    [A.yaw, A.wy] = drive(A.yaw, A.wy, goalYaw, 0.22, 0.05, dt);
    [A.ex, A.vx] = drive(A.ex, A.vx, goalEx, 1.9, 0.55, dt);
    [A.len, A.vl] = drive(A.len, A.vl, goalLen, 3.4, 2.4, dt);
    pend(A, LA, dt);
    // the far crane only turns, slowly
    const want = 2.75 + 0.4 * Math.sin(clock * 0.09);
    [B2.yaw, B2.wy] = drive(B2.yaw, B2.wy, want, 0.12, 0.06, dt);
    B2.ex = 13 + 3 * Math.sin(clock * 0.13);
    B2.len = 9 + 3 * Math.sin(clock * 0.07);
    pend(B2, LB, dt);
  }
  // ---- people on the site, small and busy
  const crew = [
      { f: -1, x: -9, z: 8.2, a: 6, ph: 0, v: '#f26a1b' },
      { f: -1, x: 6.4, z: 9, a: 3.4, ph: 2, v: '#d9e021' },
      { f: 0, x: 3, z: 1.6, a: 2.2, ph: 1.2, v: '#d9e021' },
      { f: 9, x: -3, z: 2.4, a: 3, ph: 3.1, v: '#f26a1b' },
      { f: 9, x: 3.4, z: -1.6, a: 2.6, ph: 4.4, v: '#d9e021' },
      { f: 7, x: 0, z: 5.87, a: 5.4, ph: 5.2, v: '#f26a1b' },
    ],
    CN = crew.length,
    part = (geo, m, n = 1, colour) => {
      const x = new T.InstancedMesh(geo, m, CN * n);
      x.castShadow = true;
      x.receiveShadow = true;
      x.frustumCulled = false;
      if (colour)
        for (let i = 0; i < CN * n; i++) x.setColorAt(i, tint.set(colour(crew[Math.floor(i / n)], i)));
      g.add(x);
      return x;
    },
    cloth = std({ roughness: 0.9 }),
    skin = std({ color: '#6b4430', roughness: 0.8 }),
    body = part(new T.CapsuleGeometry(0.17, 0.36, 4, 10).scale(1.12, 1, 0.8), cloth, 1, (o) => o.v),
    head = part(new T.SphereGeometry(0.115, 12, 10), skin),
    hat = part(
      join([
        new T.SphereGeometry(0.15, 14, 8, 0, 7, 0, 1.6),
        move(new T.CylinderGeometry(0.19, 0.19, 0.02, 16), 0, 0, 0.03),
      ]),
      cloth,
      1,
      (o, i) => (i % 3 ? '#f7f5ef' : '#f2c21b'),
    ),
    leg = part(
      move(new T.CapsuleGeometry(0.075, 0.62, 3, 8), 0, -0.38, 0),
      std({ color: '#2f3b57', roughness: 0.9 }),
      2,
    ),
    arm = part(move(new T.CapsuleGeometry(0.052, 0.46, 3, 8), 0, -0.26, 0), cloth, 2, (o) => o.v),
    E = new T.Euler(),
    base = new T.Matrix4(),
    loc = new T.Matrix4();
  const walk = (t) => {
    crew.forEach((o, i) => {
      const top = Math.max(0, Math.min(FL, Math.floor(B - 0.02))),
        lv = o.f === 9 ? top : o.f === 7 ? Math.max(0, Math.min(FL - 1, Math.floor(B - 0.9))) : o.f,
        y = o.f < 0 ? 0.02 : 0.27 + lv * H + (o.f === 7 ? H - 0.1 : 0),
        gone = (o.f === 7 && B > 5) || (o.f >= 0 && o.f !== 7 && B > 5.1),
        // walk, stop to work, walk back
        T0 = 15 + i * 2,
        u = ((t + o.ph * 5) % T0) / T0,
        s = u < 0.3 ? smooth(u / 0.3) : u < 0.5 ? 1 : u < 0.8 ? 1 - smooth((u - 0.5) / 0.3) : 0,
        going = u < 0.3 || (u > 0.5 && u < 0.8),
        x = o.x + (s * 2 - 1) * o.a * 0.5,
        face = u < 0.42 ? Math.PI / 2 : u < 0.5 ? 0.2 : u < 0.9 ? -Math.PI / 2 : 0.2,
        st = (x * Math.PI * 2) / 1.35, // one stride for every 1.35 m, so feet do not slide
        am = going ? 0.5 * Math.min(1, 4 * s * (1 - s) + 0.35) : 0,
        bend = going ? 0 : 0.42 + 0.12 * Math.sin(t * 5.2 + i),
        k = gone ? 0.0001 : 1;
      base.compose(
        v0.set(x, y + 0.02 + Math.abs(Math.sin(st)) * 0.03 * (going ? 1 : 0), o.z),
        q0.setFromEuler(E.set(0, face, 0)),
        s0.set(k, k, k),
      );
      const p = (m, j, a, b, c, rx) =>
        m.setMatrixAt(
          j,
          X.multiplyMatrices(
            base,
            loc.compose(v0.set(a, b, c), q0.setFromEuler(E.set(rx, 0, 0)), s0.set(1, 1, 1)),
          ),
        );
      p(body, i, 0, 1.16, bend * 0.16, bend * 0.6);
      p(head, i, 0, 1.6 - bend * 0.08, bend * 0.32, bend * 0.5);
      p(hat, i, 0, 1.65 - bend * 0.08, bend * 0.34, bend * 0.5);
      p(leg, i * 2, -0.09, 0.88, 0, Math.sin(st) * am);
      p(leg, i * 2 + 1, 0.09, 0.88, 0, -Math.sin(st) * am);
      p(
        arm,
        i * 2,
        -0.24,
        1.4,
        bend * 0.2,
        -Math.sin(st) * am * 0.8 - (going ? 0 : 0.9 + 0.35 * Math.sin(t * 5.2 + i)),
      );
      p(
        arm,
        i * 2 + 1,
        0.24,
        1.4,
        bend * 0.2,
        Math.sin(st) * am * 0.8 - (going ? 0 : 0.9 + 0.35 * Math.sin(t * 5.2 + i + 0.7)),
      );
    });
    for (const m of [body, head, hat, leg, arm]) m.instanceMatrix.needsUpdate = true;
  };
  // ---- the building's own clock
  let B = still ? at : from,
    goal = at,
    clock = 0,
    painted = -1;
  const stand = (all) => {
    let moved = false;
    for (const { x, list, how, was } of sets) {
      let ch = false;
      for (let i = 0; i < list.length; i++) {
        const o = list[i],
          e = clamp((B - o.b) / o.t),
          out = o.off ? clamp((B - o.off) / 0.22) : 0,
          key = e + out * 2 + (o.open || 0) * 4;
        if (!all && key === was[i]) continue;
        was[i] = key;
        ch = true;
        if (e <= 0 || out >= 1) x.setMatrixAt(i, X.makeScale(0, 0, 0));
        else how(x, i, o, e, out);
      }
      if (ch) {
        x.instanceMatrix.needsUpdate = true;
        moved = true;
      }
    }
    return moved;
  };
  // doors take their colour one after the other, as the rent comes in
  const order = dl.map((_, i) => i).sort((a, b) => rnd(a + 0.37) - rnd(b + 0.37));
  const paint = () => {
    const n = Math.round(clamp((B - 5.15) / 0.75) * dl.length);
    if (n === painted) return;
    painted = n;
    let paid = 0;
    order.forEach((d, k) => {
      const s = doors[d] || 'paid',
        on = k < n;
      if (on && s === 'paid') paid++;
      doorX.setColorAt(d, tint.set(on ? DOORS[s] : '#a9a39c'));
    });
    doorX.instanceColor.needsUpdate = true;
    onDoors?.(paid, n === dl.length);
    dirty = true;
  };
  // ---- looking at it
  let ry = -0.5,
    ty = -0.5,
    drag = null,
    side = 0;
  const size = () => {
      const w = host.clientWidth || 1,
        h = host.clientHeight || 1,
        tall = w / h < 0.9;
      r.setSize(w, h, false);
      cam.aspect = w / h;
      const need = tall ? Math.max(27, 47 * (w / h)) : Math.max(small ? 38 : 50, 29.5 * (w / h)), // metres across the picture
        dist = need / 2 / Math.tan((cam.fov * Math.PI) / 360) / Math.max(cam.aspect, tall ? 0 : 1.25);
      cam.position.set(0, 9 + dist * 0.17, dist);
      cam.lookAt(0, tall ? 10.8 : 10.6, 0);
      // leave the words their own room: to the right on a wide screen, below them on a phone
      if (tall) cam.setViewOffset(w, h, w * 0.02, -h * (small ? 0.02 : 0.2), w, h);
      else cam.setViewOffset(w, h, -w * (small ? 0 : 0.17), -h * 0.04, w, h);
      cam.updateProjectionMatrix();
      dirty = true;
    },
    ray = new T.Raycaster(),
    flat = new T.Plane(UP, 0),
    m2 = new T.Vector2(),
    tapped = (e) => {
      const b = cv.getBoundingClientRect();
      m2.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
      ray.setFromCamera(m2, cam);
      flat.constant = -(B > 1 ? roofY() * 0.5 : 0);
      if (!ray.ray.intersectPlane(flat, p1)) return;
      g.worldToLocal(p1);
      [goalYaw, goalEx] = polar(p1.x, p1.z);
      goalYaw = near(goalYaw, A.yaw);
      goalEx = Math.max(4, goalEx);
      job.hand = 7;
      host.dispatchEvent(new CustomEvent('crane'));
    };
  const down = (e) => (drag = { x: e.clientX, y: e.clientY, from: ty, far: 0 }),
    mv = (e) => {
      if (!drag) return;
      drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
      if (Math.abs(e.clientX - drag.x) > 6) ty = drag.from + (e.clientX - drag.x) * 0.006;
      side = ty + 0.5;
    },
    up = (e) => {
      if (drag && drag.far < 8) tapped(e);
      drag = null;
    },
    off = () => (drag = null);
  cv.addEventListener('pointerdown', down);
  addEventListener('pointermove', mv);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', off);
  let raf = 0,
    last = 0,
    vis = true,
    slow = 0,
    count = 0;
  const step = (dt) => {
      clock += dt;
      // the work never jumps: even a fast scroll builds at a speed the eye can follow
      const gap = goal - B;
      if (still) B = goal;
      else if (Math.abs(gap) > 0.0004)
        B += clamp2(gap * Math.min(1, dt * 2.6), dt * (Math.abs(gap) > 1.2 ? 1.7 : 0.62));
      ty = drag ? ty : -0.5 + side + (B - at) * 0.1;
      ry += (ty - ry) * Math.min(1, dt * 5);
      g.rotation.y = ry;
      const m = stand();
      paint();
      if (!still) {
        work(dt);
        drum.rotation.z -= dt * 0.9;
      }
      dress(A, LA, load);
      dress(B2, LB, null);
      walk(still ? 4 : clock);
      return m;
    },
    draw = () => {
      if (!lite || count % 2 === 0 || dirty) r.shadowMap.needsUpdate = true;
      count++;
      dirty = false;
      r.render(sc, cam);
    },
    frame = (now) => {
      if (!alive) return;
      if (!host.isConnected) return dispose();
      if (!vis) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016,
        real = last ? now - last : 16;
      last = now;
      step(dt);
      if (!still || dirty || Math.abs(ty - ry) > 0.001) draw();
      // a phone that struggles gets fewer pixels, never a stutter
      if (real > 34 && real < 400) slow++;
      else slow = Math.max(0, slow - 0.5);
      if (slow > 40 && r.getPixelRatio() > 1) {
        r.setPixelRatio(Math.max(1, r.getPixelRatio() - 0.5));
        size();
        slow = 0;
      }
      raf = requestAnimationFrame(frame);
    },
    wake = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (vis && !document.hidden) raf = requestAnimationFrame(frame);
    },
    ro = new ResizeObserver(size),
    ob = new IntersectionObserver((e) => {
      vis = e[0].isIntersecting;
      wake();
    });
  function dispose() {
    if (!alive) return;
    alive = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    ob.disconnect();
    document.removeEventListener('visibilitychange', wake);
    removeEventListener('pointermove', mv);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', off);
    sc.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose?.();
    });
    Object.values(maps).forEach((t) => t.dispose());
    skyT.dispose();
    r.dispose();
    r.forceContextLoss();
    cv.remove();
  }
  size();
  stand(true);
  paint();
  // the crane is already busy when the page opens
  for (let i = 0; i < (still ? 0 : 260); i++) work(0.03);
  ro.observe(host);
  ob.observe(host);
  document.addEventListener('visibilitychange', wake);
  return {
    build: (v) => (goal = v),
    dispose,
    // for the tests and for making the still pictures
    pose(v, yaw = 0, secs = 0) {
      cancelAnimationFrame(raf);
      vis = false;
      B = goal = v;
      side = yaw;
      for (let i = 0; i < secs * 30; i++) work(1 / 30);
      ry = ty = -0.5 + side + (B - at) * 0.1;
      step(0.001);
      dirty = true;
      draw();
      return {
        rope: LA.p.distanceTo(hang(A)),
        len: A.len,
        swing: Math.hypot(LA.p.x - pivot.x, LA.p.z - pivot.z),
        calls: r.info.render.calls,
        triangles: r.info.render.triangles,
      };
    },
  };
}
