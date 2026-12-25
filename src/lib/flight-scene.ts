import {
  AmbientLight,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DirectionalLight,
  FrontSide,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LinearFilter,
  LinearMipmapLinearFilter,
  LineSegments,
  Matrix4,
  Mesh,
  MeshPhongMaterial,
  PerspectiveCamera,
  Quaternion,
  Scene,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Texture,
  Vector3,
  WebGLRenderer,
} from "three";

// The homepage flight: a sheet of notes gets a line marked, folds along real paper-plane creases,
// picks up Tally and flies off. Everything is a function of one number, the scroll "beat".
export const LAST_BEAT = 8.2;

type Vec2 = [number, number];
type Corner = { sheet: Vec2; flat: Vec2 };
type Piece = { side: 1 | -1; n1: Vec2; n2: Vec2; f1: boolean; f2: boolean; wing: boolean; corners: Vec2[] };

const RAD = Math.PI / 180;
const HALF_H = Math.SQRT2; // half height of an A4-shaped sheet that is 2 units wide
const NOSE: Vec2 = [0, HALF_H];
const KEEL = 0.2;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const seg = (p: number, a: number, b: number) => ease(clamp((p - a) / (b - a)));

// ---------- the sheet, cut along its creases ----------

function picture(source: HTMLCanvasElement | HTMLImageElement) {
  const t = new Texture<HTMLCanvasElement | HTMLImageElement>(source);
  t.colorSpace = SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Splits a convex polygon by a line; a corner lying exactly on the line belongs to both halves. */
function cut(poly: Corner[], dist: (c: Vec2) => number): [Corner[] | null, Corner[] | null] {
  const out: Corner[] = [];
  const rest: Corner[] = [];
  poly.forEach((v, i) => {
    const w = poly[(i + 1) % poly.length];
    const dv = dist(v.flat);
    const dw = dist(w.flat);
    if (Math.abs(dv) < 1e-9) {
      out.push(v);
      rest.push(v);
    } else {
      (dv > 0 ? out : rest).push(v);
    }
    if (dv * dw < -1e-12) {
      const t = dv / (dv - dw);
      const lerp = (a: Vec2, b: Vec2): Vec2 => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
      const m = { sheet: lerp(v.sheet, w.sheet), flat: lerp(v.flat, w.flat) };
      out.push(m);
      rest.push(m);
    }
  });
  const real = (q: Corner[]) =>
    q.length > 2 && q.some((c) => Math.abs(dist(c.flat)) > 1e-6) ? q : null;
  return [real(out), real(rest)];
}

function cutSheet(): Piece[] {
  const pieces: Piece[] = [];
  for (const side of [-1, 1] as const) {
    const a = Math.PI / 8;
    const n1: Vec2 = [side * Math.SQRT1_2, Math.SQRT1_2];
    const n2: Vec2 = [side * Math.cos(a), Math.sin(a)];
    const beyond = (n: Vec2) => (c: Vec2) => (c[0] - NOSE[0]) * n[0] + (c[1] - NOSE[1]) * n[1];
    const fold = (q: Corner[], n: Vec2) =>
      q.map((v) => {
        const d = beyond(n)(v.flat);
        return { sheet: v.sheet, flat: [v.flat[0] - 2 * d * n[0], v.flat[1] - 2 * d * n[1]] as Vec2 };
      });
    const outline: Vec2[] =
      side < 0
        ? [[0, HALF_H], [side, HALF_H], [side, -HALF_H], [0, -HALF_H]]
        : [[0, HALF_H], [0, -HALF_H], [side, -HALF_H], [side, HALF_H]];
    const [corner, body] = cut(outline.map((p) => ({ sheet: p, flat: p })), beyond(n1));
    for (const [part, f1] of [[corner && fold(corner, n1), true], [body, false]] as const) {
      if (!part) continue;
      cut(part, beyond(n2)).forEach((strip, i) => {
        if (!strip) return;
        const f2 = i === 0;
        cut(f2 ? fold(strip, n2) : strip, (c) => side * c[0] - KEEL).forEach((q, j) => {
          if (q) pieces.push({ side, n1, n2, f1, f2, wing: j === 0, corners: q.map((c) => c.sheet) });
        });
      });
    }
  }
  return pieces;
}

/** Turns a point about a crease lying in the sheet's plane; `n` points away from the crease. */
function turn(p: Vector3, at: Vec2, n: Vec2, angle: number) {
  const d = (p.x - at[0]) * n[0] + (p.y - at[1]) * n[1];
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const moved = d * c - p.z * s;
  p.x += (moved - d) * n[0];
  p.y += (moved - d) * n[1];
  p.z = d * s + p.z * c;
}

function place(piece: Piece, corner: Vec2, folds: number[], p: Vector3) {
  p.set(corner[0], corner[1], 0);
  if (piece.f1) turn(p, NOSE, piece.n1, folds[0]);
  if (piece.f2) turn(p, NOSE, piece.n2, folds[1]);
  if (piece.wing) turn(p, [piece.side * KEEL, 0], [piece.side, 0], -folds[3]);
  turn(p, [0, 0], [piece.side, 0], folds[2]);
}

// ---------- what is written on it ----------

const NOTES: { text: string; kind?: "head" | "hot" }[] = [
  { text: "What I want to say", kind: "head" },
  { text: "Projects fail in the first week, not the last.", kind: "hot" },
  { text: "" },
  { text: "Why I believe it", kind: "head" },
  { text: "Fourteen buyer interviews. Eleven said theirs" },
  { text: "slipped before anyone wrote a decision down." },
  { text: "" },
  { text: "What I could add", kind: "head" },
  { text: "Q4_interviews.pdf" },
  { text: "yourblog.com/launch" },
  { text: "Voice memo from the train, 4 min" },
  { text: "" },
  { text: "Who it is for", kind: "head" },
  { text: "Founders about to kick off something big." },
];

function writePage(ctx: CanvasRenderingContext2D, marked: number) {
  const ink = "13,50,66";
  const face = '"Newsreader Variable", Georgia, serif';
  ctx.fillStyle = "#fffefb";
  ctx.fillRect(0, 0, 1024, 1448);
  ctx.fillStyle = `rgb(${ink})`;
  ctx.font = `500 68px ${face}`;
  ctx.fillText("Notes for Monday's post", 96, 186);
  NOTES.forEach(({ text, kind }, i) => {
    const y = 312 + i * 68;
    ctx.font = `${kind === "head" ? 500 : 400} ${kind === "head" ? 34 : 39}px ${face}`;
    if (kind === "hot" && marked > 0) {
      ctx.fillStyle = "#ffd84d";
      ctx.fillRect(86, y - 43, (ctx.measureText(text).width + 22) * marked, 60);
    }
    const fade = kind === "hot" ? 1 : mix(kind === "head" ? 0.62 : 0.88, kind === "head" ? 0.36 : 0.46, marked);
    ctx.fillStyle = `rgba(${ink},${fade})`;
    ctx.fillText(text, 96, y);
  });
}

// ---------- where the sheet is, and which way it faces, at each beat ----------

function facing(forward: [number, number, number], up: [number, number, number]) {
  const y = new Vector3(...forward).normalize();
  const x = new Vector3().crossVectors(y, new Vector3(...up)).normalize();
  const z = new Vector3().crossVectors(x, y);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
}

const BEATS = [0, 1.25, 2.15, 2.75, 3.75, 4.6, 5.7, 6.5, 7.2, LAST_BEAT];
const POSES = [
  facing([0.16, 1, 0.05], [-0.5, 0.05, 1]),
  facing([0, 1, -0.02], [-0.04, 0, 1]),
  facing([0.02, 1, -0.02], [-0.04, 0, 1]),
  facing([0.22, 0.86, -0.6], [0.1, 0.55, 0.9]),
  facing([0.92, 0.3, 0.05], [-0.2, 0.8, 0.62]),
  facing([1, 0.1, 0.34], [-0.05, 0.9, 0.5]),
  facing([1, 0.02, 0.3], [0.12, 0.86, 0.55]),
  facing([0.9, 0.34, 0.32], [-0.26, 0.84, 0.5]),
  facing([0.94, 0.22, 0.3], [-0.18, 0.88, 0.5]),
  facing([0.82, 0.5, -0.4], [-0.36, 0.84, 0.4]),
];
// x, y, z, scale
const WIDE = [
  [2.25, -0.06, 0, 1.12], [1.9, 0, 0.3, 1.34], [1.85, -0.05, 0.3, 1.34], [1.45, -0.1, 0, 1.24], [1.2, -0.05, 0, 1.12],
  [2, -0.42, 0.4, 1.16], [2.2, -0.26, 0.4, 1.16], [-1.65, 0.52, 0.2, 1.1], [-1.5, 0.5, 0.2, 1.1], [5.6, 3, -8, 0.9],
];
const NARROW = [
  [0.42, -1.12, 0, 0.86], [0, -0.82, 0.2, 0.98], [0, -0.84, 0.2, 0.98], [0.1, -0.8, 0, 0.92], [0.1, -0.5, 0, 0.84],
  [0.3, 0.12, 0.2, 0.86], [0.4, 0.16, 0.2, 0.86], [-0.1, -1, 0.2, 0.88], [0, -1, 0.2, 0.88], [1.9, 2.5, -9, 0.8],
];

// When each piece of text is on screen: [in, out].
const SAYS: [number, number][] = [[-1, 0.62], [0.95, 1.95], [2.2, 3.4], [4.1, 5.8], [6.15, 7.75]];

// A soft white dot, computed rather than drawn: Safari adds noise to canvas pixels as a privacy
// measure, and on soft gradients like this one it shows up as coloured speckles.
function puffTexture() {
  const n = 128;
  const px = new Uint8Array(n * n * 4).fill(255);
  for (let i = 0; i < n * n; i++) {
    const d = Math.min(1, Math.hypot((i % n) - 63.5, Math.floor(i / n) - 63.5) / 63.5);
    px[i * 4 + 3] = 255 * (d < 0.45 ? mix(0.95, 0.5, d / 0.45) : mix(0.5, 0, (d - 0.45) / 0.55));
  }
  const t = new DataTexture(px, n, n);
  t.colorSpace = SRGBColorSpace;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** Runs the flight inside `root` until the returned function is called. Throws when WebGL is missing. */
export function startFlight(root: HTMLElement, onRider: (aboard: boolean) => void): () => void {
  const stage = root.querySelector<HTMLElement>("[data-stage]")!;
  const says = [...root.querySelectorAll<HTMLElement>("[data-say]")];
  const tags = [...root.querySelectorAll<HTMLElement>("[data-tag]")];
  const strings = root.querySelector<SVGElement>("[data-strings]")!;
  const approve = root.querySelector<HTMLElement>("[data-approve]")!;
  const seat = root.querySelector<HTMLElement>("[data-seat]")!;
  const art = root.querySelector<SVGElement>("[data-art] svg")!;

  const gl = new WebGLRenderer({ antialias: true, alpha: true });
  gl.domElement.setAttribute("aria-hidden", "true");
  stage.prepend(gl.domElement);

  const scene = new Scene();
  const cam = new PerspectiveCamera(34, 1, 0.1, 90);
  const ambient = new AmbientLight(0xffffff);
  const hemi = new HemisphereLight(0xeaf6ff, 0x7fb0ca);
  const sun = new DirectionalLight(0xfffaf0);
  sun.position.set(2.2, 3.4, 5);
  scene.add(ambient, hemi, sun);

  // The sheet: every corner of every piece is placed again only while it is folding.
  const pieces = cutSheet();
  const tris: [Piece, Vec2][] = [];
  const lines: [Piece, Vec2][] = [];
  for (const p of pieces) {
    for (let i = 1; i < p.corners.length - 1; i++) {
      tris.push([p, p.corners[0]], [p, p.corners[i]], [p, p.corners[i + 1]]);
    }
    p.corners.forEach((c, i) => lines.push([p, c], [p, p.corners[(i + 1) % p.corners.length]]));
  }
  const faceGeo = new BufferGeometry();
  const facePos = new BufferAttribute(new Float32Array(tris.length * 3), 3);
  faceGeo.setAttribute("position", facePos);
  faceGeo.setAttribute(
    "uv",
    new BufferAttribute(new Float32Array(tris.flatMap(([, c]) => [(c[0] + 1) / 2, (c[1] + HALF_H) / (2 * HALF_H)])), 2)
  );
  const lineGeo = new BufferGeometry();
  const linePos = new BufferAttribute(new Float32Array(lines.length * 3), 3);
  lineGeo.setAttribute("position", linePos);

  const page = document.createElement("canvas");
  page.width = 1024;
  page.height = 1448;
  const pageCtx = page.getContext("2d")!;
  const pageTex = picture(page);
  pageTex.anisotropy = 8;
  let marked = -1;
  const mark = (m: number) => {
    if (Math.abs(m - marked) < 0.012 && m > 0 && m < 1) return;
    marked = m;
    writePage(pageCtx, m);
    pageTex.needsUpdate = true;
  };

  // Paper sits a hair behind its own crease lines, or the two flicker.
  const matte = { flatShading: true, shininess: 0, specular: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
  const front = new MeshPhongMaterial({ map: pageTex, side: FrontSide, ...matte });
  const back = new MeshPhongMaterial({ color: 0xeaf2f6, side: BackSide, ...matte });
  const crease = new LineBasicMaterial({ color: 0x7fa3b3, transparent: true, opacity: 0.55 });
  const paper = new Group();
  paper.add(new Mesh(faceGeo, front), new Mesh(faceGeo, back), new LineSegments(lineGeo, crease));
  paper.children.forEach((m) => (m.frustumCulled = false));
  scene.add(paper);

  // Tally, drawn from the same artwork as everywhere else, minus the legs (they are inside the plane).
  let rider: Sprite | null = null;
  let looks: Texture[] = []; // eyes open, eyes shut
  const portrait = (without: string) =>
    new Promise<Texture>((done) => {
      const figure = art.cloneNode(true) as SVGElement;
      figure.querySelectorAll(without).forEach((n) => n.remove());
      figure.querySelectorAll(":scope > g:not([class]) > rect").forEach((n) => n.parentElement?.remove());
      figure.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      figure.setAttribute("width", "568");
      figure.setAttribute("height", "680");
      figure.removeAttribute("class");
      const img = new Image();
      img.onload = () => done(picture(img));
      img.src = `data:image/svg+xml,${encodeURIComponent(figure.outerHTML)}`;
    });
  void Promise.all([portrait(".tt-lid, .tt-talk"), portrait(".tt-eye, .tt-talk")]).then((both) => {
    looks = both;
    rider = new Sprite(new SpriteMaterial({ map: looks[0], transparent: true, alphaTest: 0.4 }));
    rider.visible = false;
    paper.add(rider);
  });

  // Clouds: soft puffs, a bluish row underneath and a white one on top.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const puff = puffTexture();
  const lit = new SpriteMaterial({ map: puff, transparent: true, depthWrite: false, opacity: 0.92 });
  const under = lit.clone();
  const small = window.innerWidth < 700;
  const clouds: { group: Group; x: number }[] = [];
  for (let i = 0; i < (small ? 16 : 26); i++) {
    const group = new Group();
    const z = mix(-26, 1.5, rnd());
    const low = i < 15;
    const w = mix(1.6, 3.2, rnd());
    group.position.set(
      mix(-16, 16, rnd()),
      low ? mix(-5.4, -3.2, rnd()) - Math.max(0, -z) * 0.1 : mix(-1.6, 5.4, rnd()),
      low ? z : Math.min(z, -7)
    );
    for (let j = 0; j < 10; j++) {
      const s = new Sprite(j < 4 ? under : lit);
      const k = (j % 6) / 5 - 0.5;
      s.position.set(k * w * 1.7, (j < 4 ? -0.34 : 0.1 + (1 - Math.abs(k) * 2) * 0.55) + rnd() * 0.18, j < 4 ? -0.2 : rnd() * 0.2);
      const r = mix(1.1, 2, rnd()) * (1.25 - Math.abs(k));
      s.scale.set(r * 1.25, r, 1);
      group.add(s);
    }
    clouds.push({ group, x: group.position.x });
    scene.add(group);
  }

  // Streaks of wind, seen only while the plane is under way.
  const breeze = new SpriteMaterial({ map: puff, transparent: true, depthWrite: false });
  const wind = Array.from({ length: small ? 9 : 18 }, () => {
    const s = new Sprite(breeze);
    s.scale.set(mix(1.4, 3.6, rnd()), mix(0.025, 0.05, rnd()), 1);
    s.position.set(0, mix(-2.4, 2.7, rnd()), mix(-3, 1.6, rnd()));
    s.userData = { x: mix(0, 20, rnd()), speed: mix(0.8, 1.5, rnd()) };
    scene.add(s);
    return s;
  });

  // The view leans a little toward the mouse.
  const aim = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    aim.x = e.clientX / window.innerWidth - 0.5;
    aim.y = e.clientY / window.innerHeight - 0.5;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  const paint = () => {
    const night = document.documentElement.dataset.theme === "dark";
    lit.color.set(night ? 0x54789c : 0xffffff);
    under.color.set(night ? 0x2c4a69 : 0xc6e2ef);
    crease.color.set(night ? 0x35566b : 0x7fa3b3);
    breeze.color.set(night ? 0x9fc4e4 : 0xffffff);
    ambient.intensity = (night ? 0.2 : 0.35) * Math.PI;
    hemi.intensity = (night ? 0.34 : 0.42) * Math.PI;
    sun.intensity = (night ? 0.3 : 0.56) * Math.PI;
  };

  let w = 1;
  let h = 1;
  let narrow = false;
  let spots = WIDE;
  let tagSizes: Vec2[] = [];
  let stackTop = 0;
  const resize = () => {
    tagSizes = tags.map((g) => [g.offsetWidth, g.offsetHeight]);
    w = stage.clientWidth;
    h = stage.clientHeight;
    narrow = w / h < 1.16; // the same limit as the media query in flight.css
    const k = narrow && w < 560 ? 0.78 : 1;
    spots = (narrow ? NARROW : WIDE).map(([x, y, z, s]) => [x * k, y, z, s * k]);
    gl.setPixelRatio(Math.min(window.devicePixelRatio, w < 700 ? 1.75 : 2));
    gl.setSize(w, h, false);
    cam.aspect = w / h;
    cam.position.z = narrow ? 8.6 : 7.6 * Math.max(1, 1.5 / cam.aspect);
    cam.updateProjectionMatrix();

    if (narrow) {
      // The paper keeps clear of the words above it, however tall they turn out on this screen.
      const tall = 2 * cam.position.z * Math.tan((cam.fov / 2) * RAD);
      const toY = (px: number) => (0.5 - px / h) * tall;
      const below = (words: number, reach: number, poses: number[]) => {
        const end = says[words].offsetTop + says[words].offsetHeight + 14;
        for (const i of poses) spots[i][1] = Math.min(spots[i][1], toY(end) - reach * spots[i][3]);
      };
      below(0, 1.5, [0]);
      below(1, 1.44, [1, 2]);
      below(2, 1.25, [3]);
      below(4, 1.15, [7, 8]);
      // The review tags stack up from the bottom edge if they must, with the plane right above them.
      const tagsHeight = tagSizes.reduce((sum, [, th]) => sum + th + 14, 0);
      stackTop = Math.min(h * 0.54, h - tagsHeight - 6);
      spots[5][1] = spots[6][1] = toY(stackTop - 12) + 0.45 * spots[5][3];
    } else if (h < 540) {
      spots[7][1] = spots[8][1] = 0.06; // sideways phones: Tally stays out from under the header
    }
  };

  const p = new Vector3();
  const at = new Vector3();
  const q = new Quaternion();
  let beat = -1;
  let sway = 0;
  let foldKey = "";
  let drawnRope = "";
  let aboard = false;
  let last = 0;
  const born = performance.now() / 1000;

  const show = (el: HTMLElement, v: number, y: number) => {
    el.style.opacity = v.toFixed(3);
    el.style.visibility = v < 0.01 ? "hidden" : "visible";
    el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
  };

  const draw = (now: number) => {
    const box = root.getBoundingClientRect();
    const target = clamp(-box.top / Math.max(1, box.height - h)) * LAST_BEAT;
    const dt = Math.min(0.05, now - last);
    last = now;
    const before = beat;
    beat = beat < 0 ? target : beat + (target - beat) * (1 - Math.exp(-dt * 14));
    sway += (clamp((beat - before) * -2.4, -0.22, 0.22) - sway) * 0.08;

    // folding
    const folds = [178 * seg(beat, 2.3, 2.75), 176.5 * seg(beat, 2.7, 3.1), 82 * seg(beat, 3.05, 3.5), 73 * seg(beat, 3.35, 3.75)];
    const key = folds.map((f) => f.toFixed(2)).join();
    if (key !== foldKey) {
      foldKey = key;
      const a = folds.map((f) => f * RAD);
      tris.forEach(([piece, c], i) => { place(piece, c, a, p); facePos.setXYZ(i, p.x, p.y, p.z); });
      lines.forEach(([piece, c], i) => { place(piece, c, a, p); linePos.setXYZ(i, p.x, p.y, p.z); });
      facePos.needsUpdate = linePos.needsUpdate = true;
    }
    mark(seg(beat, 1.15, 1.9));

    // position and heading
    let i = 0;
    while (i < BEATS.length - 2 && beat > BEATS[i + 1]) i++;
    const t = seg(beat, BEATS[i], BEATS[i + 1]);
    const fly = seg(beat, 3.6, 4.3);
    const [a, b] = [spots[i], spots[i + 1]];
    paper.position.set(mix(a[0], b[0], t), mix(a[1], b[1], t) + Math.sin(now * 1.1) * mix(0.05, 0.1, fly), mix(a[2], b[2], t));
    paper.scale.setScalar(mix(a[3], b[3], t));
    paper.quaternion.copy(q.copy(POSES[i]).slerp(POSES[i + 1], t));
    const follow = 1 - Math.exp(-dt * 3.2);
    look.x += (aim.x - look.x) * follow;
    look.y += (aim.y - look.y) * follow;
    paper.rotateY(Math.sin(now * 0.8) * mix(0.07, 0.05, fly) + sway * fly + look.x * 0.2);
    paper.rotateX(Math.sin(now * 0.62) * 0.035 + look.y * 0.14);
    const landed = 1 - Math.pow(1 - clamp((now - born) / 1.5), 3); // the sheet drifts in on arrival
    paper.position.y += (1 - landed) * 1.5;
    paper.rotateX((1 - landed) * -0.7);

    const hop = seg(beat, 3.7, 4.15);
    if (rider) {
      rider.visible = hop > 0;
      const cheer = Math.sin(Math.PI * seg(beat, 6.75, 7.3)); // a small jump when the post is approved
      rider.position.set(0, -0.28, 0.42 + (1 - hop) * 2.6 + cheer * 0.32);
      rider.scale.set(0.76, 0.91, 1);
      rider.material.rotation = Math.sin(now * 1.7) * 0.045 + sway * 0.7;
      const blink = now % 4.6;
      rider.material.map = looks[blink < 0.13 || (blink > 0.3 && blink < 0.41) ? 1 : 0];
    }
    const drift = clamp((beat - 3.6) / 3.8) * 40 + Math.max(0, beat - 7.2) * 16 + now * 0.12;
    for (const c of clouds) {
      const x = (((c.x - drift * (1 + c.group.position.z / 40) + 17) % 34) + 34) % 34;
      c.group.position.x = x - 17;
    }
    breeze.opacity = 0.85 * fly * (1 - seg(beat, 7.7, 8.1));
    for (const s of wind) {
      s.visible = breeze.opacity > 0.01;
      s.position.x = 10 - ((s.userData.x + (drift * 1.5 + now * 2.6) * s.userData.speed) % 20);
    }
    cam.position.x = look.x * 0.8;
    cam.position.y = 0.25 * fly - look.y * 0.45;
    cam.lookAt(0, 0, 0);
    gl.render(scene, cam);

    // words
    says.forEach((el, n) => {
      const [from, to] = SAYS[n];
      const shown = from < 0 ? 1 : seg(beat, from, from + 0.3);
      const gone = seg(beat, to - 0.3, to);
      show(el, shown * (1 - gone), (1 - shown) * 90 - gone * 90);
    });
    approve.style.setProperty("--on", seg(beat, 6.75, 7.1).toFixed(3));

    // the line-by-line review trails behind the plane like luggage tags
    at.set(0, -HALF_H, 0.12).applyMatrix4(paper.matrixWorld).project(cam);
    let px = ((at.x + 1) / 2) * w;
    let py = ((1 - at.y) / 2) * h;
    const tail = { x: px, y: py };
    let rope = "";
    let stack = stackTop;
    const room = tail.x - 44;
    tags.forEach((g, j) => {
      const [tw, th] = tagSizes[j];
      if (!tw) return;
      const row = room / 3 > tw + 8 ? 3 : 2; // short of room, the last tag stays away
      const gx = narrow
        ? w / 2 - tw / 2 + (w > 560 ? (j - 1) * 34 : 0)
        : tail.x - 30 - (j + 1) * Math.min(tw + 30, room / row);
      const on = narrow || j < row ? seg(beat, 4.35 + j * 0.3, 4.75 + j * 0.3) * (1 - seg(beat, 5.6, 5.95)) : 0;
      const gy = narrow ? stack : Math.min(h - th - 14, tail.y + 34 + j * 26) + Math.sin(now * 1.3 + j * 0.9) * 9;
      stack += th + 14;
      g.style.opacity = on.toFixed(3);
      g.style.visibility = on < 0.01 ? "hidden" : "visible";
      g.style.transform = `translate3d(${(gx + (1 - on) * 90).toFixed(1)}px,${gy.toFixed(1)}px,0) rotate(${((narrow ? 0 : -1) + Math.sin(now * 1.1 + j) * 1.1).toFixed(2)}deg)`;
      if (on > 0.02 && !narrow) {
        const ex = gx + tw - 2;
        const ey = gy + th * 0.4;
        rope += `<path opacity="${on.toFixed(2)}" d="M${px.toFixed(1)} ${py.toFixed(1)}Q${((px + ex) / 2).toFixed(1)} ${(Math.max(py, ey) + 22).toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}"/>`;
        px = gx + 4;
        py = gy + 26;
      }
    });
    if (rope !== drawnRope) strings.innerHTML = drawnRope = rope;

    // the button that lets you click Tally rides along; the one in the corner stays away meanwhile
    const seated = hop > 0.02;
    if (seated) {
      at.set(0, -0.28, 0.42).applyMatrix4(paper.matrixWorld);
      const size = (0.91 * paper.scale.x * h) / (2 * Math.tan((cam.fov / 2) * RAD) * cam.position.distanceTo(at));
      at.project(cam);
      seat.style.transform = `translate3d(${(((at.x + 1) / 2) * w).toFixed(1)}px,${(((1 - at.y) / 2) * h).toFixed(1)}px,0)`;
      seat.style.setProperty("--size", `${size.toFixed(0)}px`);
    }
    if (seated !== aboard) {
      aboard = seated;
      onRider(aboard);
    }
  };

  let raf = 0;
  let visible = true;
  const loop = (ms: number) => {
    raf = requestAnimationFrame(loop);
    if (visible) draw(ms / 1000);
  };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible && aboard) {
      aboard = false;
      onRider(false);
    }
  });
  io.observe(root);
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  const theme = new MutationObserver(paint);
  theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });

  resize();
  paint();
  mark(0);
  draw(performance.now() / 1000);
  raf = requestAnimationFrame(loop);
  // The page is written again once its typeface has arrived.
  void document.fonts.load('500 68px "Newsreader Variable"').then(() => {
    const m = Math.max(0, marked);
    marked = -1;
    mark(m);
  });
  void document.fonts.ready.then(resize);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    theme.disconnect();
    window.removeEventListener("pointermove", onPointer);
    if (aboard) onRider(false);
    [faceGeo, lineGeo, front, back, crease, lit, under, breeze, puff, pageTex, ...looks, rider?.material].forEach((d) => d?.dispose());
    gl.dispose();
    gl.forceContextLoss(); // or browsers run out of 3D contexts after a dozen visits to this page
    gl.domElement.remove();
  };
}
