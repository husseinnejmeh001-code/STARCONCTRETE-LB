// Procedural stamped-concrete renderer.
// 1) each pattern draws a "mask": red = stone tone (0 = joint), green = zone (0 main, 255 border/medallion)
// 2) the mask is turned into relief + colour: main / border colour, dark "release" antiquing in the joints,
//    stone texture, directional light and an optional wet-look sealer gloss.

const TAU = Math.PI * 2;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const tone = (r, zone = 0) => `rgb(${Math.round(185 + r * 70)},${zone},0)`;
const JOINT = "#000";

/* ---------------- helpers ---------------- */

function roughRect(ctx, x, y, w, h, rnd, chip = 4) {
  const j = () => (rnd() - 0.5) * chip;
  const c = Math.min(w, h) * 0.18;
  ctx.beginPath();
  ctx.moveTo(x + c + j(), y + j());
  ctx.lineTo(x + w - c + j(), y + j());
  ctx.lineTo(x + w + j(), y + c + j());
  ctx.lineTo(x + w + j(), y + h - c + j());
  ctx.lineTo(x + w - c + j(), y + h + j());
  ctx.lineTo(x + c + j(), y + h + j());
  ctx.lineTo(x + j(), y + h - c + j());
  ctx.lineTo(x + j(), y + c + j());
  ctx.closePath();
}

function stone(ctx, rnd, zone, path) {
  path();
  ctx.fillStyle = tone(rnd(), zone);
  ctx.fill();
}

function annularStones(ctx, cx, cy, r0, r1, len, rnd, zone, gap) {
  const mid = (r0 + r1) / 2;
  const n = Math.max(6, Math.round((TAU * mid) / len));
  const off = rnd() * TAU;
  for (let i = 0; i < n; i++) {
    const a0 = off + (i / n) * TAU, a1 = off + ((i + 1) / n) * TAU;
    const ga = gap / 2 / mid;
    ctx.beginPath();
    ctx.arc(cx, cy, r1 - gap / 2, a0 + ga, a1 - ga);
    ctx.arc(cx, cy, Math.max(0, r0 + gap / 2), a1 - ga, a0 + ga, true);
    ctx.closePath();
    ctx.fillStyle = tone(rnd(), zone);
    ctx.fill();
  }
}

/* ---------------- patterns ---------------- */

function drawFan(ctx, W, H, rnd, s) {
  const R = 125 * s, gap = 4 * s;
  ctx.fillStyle = JOINT; ctx.fillRect(0, 0, W, H);
  const dy = R * 0.52;
  let row = 0;
  for (let y = -R * 0.2; y < H + R; y += dy, row++) {
    const off = row % 2 ? R : 0;
    for (let x = -2 * R + off; x < W + 2 * R; x += 2 * R) {
      // fan: clear the full disk then lay rings of stones
      ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fillStyle = JOINT; ctx.fill();
      const rings = 5;
      for (let k = 0; k < rings; k++) {
        const r0 = (R * k) / rings, r1 = (R * (k + 1)) / rings;
        if (k === 0) {
          ctx.beginPath(); ctx.arc(x, y, r1 - gap / 2, 0, TAU);
          ctx.fillStyle = tone(rnd()); ctx.fill();
        } else annularStones(ctx, x, y, r0, r1, 26 * s, rnd, 0, gap);
      }
    }
  }
}

function drawRows(ctx, W, H, rnd, { rowH, minW, maxW, gap, chip, zone = 0, round = false }) {
  ctx.fillStyle = JOINT; ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < H + rowH; y += rowH) {
    let x = -rnd() * maxW;
    while (x < W) {
      const w = minW + rnd() * (maxW - minW);
      stone(ctx, rnd, zone, () =>
        round
          ? (ctx.beginPath(), ctx.roundRect(x + gap / 2, y + gap / 2, w - gap, rowH - gap, Math.min(w, rowH) * 0.25))
          : roughRect(ctx, x + gap / 2, y + gap / 2, w - gap, rowH - gap, rnd, chip)
      );
      x += w;
    }
  }
}

const drawCobble = (ctx, W, H, rnd, s) =>
  drawRows(ctx, W, H, rnd, { rowH: 40 * s, minW: 34 * s, maxW: 62 * s, gap: 5 * s, chip: 6 * s, round: true });

const drawEdinburgh = (ctx, W, H, rnd, s) =>
  drawRows(ctx, W, H, rnd, { rowH: 46 * s, minW: 46 * s, maxW: 110 * s, gap: 5 * s, chip: 7 * s });

function drawGrid(ctx, W, H, rnd, s, size, gap, jitter, radius) {
  ctx.fillStyle = JOINT; ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += size)
    for (let x = 0; x < W; x += size)
      stone(ctx, rnd, 0, () => {
        if (radius) { ctx.beginPath(); ctx.roundRect(x + gap / 2 + (rnd() - .5) * jitter, y + gap / 2 + (rnd() - .5) * jitter, size - gap, size - gap, radius); }
        else roughRect(ctx, x + gap / 2, y + gap / 2, size - gap, size - gap, rnd, jitter);
      });
}

const draw10x10 = (ctx, W, H, rnd, s) => drawGrid(ctx, W, H, rnd, s, 34 * s, 5 * s, 3 * s, 6 * s);

function drawMexican(ctx, W, H, rnd, s) {
  // large square slabs with a wide joint and a diamond accent at every crossing
  const size = 150 * s, gap = 12 * s;
  drawGrid(ctx, W, H, rnd, s, size, gap, 5 * s, 0);
  for (let y = 0; y <= H + size; y += size)
    for (let x = 0; x <= W + size; x += size) {
      const d = 22 * s;
      ctx.beginPath();
      ctx.moveTo(x, y - d); ctx.lineTo(x + d, y); ctx.lineTo(x, y + d); ctx.lineTo(x - d, y); ctx.closePath();
      ctx.fillStyle = JOINT; ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, y - d + gap * .6); ctx.lineTo(x + d - gap * .6, y); ctx.lineTo(x, y + d - gap * .6); ctx.lineTo(x - d + gap * .6, y); ctx.closePath();
      ctx.fillStyle = tone(rnd(), 255); ctx.fill();
    }
}

function drawWood(ctx, W, H, rnd, s) {
  const ph = 62 * s, gap = 5 * s;
  ctx.fillStyle = JOINT; ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += ph) {
    let x = -rnd() * 300 * s;
    while (x < W) {
      const w = (200 + rnd() * 220) * s;
      ctx.fillStyle = tone(0.7 + rnd() * 0.3);
      ctx.fillRect(x + gap / 2, y + gap / 2, w - gap, ph - gap);
      // grain
      ctx.save();
      ctx.beginPath(); ctx.rect(x + gap / 2, y + gap / 2, w - gap, ph - gap); ctx.clip();
      for (let g = 0; g < 7; g++) {
        const gy = y + gap + rnd() * (ph - 2 * gap);
        ctx.strokeStyle = `rgb(${130 + rnd() * 50},0,0)`;
        ctx.lineWidth = (0.8 + rnd() * 1.4) * s;
        ctx.beginPath(); ctx.moveTo(x, gy);
        for (let t = 0; t <= w; t += 20 * s) ctx.lineTo(x + t, gy + Math.sin(t / (40 * s) + g) * 2.5 * s);
        ctx.stroke();
      }
      if (rnd() < 0.35) {
        const kx = x + rnd() * w, ky = y + ph / 2;
        for (let k = 3; k > 0; k--) {
          ctx.strokeStyle = `rgb(${120 + k * 15},0,0)`; ctx.lineWidth = 1.2 * s;
          ctx.beginPath(); ctx.ellipse(kx, ky, k * 6 * s, k * 3 * s, 0, 0, TAU); ctx.stroke();
        }
      }
      ctx.restore();
      // nail holes
      ctx.fillStyle = "rgb(60,0,0)";
      [[x + 12 * s, y + ph * .3], [x + 12 * s, y + ph * .7]].forEach(([nx, ny]) => { ctx.beginPath(); ctx.arc(nx, ny, 2 * s, 0, TAU); ctx.fill(); });
      x += w;
    }
  }
}

function drawAshlar(ctx, W, H, rnd, s) {
  const tile = 220 * s, gap = 5 * s;
  ctx.fillStyle = JOINT; ctx.fillRect(0, 0, W, H);
  const split = (x, y, w, h, depth) => {
    if (depth > 3 || (depth > 1 && rnd() < 0.3) || Math.min(w, h) < 55 * s) {
      stone(ctx, rnd, 0, () => roughRect(ctx, x + gap / 2, y + gap / 2, w - gap, h - gap, rnd, 5 * s));
      return;
    }
    const t = 0.3 + rnd() * 0.4;
    if (w > h * (0.8 + rnd() * 0.4)) { split(x, y, w * t, h, depth + 1); split(x + w * t, y, w * (1 - t), h, depth + 1); }
    else { split(x, y, w, h * t, depth + 1); split(x, y + h * t, w, h * (1 - t), depth + 1); }
  };
  for (let y = 0; y < H; y += tile) for (let x = 0; x < W; x += tile) split(x, y, tile, tile, 0);
}

// random flagstone (voronoi), written directly into the image
function flagstone(ctx, W, H, rnd, s, cellPx = 80) {
  const cell = cellPx * s, gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2;
  const pts = [];
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++)
    pts.push([(i - 1 + 0.15 + rnd() * 0.7) * cell, (j - 1 + 0.15 + rnd() * 0.7) * cell, rnd()]);
  const img = ctx.createImageData(W, H), d = img.data, gap = 3.2 * s;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const ci = Math.floor(x / cell) + 1, cj = Math.floor(y / cell) + 1;
      let d1 = 1e9, d2 = 1e9, best = 0;
      for (let jj = cj - 1; jj <= cj + 1; jj++)
        for (let ii = ci - 1; ii <= ci + 1; ii++) {
          const p = pts[jj * gw + ii]; if (!p) continue;
          const dd = Math.hypot(p[0] - x, p[1] - y);
          if (dd < d1) { d2 = d1; d1 = dd; best = p[2]; } else if (dd < d2) d2 = dd;
        }
      const o = (y * W + x) * 4;
      d[o] = d2 - d1 < gap ? 0 : 185 + best * 70; d[o + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
}

function drawMedallion(ctx, cx, cy, R, rnd, s) {
  const gap = 4 * s;
  // smooth border band (zone 1)
  ctx.beginPath(); ctx.arc(cx, cy, R + gap, 0, TAU); ctx.fillStyle = JOINT; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fillStyle = tone(0.8, 255); ctx.fill();
  const inner = R * 0.78;
  ctx.beginPath(); ctx.arc(cx, cy, inner, 0, TAU); ctx.fillStyle = JOINT; ctx.fill();
  // concentric cobbles
  const rings = 4, cR = R * 0.3;
  for (let k = 0; k < rings; k++) {
    const r0 = cR + ((inner - cR) * k) / rings, r1 = cR + ((inner - cR) * (k + 1)) / rings;
    annularStones(ctx, cx, cy, r0, r1, 30 * s, rnd, 0, gap);
  }
  // compass rose
  ctx.beginPath(); ctx.arc(cx, cy, cR - gap / 2, 0, TAU); ctx.fillStyle = tone(0.9, 255); ctx.fill();
  ctx.lineWidth = gap * 0.8; ctx.strokeStyle = JOINT;
  ctx.beginPath(); ctx.arc(cx, cy, cR * 0.8, 0, TAU); ctx.stroke();
  const star = (n, r, rIn, rot, zone) => {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (i / (n * 2)) * TAU - Math.PI / 2, rr = i % 2 ? rIn : r;
      ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fillStyle = tone(0.95, zone); ctx.fill(); ctx.stroke();
  };
  star(4, cR * 0.62, cR * 0.14, Math.PI / 4, 0);
  star(4, cR * 0.92, cR * 0.16, 0, 0);
  ctx.beginPath(); ctx.arc(cx, cy, cR * 0.1, 0, TAU); ctx.fillStyle = tone(1, 255); ctx.fill(); ctx.stroke();
}

function drawDecor(ctx, W, H, rnd, s) {
  flagstone(ctx, W, H, rnd, s, 85);
  // flowing cobble border ribbon (zone 1)
  const path = [];
  for (let x = -40; x <= W + 40; x += 8) path.push([x, H * 0.5 + Math.sin(x / (W * 0.18)) * H * 0.16]);
  const band = 46 * s;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const line = (w, c) => { ctx.beginPath(); path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); };
  line(band + 8 * s, JOINT);
  line(band, tone(0.85, 255));
  // cross joints along the ribbon
  ctx.strokeStyle = JOINT; ctx.lineWidth = 4 * s;
  for (let i = 2; i < path.length - 2; i += 4) {
    const [x0, y0] = path[i - 1], [x1, y1] = path[i + 1], [x, y] = path[i];
    const nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny);
    ctx.beginPath();
    ctx.moveTo(x + (nx / l) * band / 2, y + (ny / l) * band / 2);
    ctx.lineTo(x - (nx / l) * band / 2, y - (ny / l) * band / 2);
    ctx.stroke();
  }
}

function drawCircleCompass(ctx, W, H, rnd, s) {
  flagstone(ctx, W, H, rnd, s, 80);
  drawMedallion(ctx, W / 2, H / 2, Math.min(W, H) * 0.44, rnd, s);
}

/* ---------------- catalogue ---------------- */

export const PATTERNS = [
  { id: "european-fan", name: "European Fan", ar: "المروحة الأوروبية", draw: drawFan, blurb: "Classic fan-shaped cobble arcs: an elegant, old-world look for driveways and courtyards." },
  { id: "decor", name: "Decor", ar: "ديكور", draw: drawDecor, blurb: "Free-form stone with flowing coloured borders: made to be different." },
  { id: "edinburgh", name: "Edinburgh Stamp", ar: "طبعة إدنبرة", draw: drawEdinburgh, blurb: "Rectangular hand-cut setts in random lengths, like an old European street." },
  { id: "mexican", name: "Mexican", ar: "المكسيكي", draw: drawMexican, blurb: "Large square slabs with deep joints and diamond accents: bold and clean." },
  { id: "circle-compass", name: "Circle & Compass", ar: "الدائرة والبوصلة", draw: drawCircleCompass, blurb: "A circular cobble medallion with a compass rose: the centrepiece of any yard." },
  { id: "ashlar", name: "Ashlar", ar: "أشلار", draw: drawAshlar, blurb: "Rectangular slate pieces in mixed sizes for a natural cut-stone floor." },
  { id: "wood", name: "Wood Stamp", ar: "طبعة الخشب", draw: drawWood, blurb: "Wooden planks with real grain, knots and nail holes, but made of concrete." },
  { id: "10x10", name: "10 × 10", ar: "عشرة × عشرة", draw: draw10x10, blurb: "Small square cobbles in a neat grid: timeless and practical." },
  { id: "cobblestone", name: "Cobble Stone", ar: "حجر الكوبل", draw: drawCobble, blurb: "Rounded cobbles in running rows: the traditional village-square look." },
];

export const COLORS = [
  { name: "Natural Grey", ar: "رمادي طبيعي", hex: "#8e9093" },
  { name: "Charcoal", ar: "فحمي", hex: "#55575c" },
  { name: "Sandstone", ar: "رملي", hex: "#c9a46a" },
  { name: "Desert Tan", ar: "بيج صحراوي", hex: "#ddbb83" },
  { name: "Cream", ar: "كريمي", hex: "#e4d7bb" },
  { name: "Terracotta", ar: "تيراكوتا", hex: "#bd5a2d" },
  { name: "Brick Red", ar: "أحمر قرميدي", hex: "#9a3b27" },
  { name: "Slate", ar: "رمادي مزرق", hex: "#626c78" },
];
export const RELEASES = [
  { name: "Charcoal", ar: "فحمي", hex: "#26272a" },
  { name: "Dark Walnut", ar: "جوزي غامق", hex: "#3f2517" },
  { name: "Antique Grey", ar: "رمادي عتيق", hex: "#5d5d5f" },
  { name: "Deep Brick", ar: "قرميدي غامق", hex: "#5a2215" },
];

/* ---------------- shading ---------------- */

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function makeNoise(W, H, cell, rnd) {
  const gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2;
  const g = new Float32Array(gw * gh).map(() => rnd());
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const fy = y / cell, j = fy | 0, ty = fy - j, sy = ty * ty * (3 - 2 * ty);
    for (let x = 0; x < W; x++) {
      const fx = x / cell, i = fx | 0, tx = fx - i, sx = tx * tx * (3 - 2 * tx);
      const a = g[j * gw + i], b = g[j * gw + i + 1], c = g[(j + 1) * gw + i], d = g[(j + 1) * gw + i + 1];
      out[y * W + x] = a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    }
  }
  return out;
}

function boxBlur(src, W, H, r) {
  const tmp = new Float32Array(src.length), out = new Float32Array(src.length), n = 2 * r + 1;
  for (let y = 0; y < H; y++) {
    let acc = 0;
    for (let x = -r; x <= r; x++) acc += src[y * W + Math.min(W - 1, Math.max(0, x))];
    for (let x = 0; x < W; x++) {
      tmp[y * W + x] = acc / n;
      acc += src[y * W + Math.min(W - 1, x + r + 1)] - src[y * W + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < W; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(H - 1, Math.max(0, y)) * W + x];
    for (let y = 0; y < H; y++) {
      out[y * W + x] = acc / n;
      acc += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x];
    }
  }
  return out;
}

export function renderPattern(canvas, opts) {
  const { pattern = "european-fan", main = COLORS[5].hex, border = COLORS[1].hex, release = RELEASES[0].hex,
    medallion = false, gloss = true, seed = 7 } = opts;
  const W = canvas.width, H = canvas.height, s = W / 640;
  const rnd = mulberry32(seed);
  const mc = document.createElement("canvas");
  mc.width = W; mc.height = H;
  const ctx = mc.getContext("2d", { willReadFrequently: true });
  const def = PATTERNS.find((p) => p.id === pattern) || PATTERNS[0];
  def.draw(ctx, W, H, rnd, s);
  if (medallion && pattern !== "circle-compass") drawMedallion(ctx, W / 2, H / 2, Math.min(W, H) * 0.36, rnd, s);

  const m = ctx.getImageData(0, 0, W, H).data;
  const N = W * H;
  const solid = new Float32Array(N), toneA = new Float32Array(N), zoneA = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = m[i * 4];
    solid[i] = r > 40 ? 1 : 0;
    toneA[i] = r / 255;
    zoneA[i] = m[i * 4 + 1] / 255;
  }
  const relief = boxBlur(boxBlur(solid, W, H, Math.max(1, Math.round(2 * s))), W, H, Math.max(1, Math.round(1.5 * s)));
  const zone = boxBlur(zoneA, W, H, 1);
  const fine = makeNoise(W, H, 4 * s, rnd), mid = makeNoise(W, H, 14 * s, rnd), big = makeNoise(W, H, 70 * s, rnd);

  const h = new Float32Array(N);
  for (let i = 0; i < N; i++) h[i] = relief[i] * 1.0 + (fine[i] - 0.5) * 0.05 + (mid[i] - 0.5) * 0.16 + (toneA[i] - 0.85) * 0.25;

  const cM = hex(main), cB = hex(border), cR = hex(release);
  const out = new ImageData(W, H), o = out.data;
  const lx = -0.55, ly = -0.6, lz = 0.58, k = 3.2 / s;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const hx = h[i - (x > 0 ? 1 : 0)] - h[i + (x < W - 1 ? 1 : 0)];
      const hy = h[i - (y > 0 ? W : 0)] - h[i + (y < H - 1 ? W : 0)];
      let nx = hx * k, ny = hy * k, nz = 1;
      const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      const diff = Math.max(0, nx * lx + ny * ly + nz * lz);
      // release antiquing: strong in joints + blotchy over the surface
      const ant = Math.min(1, Math.max(0, (1 - relief[i]) * 1.1 + (big[i] - 0.5) * 0.7 + (mid[i] - 0.6) * 0.5));
      const z = zone[i], var1 = 0.86 + fine[i] * 0.16 + (toneA[i] - 0.85) * 0.35;
      const light = 0.42 + diff * 0.78;
      // specular: half vector between light and view (0,0,1)
      let spec = 0;
      if (gloss) {
        const hxv = lx, hyv = ly, hzv = lz + 1, hl = Math.hypot(hxv, hyv, hzv);
        spec = Math.pow(Math.max(0, (nx * hxv + ny * hyv + nz * hzv) / hl), 60) * 0.55 * (0.6 + big[i] * 0.8);
      }
      for (let c = 0; c < 3; c++) {
        const base = (cM[c] * (1 - z) + cB[c] * z) * var1;
        const col = base * (1 - ant * 0.78) + cR[c] * ant * 0.78;
        o[i * 4 + c] = Math.min(255, col * light * (gloss ? 1.02 : 0.95) + spec * 255);
      }
      o[i * 4 + 3] = 255;
    }
  canvas.getContext("2d").putImageData(out, 0, 0);
}
