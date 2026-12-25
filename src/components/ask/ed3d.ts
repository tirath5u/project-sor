// The three.js type package is not installed here; this file was checked with it separately.
/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
/**
 * Ed, the Ask Ed hedgehog. A real-time three.js mascot built only from generated geometry.
 * Framework-free: mountEd(canvas) and drive the returned handle.
 */
import {
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Euler,
  Group,
  HemisphereLight,
  InstancedMesh,
  LatheGeometry,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  PCFShadowMap,
  PMREMGenerator,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Scene,
  SphereGeometry,
  Texture,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { WebGLRenderTarget } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type EdMood = "idle" | "listening" | "thinking" | "answering";
export interface EdHandle {
  setMood(m: EdMood): void;
  lookAt(x: number, y: number): void;
  hop(): void;
  resize(): void;
  dispose(): void;
}
export interface EdOptions {
  reducedMotion?: boolean;
  /** "figure" (default) frames all of Ed; "head" is a close-up for avatars. */
  framing?: "figure" | "head";
}

/* ------------------------------------------------------------------ palette */
const C = {
  cream: "#fff1da",
  creamDeep: "#ffdcb0",
  fur: "#9a6140",
  furDark: "#5a3523",
  spikeTip: "#ffdcaa",
  paw: "#eab987",
  blush: "#ff9a7a",
  navy: "#1d2a63",
  navyLapel: "#2b3d86",
  trouser: "#141d45",
  shirt: "#fffdf8",
  marigold: "#ffb627",
  cobalt: "#2f5bea",
  coral: "#ff6b57",
  page: "#fff3d9",
  ink: "#17182b",
  mouth: "#7a2030",
  tongue: "#ff8577",
} as const;

/* ------------------------------------------------------------------ helpers */
const DEG = Math.PI / 180;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const v3 = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth interpolation through [x, y] stops. */
function curve(stops: ReadonlyArray<readonly [number, number]>, x: number): number {
  const first = stops[0]!;
  const last = stops[stops.length - 1]!;
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];
  let i = 0;
  while (x > stops[i + 1]![0]) i++;
  const p1 = stops[i]!,
    p2 = stops[i + 1]!,
    p0 = stops[i - 1] ?? p1,
    p3 = stops[i + 2] ?? p2;
  const h = p2[0] - p1[0];
  const t = (x - p1[0]) / h;
  const m1 = p2[0] === p0[0] ? 0 : ((p2[1] - p0[1]) / (p2[0] - p0[0])) * h;
  const m2 = p3[0] === p1[0] ? 0 : ((p3[1] - p1[1]) / (p3[0] - p1[0])) * h;
  const t2 = t * t,
    t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * p1[1] +
    (t3 - 2 * t2 + t) * m1 +
    (3 * t2 - 2 * t3) * p2[1] +
    (t3 - t2) * m2
  );
}

/** Closed surface whose pole points at +z, with a seamless front-projected UV. */
function frontSphere(
  rings: number,
  segs: number,
  uvMax: number,
  fn: (d: Vector3) => Vector3,
): BufferGeometry {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  const push = (a: number, p: number): void => {
    const d = v3(Math.sin(a) * Math.cos(p), Math.sin(a) * Math.sin(p), Math.cos(a));
    const q = fn(d);
    pos.push(q.x, q.y, q.z);
    const r = 0.5 * Math.min(1, a / uvMax);
    uv.push(0.5 + r * Math.cos(p), 0.5 + r * Math.sin(p));
  };
  push(0, 0);
  for (let i = 1; i < rings; i++)
    for (let j = 0; j < segs; j++) push((i / rings) * Math.PI, (j / segs) * Math.PI * 2);
  push(Math.PI, 0);
  const at = (i: number, j: number): number => 1 + (i - 1) * segs + (j % segs);
  const end = 1 + (rings - 1) * segs;
  for (let j = 0; j < segs; j++) {
    idx.push(0, at(1, j), at(1, j + 1));
    for (let i = 1; i < rings - 1; i++)
      idx.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1));
    idx.push(at(rings - 1, j), end, at(rings - 1, j + 1));
  }
  return makeGeo(pos, idx, uv);
}

function makeGeo(pos: number[], idx: number[], uv?: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  if (uv) g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Rectangular patch from a parametric function; u and v run 0..1. */
function patch(
  nu: number,
  nv: number,
  fn: (u: number, v: number) => Vector3,
  flip = false,
): BufferGeometry {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const p = fn(i / nu, j / nv);
      pos.push(p.x, p.y, p.z);
      uv.push(i / nu, j / nv);
    }
  const w = nu + 1;
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * w + i,
        b = a + 1,
        c = a + w,
        d = c + 1;
      if (flip) idx.push(a, d, b, a, c, d);
      else idx.push(a, b, d, a, d, c);
    }
  return makeGeo(pos, idx, uv);
}

function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (g) draw(g);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/* ------------------------------------------------------------- body surfaces */
const EYE_AX = 25,
  EYE_AY = 11;
const SNOUT = v3(0, -0.25, 1).normalize();

/** Head surface in head space (origin at skull centre). */
function headPoint(d: Vector3, out: Vector3 = v3(0, 0, 0)): Vector3 {
  out.set(d.x * 0.95, d.y * (d.y > 0 ? 0.84 : 0.74), d.z * 0.8);
  const cheek = (x: number): number =>
    Math.exp(-(((d.x - x) ** 2 + (d.y + 0.42) ** 2) / 0.13)) * smooth(0, 0.5, d.z);
  const k = 0.085 * (cheek(0.58) + cheek(-0.58));
  out.x += d.x * k;
  out.y += d.y * k;
  out.z += d.z * k;
  const a = Math.acos(clamp(d.dot(SNOUT), -1, 1));
  const g = 0.24 * Math.exp(-((a / 0.34) ** 2)) + 0.16 * Math.exp(-((a / 0.18) ** 2));
  out.z += g;
  out.y += g * 0.12;
  return out;
}
/** Direction from horizontal and vertical angles in degrees. */
const dirDeg = (ax: number, ay: number): Vector3 =>
  v3(
    Math.sin(ax * DEG) * Math.cos(ay * DEG),
    Math.sin(ay * DEG),
    Math.cos(ax * DEG) * Math.cos(ay * DEG),
  );

/** Mask edge and first spike row, as angle from +z (deg) by azimuth (deg, -90 = chin, 90 = crown). */
const MASK: ReadonlyArray<readonly [number, number]> = [
  [-90, 88],
  [-40, 74],
  [0, 66],
  [35, 58],
  [62, 50],
  [78, 40],
  [90, 34],
];
const HAIR: ReadonlyArray<readonly [number, number]> = [
  [-90, 150],
  [-55, 125],
  [-30, 96],
  [0, 80],
  [35, 68],
  [65, 57],
  [90, 50],
];
const foldAz = (deg: number): number => {
  let a = ((deg + 540) % 360) - 180;
  if (a < -90) a = -180 - a;
  if (a > 90) a = 180 - a;
  return a;
};

const TORSO: ReadonlyArray<readonly [number, number]> = [
  [0.2, 0.4],
  [0.3, 0.56],
  [0.5, 0.665],
  [0.72, 0.675],
  [0.98, 0.58],
  [1.2, 0.45],
  [1.42, 0.3],
];
const torsoPoint = (th: number, y: number, off: number): Vector3 => {
  const r = curve(TORSO, y) + off;
  return v3(Math.sin(th) * r, y, Math.cos(th) * r * 0.9);
};
const BUTTON_Y = 0.62;
const openAngle = (y: number): number =>
  y > BUTTON_Y
    ? 0.012 + 0.74 * smooth(BUTTON_Y - 0.05, 1.42, y) * 1.0
    : 0.012 + 0.42 * Math.pow((BUTTON_Y - y) / 0.36, 1.6);

/* -------------------------------------------------------------------- poses */
const POSE0 = {
  lean: 0,
  yaw: 0,
  roll: 0,
  sink: 0,
  hPitch: 0,
  hYaw: 0,
  hRoll: 0,
  gx: 0,
  gy: 0,
  lid: 0.24,
  squint: 0,
  browY: 0,
  browTilt: 0,
  browSkew: 0,
  mouth: 0,
  glasses: 0,
  hx: -0.86,
  hy: 0.71,
  hz: 0.8,
  ex: -1.16,
  ey: 0.34,
  ez: 0.34,
  twist: Math.PI,
  bend: 0,
  curl: 0.25,
  bx: -0.68,
  by: 0.94,
  bz: 0.76,
  follow: 1,
};
type Pose = typeof POSE0;
type PoseKey = keyof Pose;
const KEYS = Object.keys(POSE0) as PoseKey[];
interface PoseDef {
  p: Partial<Pose>;
  book: Quaternion;
}

const quat = (yaw: number, pitch: number, roll: number): Quaternion =>
  new Quaternion().setFromEuler(new Euler(pitch, yaw, roll, "YXZ"));
const BOOK_HELD = quat(Math.PI - 0.42, -0.72, 0);
const BOOK_READ = quat(Math.PI - 0.24, -0.86, 0);
const BOOK_ON_STACK = quat(-0.3, -1.12, 0.06);
const ON_STACK: Partial<Pose> = { bx: 0.8, by: 1.19, bz: 0.62 };

const POSES: Record<EdMood | "tie" | "specs", PoseDef> = {
  idle: { p: { hYaw: 0.05, hRoll: 0.03, yaw: 0.04 }, book: BOOK_HELD },
  listening: {
    p: {
      lean: 0.15,
      hPitch: 0.16,
      hRoll: -0.2,
      hYaw: -0.04,
      gy: -0.45,
      browY: 0.045,
      browSkew: 0.05,
      lid: 0.06,
      follow: 0.45,
      sink: 0.02,
    },
    book: BOOK_HELD,
  },
  thinking: {
    p: {
      lean: 0.04,
      yaw: -0.12,
      hPitch: 0.2,
      hYaw: -0.26,
      hRoll: 0.05,
      gx: -0.2,
      gy: -0.62,
      lid: 0.26,
      browY: -0.015,
      browTilt: -0.2,
      follow: 0.12,
      hx: -0.54,
      hy: 0.69,
      hz: 1.02,
      ex: -1.12,
      ey: 0.34,
      ez: 0.5,
      bx: -0.36,
      by: 0.98,
      bz: 0.98,
    },
    book: BOOK_READ,
  },
  answering: {
    p: {
      ...ON_STACK,
      hPitch: -0.05,
      hRoll: 0.07,
      yaw: 0.06,
      browY: 0.05,
      browTilt: 0.12,
      lid: 0.06,
      squint: 0.2,
      mouth: 0.75,
      hx: -1.05,
      hy: 1.32,
      hz: 0.52,
      ex: -0.98,
      ey: 0.68,
      ez: 0.36,
      curl: 0.06,
      twist: 0.1,
      follow: 0.9,
    },
    book: BOOK_ON_STACK,
  },
  tie: {
    p: {
      ...ON_STACK,
      hPitch: 0.1,
      gy: -0.4,
      browTilt: -0.12,
      lid: 0.12,
      hx: -0.12,
      hy: 0.98,
      hz: 0.76,
      ex: -0.98,
      ey: 0.62,
      ez: 0.62,
      curl: 0.5,
      follow: 0.4,
    },
    book: BOOK_ON_STACK,
  },
  specs: {
    p: {
      ...ON_STACK,
      hPitch: 0.03,
      hYaw: -0.05,
      browY: 0.04,
      hx: -0.88,
      hy: 1.84,
      hz: 0.92,
      ex: -1.2,
      ey: 0.95,
      ez: 0.62,
      curl: 0.3,
      glasses: 0.03,
      follow: 0.5,
    },
    book: BOOK_ON_STACK,
  },
};

/* ================================================================= mountEd */
export function mountEd(canvas: HTMLCanvasElement, options: EdOptions = {}): EdHandle {
  const still = options.reducedMotion === true;
  const headshot = options.framing === "head";
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 0.8, 1, 40);
  const textures: Texture[] = [];
  const tex = <T extends Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  /* ---- lighting: a small generated photo studio for reflections plus three lamps */
  const envTarget: WebGLRenderTarget = (() => {
    const studio = new Scene();
    const box = (
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      col: string,
      k: number,
      side?: typeof BackSide,
    ): void => {
      const m = new MeshBasicMaterial({ color: new Color(col).multiplyScalar(k) });
      if (side !== undefined) m.side = side;
      const b = new Mesh(new BoxGeometry(w, h, d), m);
      b.position.set(x, y, z);
      b.lookAt(0, 0, 0);
      studio.add(b);
    };
    const room = new Mesh(
      new SphereGeometry(12, 16, 12),
      new MeshBasicMaterial({ color: new Color("#e6e4ee").multiplyScalar(0.8), side: BackSide }),
    );
    studio.add(room);
    box(5, 5, 0.1, -5, 6, 6, "#fff4e2", 9);
    box(2.2, 6, 0.1, 8, 3, 3, "#e6eeff", 4);
    box(8, 3, 0.1, 0, 5, -8, "#ffffff", 4);
    box(14, 14, 0.1, 0, -8, 0, "#ffcfa3", 1.1);
    const pmrem = new PMREMGenerator(renderer);
    const rt = pmrem.fromScene(studio, 0.03);
    pmrem.dispose();
    studio.traverse((o) => {
      if (o instanceof Mesh) {
        (o.geometry as BufferGeometry).dispose();
        (o.material as Material).dispose();
      }
    });
    return rt;
  })();
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.55;
  scene.add(new HemisphereLight("#fff6ea", "#ffc090", 0.8));
  const key = new DirectionalLight("#fff0da", 2.25);
  key.position.set(-2.6, 5.2, 5);
  key.target.position.set(0, 1.4, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -2,
    right: 2,
    top: 2.2,
    bottom: -2.2,
    near: 2,
    far: 13,
  });
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  key.shadow.intensity = 0.75;
  const rimCool = new DirectionalLight("#9db8ff", 2.6);
  rimCool.position.set(4, 3.4, -4);
  const rimWarm = new DirectionalLight("#ffc27a", 2.2);
  rimWarm.position.set(-4, 4, -4);
  scene.add(key, key.target, rimCool, rimWarm);

  /* ---- materials */
  const vinyl = (color: string, roughness = 0.55, clearcoat = 0): MeshStandardMaterial =>
    clearcoat > 0
      ? new MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: 0.25 })
      : new MeshStandardMaterial({ color, roughness });
  const cloth = (color: string): MeshPhysicalMaterial =>
    new MeshPhysicalMaterial({
      color,
      roughness: 0.78,
      sheen: 0.6,
      sheenRoughness: 0.5,
      sheenColor: new Color("#7f95e6"),
    });
  const M = {
    paw: vinyl(C.paw, 0.6),
    fur: vinyl(C.fur, 0.7),
    furDark: vinyl(C.furDark, 0.6),
    ear: vinyl("#f2a585", 0.65),
    nose: vinyl("#17110f", 0.22, 1),
    ink: vinyl(C.ink, 0.25, 0.8),
    jacket: cloth(C.navy),
    lapel: cloth(C.navyLapel),
    trouser: cloth(C.trouser),
    shirt: vinyl(C.shirt, 0.7),
    tie: vinyl(C.marigold, 0.42, 0.25),
    gold: vinyl("#ffc74a", 0.25, 0.8),
    page: vinyl(C.page, 0.8),
    cobalt: vinyl(C.cobalt, 0.4, 0.35),
    coral: vinyl(C.coral, 0.4, 0.35),
    marigold: vinyl(C.marigold, 0.4, 0.35),
    mouth: vinyl(C.mouth, 0.5),
    tongue: vinyl(C.tongue, 0.4, 0.4),
    mint: vinyl("#5fd6b0", 0.6),
    white: new MeshBasicMaterial({ color: "#ffffff" }),
    lens: new MeshStandardMaterial({
      color: "#dff0ff",
      roughness: 0.02,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
    }),
  };
  M.gold.metalness = 0.5;
  M.mouth.side = DoubleSide;
  M.tongue.side = DoubleSide;
  M.jacket.side = DoubleSide;

  const mesh = (
    parent: Object3D,
    geo: BufferGeometry,
    mat: Material,
    x = 0,
    y = 0,
    z = 0,
    shadow = true,
  ): Mesh => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    parent.add(m);
    return m;
  };
  const group = (parent: Object3D, x = 0, y = 0, z = 0): Group => {
    const g = new Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };

  /* ---- rig: root (hop, squash) > hips (lean) > torso (breath), head */
  const root = group(scene);
  const HIP = 0.3;
  const hips = group(root, 0, HIP, 0);
  const torso = group(hips, 0, -HIP, 0);
  const NECK = 1.36;
  const neck = group(hips, 0, NECK - HIP, 0.02);
  const head = group(neck, 0, 0.72, 0.06);

  /* ---- ground shadow */
  const blobTex = tex(
    paint(128, 128, (g) => {
      const r = g.createRadialGradient(64, 64, 4, 64, 64, 63);
      r.addColorStop(0, "rgba(30,20,50,.62)");
      r.addColorStop(0.45, "rgba(30,20,50,.34)");
      r.addColorStop(1, "rgba(30,20,50,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    }),
  );
  const blobMat = new MeshBasicMaterial({
    map: blobTex,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const blob = mesh(scene, new PlaneGeometry(2.5, 1.5), blobMat, 0, 0.004, 0.12, false);
  blob.rotation.x = -Math.PI / 2;

  /* ---- head shell with painted mask */
  const faceTex = tex(
    paint(1024, 1024, (g) => {
      const S = 1024,
        uvMax = 112;
      const pt = (ax: number, ay: number): [number, number] => {
        const d = dirDeg(ax, ay);
        const a = Math.acos(d.z) / DEG,
          p = Math.atan2(d.y, d.x),
          r = (S / 2) * Math.min(1, a / uvMax);
        return [S / 2 + r * Math.cos(p), S / 2 - r * Math.sin(p)];
      };
      g.fillStyle = C.fur;
      g.fillRect(0, 0, S, S);
      const mask = (grow: number): void => {
        g.beginPath();
        for (let i = 0; i <= 180; i++) {
          const az = i * 2 - 90,
            r = ((curve(MASK, foldAz(az)) + grow) / uvMax) * (S / 2);
          g.lineTo(S / 2 + r * Math.cos(az * DEG), S / 2 - r * Math.sin(az * DEG));
        }
        g.closePath();
      };
      g.save();
      g.shadowColor = C.creamDeep;
      g.shadowBlur = 10;
      g.fillStyle = C.cream;
      mask(0);
      g.fill();
      g.restore();
      const spot = (ax: number, ay: number, rad: number, col: string, alpha: number): void => {
        const [x, y] = pt(ax, ay);
        const grad = g.createRadialGradient(x, y, 0, x, y, rad);
        grad.addColorStop(0, col);
        grad.addColorStop(1, col + "00");
        g.globalAlpha = alpha;
        g.fillStyle = grad;
        g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        g.globalAlpha = 1;
      };
      // Warm sockets push the eyes forward; a pale muzzle gives the snout its shape
      for (const s of [-1, 1]) spot(s * EYE_AX, EYE_AY - 1, 128, "#e8a673", 0.75);
      spot(0, 2, 70, "#f0b98a", 0.5);
      spot(0, -24, 132, "#fffdf6", 1);
      for (const s of [-1, 1]) {
        spot(s * 44, -21, 78, C.blush, 0.8);
        g.fillStyle = "#d98a5f";
        for (const [fx, fy] of [
          [26, -17],
          [30, -21],
          [25, -23],
        ] as const) {
          const [x, y] = pt(s * fx, fy);
          g.beginPath();
          g.arc(x, y, 3.6, 0, 7);
          g.fill();
        }
      }
    }),
  );
  const headMat = new MeshPhysicalMaterial({
    map: faceTex,
    roughness: 0.62,
    sheen: 0.35,
    sheenRoughness: 0.6,
    sheenColor: new Color("#ffd9b0"),
  });
  mesh(
    head,
    frontSphere(40, 52, 112 * DEG, (d) => headPoint(d)),
    headMat,
  );

  const noseTip = headPoint(SNOUT);
  const nose = group(head, 0, noseTip.y + 0.035, noseTip.z + 0.0);
  mesh(nose, new SphereGeometry(0.128, 24, 18), M.nose).scale.set(1.12, 0.9, 0.85);
  const glint = mesh(nose, new SphereGeometry(0.024, 10, 8), M.white, -0.04, 0.066, 0.078, false);
  glint.scale.set(1.5, 0.8, 0.6);

  /* ---- mouth: a smile line plus an opening that is reshaped as he talks */
  const smileAy = (t: number): number => -34 + 9 * t * t;
  const smileAx = (t: number): number => t * 27;
  const smilePts: Vector3[] = [];
  for (let i = -8; i <= 8; i++) {
    const d = dirDeg(smileAx(i / 8), smileAy(i / 8));
    smilePts.push(headPoint(d).addScaledVector(d, 0.004));
  }
  mesh(
    head,
    new TubeGeometry(new CatmullRomCurve3(smilePts), 28, 0.0145, 7),
    M.furDark,
    0,
    0,
    0,
    false,
  );
  for (const e of [smilePts[0]!, smilePts[16]!])
    mesh(head, new SphereGeometry(0.021, 10, 8), M.furDark, e.x, e.y, e.z, false);
  const MU = 16,
    MV = 5;
  const mouthGeo = patch(MU, MV, () => v3(0, 0, 0));
  const tongueGeo = patch(MU, MV, () => v3(0, 0, 0));
  const mouthMesh = mesh(head, mouthGeo, M.mouth, 0, 0, 0, false);
  const tongueMesh = mesh(head, tongueGeo, M.tongue, 0, 0, 0, false);
  mouthMesh.frustumCulled = tongueMesh.frustumCulled = false;
  const tmpA = v3(0, 0, 0);
  const shapeMouth = (
    geo: BufferGeometry,
    open: number,
    wide: number,
    v0: number,
    lift: number,
  ): void => {
    const pa = geo.getAttribute("position") as BufferAttribute;
    let n = 0;
    for (let j = 0; j <= MV; j++)
      for (let i = 0; i <= MU; i++) {
        const t = (i / MU) * 2 - 1;
        const v = lerp(v0 > 0 ? v0 + (1 - v0) * t * t : 0, 1, j / MV);
        const d = dirDeg(
          smileAx(t * wide),
          smileAy(t * wide) + 0.6 - v * open * 22 * Math.sqrt(Math.max(0, 1 - t * t)),
        );
        headPoint(d, tmpA).addScaledVector(d, lift);
        pa.setXYZ(n++, tmpA.x, tmpA.y, tmpA.z);
      }
    pa.needsUpdate = true;
    geo.computeVertexNormals();
  };
  let mouthShown = -1;
  const setMouth = (open: number): void => {
    const o = clamp(open, 0, 1);
    if (Math.abs(o - mouthShown) < 0.004) return;
    mouthShown = o;
    mouthMesh.visible = tongueMesh.visible = o > 0.03;
    if (o <= 0.03) return;
    shapeMouth(mouthGeo, o, 0.72, 0, 0.004);
    shapeMouth(tongueGeo, o, 0.46, 0.5, 0.009);
  };

  /* ---- eyes */
  const eyeTex = tex(
    paint(512, 512, (g) => {
      const c = 256;
      const white = g.createRadialGradient(c, c, 120, c, c, 236);
      white.addColorStop(0, "#ffffff");
      white.addColorStop(0.55, "#fbf6f2");
      white.addColorStop(1, "#b98f7c");
      g.fillStyle = white;
      g.fillRect(0, 0, 512, 512);
      const R = 146;
      const iris = g.createRadialGradient(c, c + 34, 10, c, c, R);
      iris.addColorStop(0, "#b8703a");
      iris.addColorStop(0.55, "#6d371d");
      iris.addColorStop(1, "#2a130b");
      g.fillStyle = iris;
      g.beginPath();
      g.arc(c, c, R, 0, 7);
      g.fill();
      g.fillStyle = "#0b0708";
      g.beginPath();
      g.arc(c, c - 3, 92, 0, 7);
      g.fill();
    }),
  );
  const eyeMat = new MeshPhysicalMaterial({
    map: eyeTex,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMap: envTarget.texture,
    envMapIntensity: 0.32,
  });
  const lidMat = vinyl("#edb985", 0.6);
  const ER = 0.232;
  const eyeGeo = frontSphere(20, 28, 100 * DEG, (d) => d.clone().multiplyScalar(ER));
  const lidGeo = new SphereGeometry(ER * 1.045, 24, 9, 0, Math.PI * 2, 0, Math.PI / 2);
  interface Eye {
    ball: Mesh;
    upper: Mesh;
    lower: Mesh;
    shine: Group;
    brow: Group;
    side: number;
  }
  const eyes: Eye[] = [-1, 1].map((side) => {
    const p = headPoint(dirDeg(side * EYE_AX, EYE_AY));
    const g = group(head, p.x, p.y, p.z - 0.005);
    g.rotation.set(-0.06, side * 0.2, 0);
    g.scale.set(1, 1.12, 0.74);
    const ball = mesh(g, eyeGeo, eyeMat, 0, 0, 0, false);
    ball.receiveShadow = true;
    const upper = mesh(g, lidGeo, lidMat, 0, 0, 0, false);
    // A dark lash line keeps the eye readable against the cream mask
    const lash = mesh(
      upper,
      new TorusGeometry(ER * 1.045, 0.0125, 7, 30, Math.PI),
      M.furDark,
      0,
      0,
      0,
      false,
    );
    lash.rotation.x = Math.PI / 2;
    const lower = mesh(g, lidGeo, lidMat, 0, 0, 0, false);
    const shine = group(g);
    const big = mesh(shine, new CircleGeometry(0.047, 18), M.white, -0.06, 0.082, ER * 0.93, false);
    const small = mesh(
      shine,
      new CircleGeometry(0.021, 12),
      M.white,
      0.06,
      -0.066,
      ER * 0.965,
      false,
    );
    // Just proud of the eyeball but under the lid, so a blink covers them
    for (const s of [big, small]) s.position.setLength(ER * 1.006);
    big.quaternion.setFromUnitVectors(v3(0, 0, 1), big.position.clone().normalize());
    small.quaternion.setFromUnitVectors(v3(0, 0, 1), small.position.clone().normalize());
    const bp = headPoint(dirDeg(side * 24.5, 37));
    const brow = group(head, bp.x, bp.y, bp.z + 0.02);
    const pts = [-1, -0.4, 0.3, 1].map((t) =>
      v3(t * 0.13, 0.03 * (1 - t * t), -Math.abs(t * side + 0.15) * 0.03),
    );
    const b = mesh(brow, new TubeGeometry(new CatmullRomCurve3(pts), 12, 0.03, 8), M.furDark);
    for (const e of [pts[0]!, pts[3]!])
      mesh(b, new SphereGeometry(0.03, 10, 8), M.furDark, e.x, e.y, e.z);
    brow.rotation.y = side * 0.35;
    return { ball, upper, lower, shine, brow, side };
  });

  /* ---- glasses */
  const specs = group(head);
  const RIM = 0.292;
  const eyeC = headPoint(dirDeg(EYE_AX, EYE_AY));
  const rimZ = eyeC.z + 0.17;
  for (const s of [-1, 1]) {
    const g = group(specs, s * (eyeC.x + 0.012), eyeC.y - 0.005, rimZ);
    g.rotation.y = s * 0.17;
    mesh(g, new TorusGeometry(RIM, 0.0235, 8, 40), M.ink);
    mesh(g, new CircleGeometry(RIM, 32), M.lens, 0, 0, 0, false);
    const hinge = v3(s * (eyeC.x + RIM + 0.01), eyeC.y + 0.05, rimZ - 0.055);
    const mid = headPoint(dirDeg(s * 62, 14.5)).multiplyScalar(1.03);
    const back = headPoint(dirDeg(s * 84, 15)).multiplyScalar(0.98);
    mesh(specs, new TubeGeometry(new CatmullRomCurve3([hinge, mid, back]), 14, 0.019, 7), M.ink);
  }
  const bx0 = eyeC.x - RIM + 0.018;
  mesh(
    specs,
    new TubeGeometry(
      new CatmullRomCurve3([
        v3(-bx0, eyeC.y + 0.04, rimZ + 0.045),
        v3(0, eyeC.y + 0.085, rimZ + 0.075),
        v3(bx0, eyeC.y + 0.04, rimZ + 0.045),
      ]),
      10,
      0.022,
      8,
    ),
    M.ink,
  );

  /* ---- ears */
  for (const s of [-1, 1]) {
    const p = headPoint(dirDeg(s * 57, 45));
    const g = group(head, p.x * 1.03, p.y * 1.03, p.z * 1.0);
    g.rotation.set(-0.15, s * 0.42, s * -0.55);
    mesh(g, new SphereGeometry(0.2, 22, 16), M.fur, 0, 0.07, 0).scale.set(1, 1.02, 0.42);
    mesh(g, new SphereGeometry(0.145, 18, 12), M.ear, 0, 0.066, 0.05).scale.set(1, 1.02, 0.34);
  }

  /* ---- spikes */
  const sway = { uTime: { value: 0 }, uSway: { value: new Vector2() } };
  const spikeGeo = new LatheGeometry(
    [
      [0.5, 0],
      [0.97, 0.16],
      [0.74, 0.5],
      [0.36, 0.84],
      [0, 1],
    ].map(([x, y]) => new Vector2(x, y)),
    6,
  );
  {
    const pa = spikeGeo.getAttribute("position") as BufferAttribute;
    const col = new Float32Array(pa.count * 3);
    const c = new Color(),
      base = new Color("#4b2a1b"),
      mid = new Color("#a4663f"),
      tip = new Color(C.spikeTip);
    for (let i = 0; i < pa.count; i++) {
      const y = pa.getY(i);
      c.copy(base)
        .lerp(mid, smooth(0, 0.5, y))
        .lerp(tip, smooth(0.45, 0.88, y));
      c.toArray(col, i * 3);
    }
    spikeGeo.setAttribute("color", new BufferAttribute(col, 3));
  }
  const spikeMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  spikeMat.onBeforeCompile = (sh) => {
    sh.uniforms["uTime"] = sway.uTime;
    sh.uniforms["uSway"] = sway.uSway;
    sh.vertexShader =
      "uniform float uTime;\nuniform vec2 uSway;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      float edBend = position.y * position.y;
      vec3 edRoot = instanceMatrix[3].xyz;
      transformed.x += edBend * (0.55 * sin(uTime * 1.7 + edRoot.x * 3.0 + edRoot.y * 2.0) + uSway.x);
      transformed.z += edBend * (0.45 * sin(uTime * 1.3 + edRoot.y * 3.5 + edRoot.z * 2.0) + uSway.y);`,
      );
  };
  interface Spike {
    p: Vector3;
    d: Vector3;
    len: number;
    r: number;
  }
  const plant = (parent: Object3D, list: Spike[], rand: () => number): void => {
    const im = new InstancedMesh(spikeGeo, spikeMat, list.length);
    const m = new Matrix4(),
      q = new Quaternion(),
      up = v3(0, 1, 0),
      col = new Color();
    list.forEach((s, i) => {
      q.setFromUnitVectors(up, s.d);
      m.compose(s.p, q, v3(s.r, s.len, s.r));
      im.setMatrixAt(i, m);
      const k = 0.86 + rand() * 0.28;
      im.setColorAt(i, col.setRGB(k, k * (0.97 + rand() * 0.05), k * (0.93 + rand() * 0.1)));
    });
    im.receiveShadow = true;
    im.frustumCulled = false;
    parent.add(im);
  };
  {
    const rand = rng(11);
    const list: Spike[] = [];
    const N = 700,
      golden = Math.PI * (3 - Math.sqrt(5)),
      eps = 0.01;
    for (let i = 0; i < N; i++) {
      const z = 1 - (2 * (i + 0.5)) / N,
        r = Math.sqrt(1 - z * z),
        ph = i * golden;
      const d = v3(r * Math.cos(ph), r * Math.sin(ph), z);
      const a = Math.acos(z) / DEG,
        az = foldAz(Math.atan2(d.y, d.x) / DEG);
      const edge = a - curve(HAIR, az);
      if (edge < 0 || a > 152) continue; // the far back is never on camera
      const p = headPoint(d);
      const t1 = headPoint(v3(d.x, d.y + eps, d.z).normalize()).sub(p),
        t2 = headPoint(v3(d.x + eps, d.y, d.z + eps * 0.5).normalize()).sub(p);
      const n = t1.cross(t2).normalize();
      if (n.dot(d) < 0) n.negate();
      const front = 1 - smooth(0, 34, edge);
      const dir = n
        .add(v3(0, 0.12 + 0.12 * front, -0.42 - 0.35 * front))
        .add(v3((rand() - 0.5) * 0.28, (rand() - 0.5) * 0.28, (rand() - 0.5) * 0.28))
        .normalize();
      const len = lerp(0.36, 0.25, front) * (0.88 + rand() * 0.28) * (az < -20 ? 0.8 : 1);
      list.push({ p: p.addScaledVector(d, -0.05), d: dir, len, r: 0.066 + rand() * 0.012 });
    }
    plant(head, list, rand);
    const back: Spike[] = [];
    for (let row = 0; row < 9; row++) {
      const y = 0.46 + row * 0.095,
        lim = 0.86;
      const n = 13;
      for (let k = 0; k < n; k++) {
        const th = Math.PI + (((k + (row % 2) * 0.5) / (n - 0.5)) * 2 - 1) * (Math.PI - lim - 0.75);
        if (Math.abs(th - Math.PI) < 0.62) continue;
        const p = torsoPoint(th, y, 0.02);
        const d = v3(p.x, 0.12, p.z * 1.15)
          .normalize()
          .add(v3((rand() - 0.5) * 0.2, 0.18 + (rand() - 0.5) * 0.2, 0))
          .normalize();
        back.push({ p, d, len: 0.3 * (0.85 + rand() * 0.3), r: 0.066 });
      }
    }
    // No back spikes, so the suit stays clean. The random draws above stay, so his head spikes don't change.
  }

  /* ---- shirt, trousers, jacket */
  const lathe = (y0: number, y1: number, off: number, n: number): BufferGeometry => {
    const pts: Vector2[] = [];
    for (let i = 0; i <= n; i++) {
      const y = lerp(y0, y1, i / n);
      pts.push(new Vector2(curve(TORSO, y) + off, y));
    }
    const g = new LatheGeometry(pts, 40);
    g.scale(1, 1, 0.9);
    return g;
  };
  mesh(torso, lathe(0.56, 1.42, 0, 12), M.shirt);
  mesh(torso, lathe(0.2, 0.58, 0.004, 8), M.trouser);
  const JOFF = 0.045;
  const HEM = 0.27,
    JTOP = 1.42;
  mesh(
    torso,
    patch(48, 26, (u, v) => {
      const y = lerp(HEM, JTOP, Math.max(0, (v * 27 - 1) / 26));
      const o = openAngle(y);
      const iu = u * 48;
      const lip = iu < 1 || iu > 47 || v * 26 < 1;
      const uu = clamp((iu - 1) / 46, 0, 1);
      return torsoPoint(lerp(o, Math.PI * 2 - o, uu), y, lip ? 0.004 : JOFF);
    }),
    M.jacket,
  );
  for (const s of [-1, 1]) {
    // Lapel with a notch: widens from the button, steps in, then becomes the collar.
    const y0 = BUTTON_Y + 0.05,
      y1 = 1.34;
    const width = (y: number): number => {
      const w = lerp(0.03, 0.47, Math.pow(smooth(y0 - 0.12, 1.06, y), 0.9));
      if (y < 1.06) return w;
      if (y < 1.1) return lerp(0.47, 0.24, (y - 1.06) / 0.04);
      return lerp(0.24, 0.36, smooth(1.1, 1.16, y));
    };
    mesh(
      torso,
      patch(
        8,
        36,
        (u, v) => {
          const y = lerp(y0, y1, v),
            o = openAngle(y) - 0.02,
            w = width(y);
          const k = clamp((u * 8 - 1) / 6, 0, 1),
            rim = u === 0 || u === 1;
          return torsoPoint(
            s * (o + w * k),
            y,
            rim ? JOFF - 0.01 : JOFF + 0.034 + 0.012 * Math.sin(k * Math.PI),
          );
        },
        s < 0,
      ),
      M.lapel,
    );
    // Shirt collar wing
    const wing = mesh(
      torso,
      patch(
        6,
        6,
        (u, v) => {
          const y = lerp(1.3, 1.3 - 0.21 * (1 - Math.abs(u - 0.35) * 0.9), v);
          return torsoPoint(s * lerp(0.1, 0.62, u), y, 0.028 + 0.03 * v);
        },
        s > 0,
      ),
      M.shirt,
    );
    wing.castShadow = true;
  }
  M.shirt.side = DoubleSide;
  M.lapel.side = DoubleSide;
  for (const y of [BUTTON_Y - 0.02, BUTTON_Y - 0.17]) {
    const p = torsoPoint(0.05, y, JOFF + 0.012);
    const b = mesh(torso, new CylinderGeometry(0.036, 0.04, 0.028, 18), M.gold, p.x, p.y, p.z);
    b.rotation.x = Math.PI / 2;
  }

  /* ---- tie, worn slightly crooked */
  const tie = group(torso);
  {
    const TOP = 1.2,
      BOT = 0.585;
    const w = (v: number): number =>
      v < 0.93 ? lerp(0.062, 0.135, v / 0.93) : 0.135 * (1 - (v - 0.93) / 0.07);
    mesh(
      tie,
      patch(
        8,
        18,
        (u, v) => {
          const y = lerp(TOP, BOT, v),
            x = (u * 2 - 1) * w(v) + 0.055 * Math.sin(v * 2.4);
          const r = curve(TORSO, y) + lerp(0.034, 0.006, smooth(0.5, 0.9, v));
          const edge = Math.abs(u * 2 - 1);
          return v3(x, y, Math.sqrt(Math.max(0, r * r - x * x)) * 0.9 + 0.016 * (1 - edge * edge));
        },
        true,
      ),
      M.tie,
    );
    M.tie.side = DoubleSide;
    const kp = torsoPoint(0, TOP + 0.01, 0.065);
    const knot = mesh(
      tie,
      new CylinderGeometry(0.088, 0.058, 0.13, 18),
      M.tie,
      kp.x - 0.004,
      kp.y,
      kp.z,
    );
    knot.scale.z = 0.62;
    knot.rotation.set(-0.3, 0, 0.16);
  }

  /* ---- legs and feet */
  for (const s of [-1, 1]) {
    const leg = mesh(
      root,
      new CylinderGeometry(0.2, 0.185, 0.26, 20),
      M.trouser,
      s * 0.27,
      0.21,
      0.02,
    );
    leg.scale.z = 0.95;
    const foot = group(root, s * 0.31, 0, 0.13);
    foot.rotation.y = s * 0.3;
    mesh(foot, new SphereGeometry(0.2, 22, 16), M.paw, 0, 0.095, 0.03).scale.set(0.95, 0.52, 1.25);
    for (const k of [-1, 0, 1])
      mesh(
        foot,
        new SphereGeometry(0.068, 14, 10),
        M.paw,
        k * 0.105,
        0.07,
        0.235 - Math.abs(k) * 0.035,
      );
  }

  /* ---- arms: tapered sleeves re-skinned along a bend each frame, so they never crack at an elbow */
  const AU = 18,
    AV = 14;
  interface Arm {
    geo: BufferGeometry;
    cuff: Mesh;
    hand: Group;
    fingers: Group[];
    thumb: Group;
    shoulder: Vector3;
    ref: Vector3;
  }
  const makeArm = (side: number): Arm => {
    const geo = patch(AU, AV, (u, v) => v3(u, v, 0), true);
    (geo.getAttribute("position") as BufferAttribute).setUsage(DynamicDrawUsage);
    (geo.getAttribute("normal") as BufferAttribute).setUsage(DynamicDrawUsage);
    const sleeve = mesh(torso, geo, M.jacket);
    sleeve.frustumCulled = false;
    const cuff = mesh(torso, new CylinderGeometry(0.148, 0.143, 0.085, 22), M.shirt);
    const hand = group(torso);
    mesh(hand, new SphereGeometry(0.15, 22, 16), M.paw, 0, 0.1, 0).scale.set(1, 1, 0.78);
    const fingers = [-1, 0, 1].map((k) => {
      const f = group(hand, k * 0.083, 0.185 - Math.abs(k) * 0.02, 0);
      f.rotation.z = -k * 0.24;
      mesh(f, new CapsuleGeometry(0.054, 0.075, 4, 10), M.paw, 0, 0.045, 0);
      return f;
    });
    const thumb = group(hand, -side * 0.115, 0.09, 0.03);
    mesh(thumb, new CapsuleGeometry(0.05, 0.06, 4, 10), M.paw, 0, 0.045, 0);
    thumb.rotation.z = side * 0.95;
    return {
      geo,
      cuff,
      hand,
      fingers,
      thumb,
      shoulder: v3(side * 0.42, 1.14, 0.02),
      ref: v3(0, 0, 1),
    };
  };
  const T = v3(0, 0, 0),
    P = v3(0, 0, 0),
    N1 = v3(0, 0, 0),
    N2 = v3(0, 0, 0),
    basis = new Matrix4(),
    qTmp = new Quaternion(),
    qSpin = new Quaternion();
  const UP = v3(0, 1, 0),
    RIGHT = v3(1, 0, 0);
  const poseArm = (
    arm: Arm,
    elbow: Vector3,
    wrist: Vector3,
    twist: number,
    bend: number,
    curl: number,
  ): void => {
    const pa = arm.geo.getAttribute("position") as BufferAttribute,
      na = arm.geo.getAttribute("normal") as BufferAttribute;
    const S = arm.shoulder;
    let n = 0;
    for (let j = 0; j <= AV; j++) {
      const t = j / AV,
        a = (1 - t) * (1 - t),
        b = 2 * t * (1 - t),
        c = t * t;
      P.set(0, 0, 0).addScaledVector(S, a).addScaledVector(elbow, b).addScaledVector(wrist, c);
      T.set(0, 0, 0)
        .addScaledVector(S, -2 * (1 - t))
        .addScaledVector(elbow, 2 - 4 * t)
        .addScaledVector(wrist, 2 * t)
        .normalize();
      N2.copy(arm.ref).addScaledVector(T, -arm.ref.dot(T)).normalize();
      N1.crossVectors(T, N2);
      const r = lerp(0.215, 0.172, t) * (j === AV ? 0.9 : 1);
      for (let i = 0; i <= AU; i++) {
        const q = (i / AU) * Math.PI * 2,
          x = Math.cos(q),
          y = Math.sin(q);
        const nx = N1.x * x + N2.x * y,
          ny = N1.y * x + N2.y * y,
          nz = N1.z * x + N2.z * y;
        pa.setXYZ(n, P.x + nx * r, P.y + ny * r, P.z + nz * r);
        na.setXYZ(n++, nx, ny, nz);
      }
    }
    pa.needsUpdate = na.needsUpdate = true;
    basis.makeBasis(N1, T, N2);
    qTmp.setFromRotationMatrix(basis);
    arm.cuff.quaternion.copy(qTmp);
    arm.cuff.position.copy(P).addScaledVector(T, 0.025);
    arm.hand.quaternion
      .copy(qTmp)
      .multiply(qSpin.setFromAxisAngle(UP, twist))
      .multiply(qSpin.setFromAxisAngle(RIGHT, bend));
    arm.hand.position.copy(P).addScaledVector(T, 0.03);
    for (const f of arm.fingers) f.rotation.x = curl * 1.5;
    arm.thumb.rotation.x = curl * 0.7;
  };
  const armR = makeArm(-1);
  const armL = makeArm(1);

  /* ---- books */
  const label = (text: string, bg: string, fg: string): MeshStandardMaterial => {
    const m = vinyl("#ffffff", 0.45, 0.3);
    m.map = tex(
      paint(512, 128, (g) => {
        g.fillStyle = bg;
        g.fillRect(0, 0, 512, 128);
        g.fillStyle = fg;
        g.fillRect(26, 0, 9, 128);
        g.fillRect(477, 0, 9, 128);
        g.font = "800 66px 'Aptos Display', 'Trebuchet MS', 'Segoe UI', sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(text, 256, 68, 400);
      }),
    );
    return m;
  };
  const stack = group(torso, 0.8, 0.62, 0.6);
  stack.rotation.set(0.05, 0.3, -0.05);
  const book = (
    y: number,
    w: number,
    h: number,
    d: number,
    yaw: number,
    mat: Material,
    spine: Material,
    tabs: ReadonlyArray<readonly [number, Material]>,
  ): void => {
    const g = group(stack, 0, y, 0);
    g.rotation.y = yaw;
    const t = 0.028;
    for (const s of [-1, 1])
      mesh(g, new RoundedBoxGeometry(w, t, d, 2, 0.012), mat, 0, s * (h / 2 - t / 2), 0);
    mesh(g, new BoxGeometry(w - 0.05, h - t * 2, d - 0.05), M.page, 0, 0, -0.008);
    // Rounded spine facing the reader
    mesh(
      g,
      patch(1, 8, (u, v) => {
        const a = (v - 0.5) * Math.PI;
        return v3((u - 0.5) * w, Math.sin(a) * (h / 2), d / 2 - 0.02 + Math.cos(a) * 0.045);
      }),
      spine,
    );
    for (const [x, m] of tabs)
      mesh(
        g,
        new BoxGeometry(0.1, 0.014, 0.085),
        m,
        -w / 2 - 0.018,
        x,
        x > 0 ? 0.07 : -0.09,
      ).rotation.y = 0.1;
  };
  book(0.0, 0.7, 0.17, 0.52, 0.03, M.cobalt, label("eCFR", C.cobalt, "#fff3d9"), [
    [0.02, M.coral],
    [-0.02, M.marigold],
  ]);
  book(0.165, 0.64, 0.155, 0.48, -0.12, M.coral, label("LOAN RULES", C.coral, "#fff3d9"), [
    [0.01, M.mint],
  ]);
  book(0.315, 0.58, 0.14, 0.46, 0.08, M.marigold, label("FSA HANDBOOK", C.marigold, "#22336f"), [
    [0.01, M.cobalt],
    [-0.02, M.coral],
  ]);

  /* ---- the little open book */
  const openBook = group(torso);
  const flip = group(openBook, 0, 0, 0.045);
  const BW = 0.33,
    BH = 0.44;
  const pageArch = (x: number): number =>
    0.022 + 0.055 * Math.sin(Math.pow(clamp(x / BW, 0, 1), 0.55) * Math.PI * 0.93);
  const linesTex = tex(
    paint(256, 340, (g) => {
      g.fillStyle = "#fff6e2";
      g.fillRect(0, 0, 256, 340);
      g.fillStyle = C.coral;
      g.fillRect(34, 34, 110, 16);
      g.fillStyle = "#a9a3b5";
      for (let i = 0; i < 9; i++) g.fillRect(34, 76 + i * 26, i % 4 === 3 ? 110 : 186, 8);
      g.fillStyle = "rgba(255,182,39,.55)";
      g.fillRect(30, 122, 194, 18);
    }),
  );
  const linesMat = new MeshStandardMaterial({ map: linesTex, roughness: 0.8, side: DoubleSide });
  const emblem = vinyl("#ffffff", 0.45, 0.3);
  emblem.map = tex(
    paint(256, 340, (g) => {
      g.fillStyle = C.coral;
      g.fillRect(0, 0, 256, 340);
      g.strokeStyle = g.fillStyle = "#fff3d9";
      g.lineWidth = 8;
      g.strokeRect(22, 22, 212, 296);
      g.font = "800 86px 'Aptos Display', 'Trebuchet MS', 'Segoe UI', sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("eCFR", 128, 172, 190);
    }),
  );
  for (const s of [-1, 1]) {
    const half = group(openBook);
    half.rotation.y = -s * 0.24;
    mesh(
      half,
      new RoundedBoxGeometry(BW + 0.04, BH + 0.045, 0.026, 2, 0.011),
      M.coral,
      s * (BW / 2 + 0.01),
      0,
      0,
    );
    const plate = mesh(
      half,
      new PlaneGeometry(BW + 0.005, BH + 0.01),
      emblem,
      s * (BW / 2 + 0.012),
      0,
      -0.0145,
    );
    plate.rotation.y = Math.PI;
    mesh(
      half,
      patch(
        10,
        1,
        (u, v) => {
          const x = u * BW;
          return v3(s * x, (v - 0.5) * BH, pageArch(x));
        },
        s < 0,
      ),
      linesMat,
    );
    for (const e of [-1, 1])
      mesh(
        half,
        patch(10, 1, (u, v) => {
          const x = u * BW;
          return v3(s * x, (e * BH) / 2, lerp(0.012, pageArch(x), v));
        }),
        linesEdge(),
      );
    mesh(
      half,
      patch(1, 1, (u, v) => v3(s * BW, (u - 0.5) * BH, lerp(0.012, pageArch(BW), v))),
      linesEdge(),
    );
  }
  function linesEdge(): Material {
    M.page.side = DoubleSide;
    return M.page;
  }
  mesh(
    flip,
    patch(8, 1, (u, v) => v3(u * BW, (v - 0.5) * BH, 0.05 * Math.sin(u * Math.PI))),
    linesMat,
    0,
    0,
    0,
    false,
  );
  flip.visible = false;

  // Tiny parts add cost but no visible shadow
  root.traverse((o) => {
    if (!(o instanceof Mesh) || !o.castShadow) return;
    const g = o.geometry as BufferGeometry;
    g.computeBoundingSphere();
    if (
      (g.boundingSphere?.radius ?? 1) < 0.14 ||
      o.material === M.shirt ||
      o.material === M.trouser ||
      o.material === M.ear
    )
      o.castShadow = false;
  });

  /* ---- animation state */
  let mood: EdMood = "idle";
  const cur: Pose = { ...POSE0, ...POSES.idle.p };
  const vel = Object.fromEntries(KEYS.map((k) => [k, 0])) as Pose;
  const bookQ = POSES.idle.book.clone();
  const look = new Vector2(),
    lookGoal = new Vector2(),
    lastHead = new Vector2();
  const act = { until: 0, next: 4.5, kind: "idle" as "idle" | "tie" | "specs" | "glance", side: 1 };
  let time = 0,
    moodAt = 0,
    blinkAt = 1.8,
    blinkT = -1,
    hopT = -1,
    hopSize = 1,
    flipT = -1,
    flipNext = 0.9;
  const elbow = v3(0, 0, 0),
    wrist = v3(0, 0, 0);

  const target = (): PoseDef =>
    mood === "idle" && (act.kind === "tie" || act.kind === "specs") ? POSES[act.kind] : POSES[mood];

  const advance = (dt: number): void => {
    time += dt;
    const def = target();
    const w = 8.5,
      z = 0.78;
    for (const k of KEYS) {
      const goal = def.p[k] ?? POSE0[k];
      vel[k] += (w * w * (goal - cur[k]) - 2 * z * w * vel[k]) * dt;
      cur[k] += vel[k] * dt;
    }
    bookQ.slerp(def.book, 1 - Math.exp(-dt * 6.5));
    look.lerp(lookGoal, 1 - Math.exp(-dt * 7));
    // Small idle business: a glance, a tie straighten, a glasses push
    if (mood === "idle") {
      if (act.kind !== "idle" && time > act.until) {
        act.kind = "idle";
        act.next = time + 4 + Math.random() * 4;
      } else if (act.kind === "idle" && time > act.next) {
        const r = Math.random();
        act.kind = r < 0.5 ? "glance" : r < 0.75 ? "tie" : "specs";
        act.side = Math.random() < 0.5 ? -1 : 1;
        act.until = time + (act.kind === "glance" ? 1.5 : 2.1);
      }
    }
    if (blinkT < 0 && time > blinkAt) blinkT = 0;
    if (blinkT >= 0) {
      blinkT += dt / 0.19;
      if (blinkT >= 1) {
        blinkT = -1;
        blinkAt = time + (Math.random() < 0.18 ? 0.12 : 2 + Math.random() * 3.2);
      }
    }
    if (hopT >= 0) {
      hopT += dt / 0.82;
      if (hopT >= 1) hopT = -1;
    }
    if (mood === "thinking") {
      if (flipT < 0 && time - moodAt > flipNext) flipT = 0;
      if (flipT >= 0) {
        flipT += dt / 0.62;
        if (flipT >= 1) {
          flipT = -1;
          flipNext = time - moodAt + 1.6 + Math.random() * 1.4;
        }
      }
    } else flipT = -1;
  };

  /** Push the current state onto the rig. */
  const apply = (): void => {
    const p = cur,
      t = time,
      live = still ? 0 : 1;
    const breath = Math.sin(t * 1.9) * live;
    const since = t - moodAt;
    const talking =
      mood === "answering"
        ? still
          ? 1
          : smooth(0.15, 0.5, since) * (1 - smooth(5.2, 6, since))
        : 0;
    const glance =
      act.kind === "glance" && mood === "idle"
        ? act.side * smooth(0, 0.25, act.until - t) * smooth(0, 0.2, 1.5 - (act.until - t))
        : 0;
    const scan = mood === "thinking" ? Math.sin(t * 2.6) * 0.22 * live : 0;
    const gesture = mood === "answering" ? smooth(0.2, 0.8, since) * live : 0;
    const beat = Math.sin(t * 5.2) * gesture * (0.35 + 0.65 * talking);

    // Hop: crouch, stretch in the air, squash on landing
    let y = 0,
      sq = 0;
    if (hopT >= 0) {
      const h = hopT;
      if (h < 0.2) sq = -0.13 * Math.sin((h / 0.2) * Math.PI * 0.5);
      else if (h < 0.7) {
        const a = (h - 0.2) / 0.5;
        y = 4 * a * (1 - a);
        sq = lerp(-0.13, 0.045, smooth(0, 0.18, a)) * (1 - smooth(0.7, 1, a));
      } else {
        const a = (h - 0.7) / 0.3;
        sq = -0.12 * Math.cos(a * Math.PI * 1.5) * (1 - a) * smooth(0, 0.12, a);
      }
      y *= 0.16 * hopSize;
      sq *= hopSize;
    }
    root.position.y = y;
    root.scale.set(1 - sq * 0.55, 1 + sq, 1 - sq * 0.55);
    blob.scale.setScalar(1 - y * 0.9);
    blobMat.opacity = 1 - y * 2.4;

    const f = p.follow;
    hips.rotation.set(
      p.lean + breath * 0.006,
      p.yaw + look.x * 0.07 * f,
      p.roll + Math.sin(t * 0.95) * 0.012 * live,
      "YXZ",
    );
    hips.position.y = HIP - p.sink + Math.abs(beat) * 0.008;
    torso.scale.set(1 + breath * 0.008, 1 + breath * 0.007, 1 + breath * 0.012);
    neck.position.y = NECK - HIP + breath * 0.012;
    const hy = p.hYaw + look.x * 0.42 * f + glance * 0.34 + scan * 0.12;
    const hp = p.hPitch - look.y * 0.24 * f + breath * 0.012 - Math.abs(beat) * 0.02;
    neck.rotation.set(hp, hy, p.hRoll + Math.sin(t * 0.8 + 1) * 0.014 * live + beat * 0.03, "YXZ");
    sway.uTime.value = t;
    if (!still) {
      sway.uSway.value.set(
        clamp(sway.uSway.value.x * 0.86 - (hy - lastHead.x) * 9, -2, 2),
        clamp(sway.uSway.value.y * 0.86 + (hp - lastHead.y) * 9 + sq * 0.8, -2, 2),
      );
      lastHead.set(hy, hp);
    }

    // Eyes, lids, brows
    const gx = clamp(p.gx + look.x * 0.5 * f + glance * 0.5 + scan, -0.62, 0.62);
    const gy = clamp(p.gy + look.y * 0.4 * f, -0.6, 0.5);
    const blink = blinkT >= 0 ? Math.sin(blinkT * Math.PI) : 0;
    for (const e of eyes) {
      e.ball.rotation.set(-gy * 0.55, gx * 0.62 - e.side * 0.13, 0);
      e.shine.rotation.set(-gy * 0.3, gx * 0.32, 0);
      const drop = clamp(p.lid + Math.max(0, -gy) * 0.22 + blink * 1.0, 0, 1);
      e.upper.rotation.x = lerp(-1.02, 0.74, drop);
      e.lower.rotation.x = Math.PI + lerp(1.4, 0.1, clamp(p.squint + blink * 0.35, 0, 1));
      e.brow.position.y =
        browBase + p.browY + (e.side > 0 ? p.browSkew : 0) - blink * 0.012 + Math.abs(beat) * 0.012;
      e.brow.rotation.z = -e.side * (0.1 - p.browTilt);
    }
    specs.position.y = p.glasses * (0.6 + 0.4 * Math.sin(t * 9));
    setMouth(
      still
        ? p.mouth
        : p.mouth * lerp(0.42, 0.55 + 0.45 * Math.sin(t * 11) * Math.sin(t * 4.3 + 1), talking),
    );

    // Arms and books
    const bob = breath * 0.012;
    elbow.set(p.ex, p.ey + bob * 0.5, p.ez);
    wrist.set(p.hx + beat * 0.05, p.hy + bob + beat * 0.035, p.hz + Math.abs(beat) * 0.04);
    if (act.kind === "tie" && mood === "idle") {
      wrist.x += Math.sin(t * 10) * 0.014;
      tie.rotation.z = Math.sin(t * 10) * 0.02;
    } else tie.rotation.z = 0;
    if (headshot) {
      elbow.set(-0.95, 0.7, 0);
      wrist.set(-0.85, 0.3, 0.3);
    }
    poseArm(armR, elbow, wrist, p.twist + beat * 0.25, p.bend, p.curl);
    const swing = Math.min(1, Math.abs(vel.bx) / 5); // carried in an arc, clear of the tie
    openBook.position.set(p.bx, p.by + bob + swing * 0.08, p.bz + swing * 0.42);
    openBook.quaternion.copy(bookQ);
    flip.visible = flipT >= 0;
    if (flipT >= 0) flip.rotation.y = -lerp(0.24, Math.PI - 0.24, smooth(0, 1, flipT));
    stack.position.y = 0.68 + bob;
    elbow.set(1.36, 0.33 + bob, 0.4);
    wrist.set(0.68, 0.49 + bob, 0.88);
    if (headshot) {
      elbow.set(0.95, 0.7, 0);
      wrist.set(0.85, 0.3, 0.3);
    }
    poseArm(armL, elbow, wrist, Math.PI, 0, 0.4);
  };
  if (headshot) openBook.visible = stack.visible = false;
  const browBase = eyes[0]!.brow.position.y;

  /* ---- framing */
  const frame = (): void => {
    const w = Math.max(1, canvas.clientWidth || canvas.width),
      h = Math.max(1, canvas.clientHeight || canvas.height);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const [cy, needH, needW] = headshot ? [2.14, 2.42, 2.5] : [1.6, 3.7, 2.92];
    const half = Math.tan((camera.fov * DEG) / 2);
    const dist = Math.max(needH / 2 / half, needW / 2 / half / camera.aspect) + 0.5;
    camera.position.set(0, cy + dist * 0.045, dist);
    camera.lookAt(0, cy, 0);
    camera.updateProjectionMatrix();
  };
  let ready = false;
  const render = (): void => {
    if (ready) renderer.render(scene, camera);
  };
  const snap = (): void => {
    const def = POSES[mood];
    for (const k of KEYS) {
      cur[k] = def.p[k] ?? POSE0[k];
      vel[k] = 0;
    }
    bookQ.copy(def.book);
    apply();
    render();
  };

  /* ---- loop, paused when nobody can see it */
  let raf = 0,
    last = 0,
    onScreen = true,
    dead = false;
  const tick = (now: number): void => {
    raf = requestAnimationFrame(tick);
    let dt = clamp((now - last) / 1000, 0, 0.066);
    last = now;
    while (dt > 0) {
      const s = Math.min(dt, 1 / 60);
      advance(s);
      dt -= s;
    }
    apply();
    render();
  };
  const wake = (): void => {
    const run = ready && !dead && !still && onScreen && !document.hidden;
    if (run && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    } else if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  const seen =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((es) => {
          onScreen = es[es.length - 1]?.isIntersecting ?? true;
          wake();
        });
  seen?.observe(canvas);
  document.addEventListener("visibilitychange", wake);

  const startHop = (size: number): void => {
    if (hopT < 0) {
      hopT = 0;
      hopSize = size;
    }
  };
  frame();
  snap();
  // Shaders compile off the main thread where the browser allows it, so mounting never freezes the page.
  const begin = (): void => {
    if (dead) return;
    ready = true;
    render();
    canvas.dataset["edReady"] = "true";
    wake();
  };
  renderer.compileAsync(scene, camera).then(begin, begin);

  return {
    setMood(m) {
      if (dead || m === mood) return;
      mood = m;
      moodAt = time;
      act.kind = "idle";
      act.next = time + 4;
      flipNext = 0.9;
      if (still) snap();
      else if (m === "answering") startHop(0.75);
    },
    lookAt(x, y) {
      lookGoal.set(clamp(x, -1, 1), clamp(y, -1, 1));
      if (still) lookGoal.set(0, 0);
    },
    hop() {
      if (!still && !dead) startHop(1);
    },
    resize() {
      if (dead) return;
      frame();
      render();
    },
    dispose() {
      if (dead) return;
      dead = true;
      delete canvas.dataset["edReady"];
      wake();
      seen?.disconnect();
      document.removeEventListener("visibilitychange", wake);
      const mats = new Set<Material>(Object.values(M));
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        (o.geometry as BufferGeometry).dispose();
        mats.add(o.material as Material);
        if (o instanceof InstancedMesh) o.dispose();
      });
      mats.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      key.dispose();
      renderer.dispose();
    },
  };
}
