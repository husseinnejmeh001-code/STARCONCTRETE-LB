import { PATTERNS, COLORS, RELEASES, renderPattern } from "./patterns.js";

const WHATSAPP = "96171004573";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wa = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

// pre-filled messages on every WhatsApp link
$$("[data-wa]").forEach((a) => (a.href = wa(a.dataset.wa)));

/* ---------------- designer state ---------------- */
const state = {
  pattern: "european-fan",
  main: COLORS.find((c) => c.name === "Terracotta"),
  border: COLORS.find((c) => c.name === "Charcoal"),
  release: RELEASES[0],
  medallion: true,
  gloss: true,
  seed: 7,
};
$("#medallion").checked = state.medallion;

const canvas = $("#previewCanvas");
let raf = 0;
function draw() {
  cancelAnimationFrame(raf);
  $("#preview").classList.add("busy");
  raf = requestAnimationFrame(() =>
    setTimeout(() => {
      renderPattern(canvas, {
        pattern: state.pattern, main: state.main.hex, border: state.border.hex, release: state.release.hex,
        medallion: state.medallion, gloss: state.gloss, seed: state.seed,
      });
      $("#preview").classList.remove("busy");
    }, 0)
  );
  const p = PATTERNS.find((x) => x.id === state.pattern);
  $("#pvName").textContent = p.name + (state.medallion && p.id !== "circle-compass" ? " + compass" : "");
  $("#pvAr").textContent = p.ar;
  $("#pvColors").textContent = `${state.main.name} · ${state.border.name} border · ${state.release.name} release`;
}

/* chips & swatches */
function chip(container, items, key, label, onPick) {
  container.innerHTML = "";
  items.forEach((it) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = label ? "chip" : "swatch";
    b.setAttribute("aria-pressed", state[key] === it || state[key] === it.id);
    if (label) b.textContent = it.name;
    else { b.style.setProperty("--c", it.hex); b.title = it.name; b.setAttribute("aria-label", it.name); b.innerHTML = `<span>${it.name}</span>`; }
    b.addEventListener("click", () => {
      state[key] = label ? it.id : it;
      $$("button", container).forEach((x) => x.setAttribute("aria-pressed", x === b));
      onPick && onPick(it);
      draw();
    });
    container.appendChild(b);
  });
}
chip($("#patternChips"), PATTERNS, "pattern", true, (p) => {
  if (p.id === "circle-compass") { state.medallion = false; $("#medallion").checked = false; }
});
chip($("#mainSwatches"), COLORS, "main");
chip($("#borderSwatches"), COLORS, "border");
chip($("#releaseSwatches"), RELEASES, "release");

$("#medallion").addEventListener("change", (e) => { state.medallion = e.target.checked; draw(); });
$("#gloss").addEventListener("change", (e) => { state.gloss = e.target.checked; draw(); });
$("#shuffle").addEventListener("click", () => { state.seed = (Math.random() * 1e9) | 0; draw(); });

function selectPattern(id) {
  state.pattern = id;
  if (id === "circle-compass") { state.medallion = false; $("#medallion").checked = false; }
  $$("#patternChips button").forEach((b, i) => b.setAttribute("aria-pressed", PATTERNS[i].id === id));
  draw();
}

$("#sendDesign").addEventListener("click", () => {
  const p = PATTERNS.find((x) => x.id === state.pattern);
  const area = $("#area").value.trim(), loc = $("#location").value.trim();
  const msg = [
    "Hello Star Concrete! I'd like a quote for this design:",
    `• Pattern: ${p.name}`,
    `• Main colour: ${state.main.name}`,
    `• Border / medallion colour: ${state.border.name}`,
    `• Release (joints): ${state.release.name}`,
    `• Compass medallion: ${state.medallion || p.id === "circle-compass" ? "Yes" : "No"}`,
    `• Finish: ${state.gloss ? "Glossy sealer" : "Matte sealer"}`,
    `• Place: ${$("#place").value}`,
    `• Area: ${area ? area + " m²" : "to be measured"}`,
    `• Location: ${loc || "-"}`,
    "",
    "Thank you!",
  ].join("\n");
  window.open(wa(msg), "_blank", "noopener");
});

/* ---------------- pattern catalog ---------------- */
const grid = $("#patternGrid");
const presets = [
  ["Terracotta", "Charcoal", 0], ["Natural Grey", "Desert Tan", 0], ["Sandstone", "Charcoal", 1],
  ["Brick Red", "Cream", 3], ["Desert Tan", "Charcoal", 0], ["Slate", "Sandstone", 2],
  ["Terracotta", "Cream", 1], ["Charcoal", "Sandstone", 0], ["Sandstone", "Brick Red", 1],
];
PATTERNS.forEach((p, i) => {
  const [m, b, r] = presets[i];
  const card = document.createElement("article");
  card.className = "p-card";
  const hasPhotos = p.id === "european-fan";
  card.innerHTML = `
    <div class="p-media">
      ${hasPhotos ? `<img src="assets/img/fan-terracotta-compass.jpg" alt="European fan stamped concrete by Star Concrete" loading="lazy"><span class="p-badge">Real project photos</span>` : `<canvas width="420" height="300" aria-hidden="true"></canvas><span class="p-badge soft">Pattern preview</span>`}
    </div>
    <div class="p-body">
      <h3>${p.name} <span class="ar-name" lang="ar" dir="rtl">${p.ar}</span></h3>
      <p>${p.blurb}</p>
      <div class="p-actions">
        <button class="btn btn-primary small" type="button" data-try="${p.id}">Try it</button>
        ${hasPhotos ? `<button class="btn btn-outline small" type="button" data-photos>View photos (4)</button>` : ""}
        <a class="btn btn-outline small" target="_blank" rel="noopener" href="${wa(`Hello Star Concrete! I'm interested in the ${p.name} pattern. Can you send me photos and a price?`)}">Ask on WhatsApp</a>
      </div>
    </div>`;
  grid.appendChild(card);
  const cv = card.querySelector("canvas");
  if (cv) {
    // render lazily when the card scrolls into view
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      setTimeout(() => renderPattern(cv, {
        pattern: p.id, main: COLORS.find((c) => c.name === m).hex, border: COLORS.find((c) => c.name === b).hex,
        release: RELEASES[r].hex, seed: 11 + i,
      }), i * 40);
    }, { rootMargin: "300px" });
    io.observe(cv);
  }
});
grid.addEventListener("click", (e) => {
  const t = e.target.closest("[data-try]");
  if (t) { selectPattern(t.dataset.try); $("#designer").scrollIntoView({ behavior: "smooth" }); }
  if (e.target.closest("[data-photos]")) openLightbox(0);
});

/* ---------------- lightbox ---------------- */
const figs = $$(".gallery figure");
const lb = $("#lightbox");
let lbIndex = 0;
function openLightbox(i) {
  lbIndex = (i + figs.length) % figs.length;
  const img = figs[lbIndex].querySelector("img");
  $("img", lb).src = img.src; $("img", lb).alt = img.alt;
  $(".lb-cap", lb).textContent = figs[lbIndex].querySelector("figcaption").textContent;
  if (!lb.open) lb.showModal();
}
figs.forEach((f, i) => f.addEventListener("click", () => openLightbox(i)));
$(".lb-close", lb).addEventListener("click", () => lb.close());
$(".prev", lb).addEventListener("click", () => openLightbox(lbIndex - 1));
$(".next", lb).addEventListener("click", () => openLightbox(lbIndex + 1));
lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
lb.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") openLightbox(lbIndex + 1);
  if (e.key === "ArrowLeft") openLightbox(lbIndex - 1);
});

/* ---------------- misc ---------------- */
const header = $(".site-header");
addEventListener("scroll", () => header.classList.toggle("scrolled", scrollY > 20), { passive: true });
const rio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); rio.unobserve(e.target); } }), { threshold: 0.12 });
$$(".reveal").forEach((el) => rio.observe(el));
$("#year").textContent = new Date().getFullYear();

draw();
