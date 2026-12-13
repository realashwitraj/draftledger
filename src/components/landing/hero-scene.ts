// Canvas layer behind the hero cards: night sky, orbit rings over the horizon, and glyph "ink"
// that circles each source file, then peels off along a curve into the post as the hero scrolls.
// Positions are read from the DOM every frame, so it follows the CSS scroll transforms exactly.

type Box = { x: number; y: number; w: number; h: number };

const GLYPHS = "aeinorstlcdumhpgbywk0123456789%§¶";
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function startHeroScene(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  readP: () => number,
  readStory: () => number
): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const small = window.matchMedia("(max-width: 1023px)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const parts = Array.from({ length: small ? 200 : 520 }, (_, i) => ({
    s: i % 6,
    t0: Math.random(),
    sp: 0.00005 + Math.random() * 0.00007, // path laps per ms
    k0: Math.random(), // when this particle leaves its card, 0..1 of the flow
    kc: 0, // current blend between orbiting its card (0) and flowing to the post (1)
    a: Math.random() * Math.PI * 2,
    osp: (Math.random() - 0.5) * 0.0011,
    or: 0.8 + Math.random() * 0.5,
    wob: Math.random() * Math.PI * 2,
    tx: Math.random(),
    ty: Math.random(),
    g: Math.random() < 0.34 ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : "",
    size: 1 + Math.random() * 1.4,
  }));
  const stars = Array.from({ length: small ? 50 : 130 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.62,
    r: 0.3 + Math.random() * 1.1,
    tw: Math.random() * Math.PI * 2,
  }));

  let w = 0;
  let h = 0;
  let raf = 0;
  let last = 0;
  let inView = true;
  let accent = "#f97316";
  let light = false;
  let mx = 0;
  let my = 0;
  let tmx = 0;
  let tmy = 0;
  let lastSetMx = 0;
  let lastSetMy = 0;

  const horizonEl = stage.querySelector(".hz-horizon");
  const cardEls = Array.from(stage.querySelectorAll(".hz-card-in"));

  const readColors = () => {
    accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || accent;
    light = document.documentElement.dataset.theme === "light";
  };
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    w = r.width;
    h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const boxOf = (el: Element | null, origin: DOMRect): Box | null => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!r.width) return null;
    return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (!inView || document.hidden) {
      last = 0;
      return;
    }
    const dt = Math.min(34, now - (last || now));
    last = now;
    const p = readP();

    // Pointer parallax, frame-rate-independently eased so cards drift rather than snap.
    const ptrEase = 1 - Math.exp(-0.015 * dt);
    mx += (tmx - mx) * ptrEase;
    my += (tmy - my) * ptrEase;

    // Read all DOM geometry before mutating CSS variables on the stage to avoid forced layout thrash.
    const origin = canvas.getBoundingClientRect();
    if (Math.abs(origin.width - w) > 1 || Math.abs(origin.height - h) > 1) resize();
    const hz = boxOf(horizonEl, origin);
    const sources = cardEls.map((el) => boxOf(el, origin));
    const postEl = stage.querySelector(".hz-post-body");
    const post = boxOf(postEl, origin);

    if (Math.abs(mx - lastSetMx) > 0.001 || Math.abs(my - lastSetMy) > 0.001) {
      lastSetMx = mx;
      lastSetMy = my;
      stage.style.setProperty("--mx", mx.toFixed(3));
      stage.style.setProperty("--my", my.toFixed(3));
    }

    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = light ? "source-over" : "lighter";
    ctx.fillStyle = accent;
    ctx.strokeStyle = accent;

    // Stars come out as the dark sky deepens.
    if (!light) {
      ctx.fillStyle = "#fff6e8";
      for (const s of stars) {
        const a = (0.15 + 0.7 * p) * (0.55 + 0.45 * Math.sin(now * 0.0014 + s.tw));
        ctx.globalAlpha = a;
        ctx.fillRect(s.x * w, s.y * h, s.r, s.r);
      }
      ctx.fillStyle = accent;
    }

    // Orbit rings around the horizon, each with a small satellite.
    if (hz) {
      const cx = hz.x + hz.w / 2;
      const cy = hz.y + hz.h;
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        const rx = hz.w / 2 + i * w * 0.07;
        const ry = hz.h + i * h * 0.085;
        ctx.globalAlpha = light ? 0.22 - i * 0.04 : 0.2 - i * 0.04;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        const ang = Math.PI + ((now * 0.00003 * (4 - i) + i * 0.29) % 1) * Math.PI;
        const sx = cx + Math.cos(ang) * rx;
        const sy = cy + Math.sin(ang) * ry;
        ctx.globalAlpha = 0.18;
        ctx.beginPath();
        ctx.arc(sx, sy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (!post) return;
    const story = readStory();

    const flow = sstep(0.03, 0.34, p);
    const end = 1 - sstep(0.8, 0.97, p);
    const cardA = clamp01(1.5 - 1.7 * p);
    const tx = post.x + post.w / 2;
    const ty = post.y + post.h / 2;

    // Citation threads: dashed curves from each file to the post, marching toward it.
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 7]);
    ctx.lineDashOffset = -now * 0.03;
    sources.forEach((s, i) => {
      if (!s) return;
      const a = Math.max(flow, i === story ? 1 : 0) * 0.5 * end;
      if (a < 0.01) return;
      const sx = s.x + s.w / 2;
      const sy = s.y + s.h / 2;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + (sx - tx) * 0.35, Math.min(sy, ty) - 40, tx, ty);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    ctx.font = "500 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    for (const q of parts) {
      const s = sources[q.s];
      if (!s) continue;
      const sx = s.x + s.w / 2;
      const sy = s.y + s.h / 2;
      q.a += q.osp * dt;
      const ox = sx + Math.cos(q.a) * (s.w / 2) * q.or * 1.12;
      const oy = sy + Math.sin(q.a) * (s.h / 2) * q.or * 1.9;
      let x = ox;
      let y = oy;
      let alpha = 0.32 * cardA;

      // Scrolling releases every card; on its own, only the active story's card streams.
      const want = Math.max(sstep(q.k0 * 0.55, q.k0 * 0.55 + 0.45, flow), q.s === story ? sstep(0, 0.6, q.kc + q.k0 * 0.4) : 0);
      q.kc += (want - q.kc) * Math.min(1, dt * 0.004);
      const k = q.kc;
      if (k > 0) {
        const u = (q.t0 + now * q.sp) % 1;
        const iu = 1 - u;
        const ex = post.x + q.tx * post.w;
        const ey = post.y + q.ty * post.h;
        const cx = sx + (sx - ex) * 0.35;
        const cy = Math.min(sy, ey) - 40;
        const wob = Math.sin(u * 9 + q.wob) * 8 * iu;
        const bx = iu * iu * sx + 2 * iu * u * cx + u * u * ex + wob;
        const by = iu * iu * sy + 2 * iu * u * cy + u * u * ey;
        x = ox + (bx - ox) * k;
        y = oy + (by - oy) * k;
        alpha = alpha * (1 - k) + Math.sin(Math.PI * u) * (light ? 0.75 : 0.9) * k;
      }
      alpha *= end;
      if (alpha < 0.02) continue;
      ctx.globalAlpha = alpha;
      if (q.g) ctx.fillText(q.g, x, y);
      else ctx.fillRect(x, y, q.size, q.size);
    }
    ctx.globalAlpha = 1;
  };

  const onPointer = (e: PointerEvent) => {
    tmx = (e.clientX / window.innerWidth) * 2 - 1;
    tmy = (e.clientY / window.innerHeight) * 2 - 1;
  };
  const io = new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
  });
  const themeWatch = new MutationObserver(readColors);

  readColors();
  resize();
  io.observe(stage);
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  if (finePointer) window.addEventListener("pointermove", onPointer, { passive: true });
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    themeWatch.disconnect();
    window.removeEventListener("pointermove", onPointer);
  };
}
