// Partes interactivas de cada sección. Usa las funciones de script.js.
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Botones vivos: inclinación con el mouse y onda al tocar ----------
const LIVE = ".btn, .get a, .have, .seg button, .check, #pairUse, .pick";
if (!calm) {
  document.addEventListener("pointermove", (e) => {
    const b = e.pointerType === "mouse" && e.target.closest?.(LIVE);
    if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 16}deg`);
    b.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * 14}deg`);
  });
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest?.(`${LIVE}, details`);
    if (!b) return;
    const r = b.getBoundingClientRect(), w = document.createElement("span");
    w.className = "wave";
    w.style.left = `${e.clientX - r.left}px`;
    w.style.top = `${e.clientY - r.top}px`;
    b.append(w);
    setTimeout(() => w.remove(), 700);
  });
}
const press = (group, on) => group.forEach((b) => b.setAttribute("aria-pressed", String(b === on)));

// ---------- Quiénes somos: cada concepto se dibuja sobre el mismo gráfico ----------
const SMC = [
  "El precio avanza en escalones. Cuando rompe el último máximo y deja un mínimo más alto, la estructura es alcista.",
  "Debajo de mínimos parecidos se juntan muchos stops. El precio suele ir a buscarlos antes de girar.",
  "Es la zona de la última caída antes de un impulso fuerte. Si el precio regresa ahí, puede reaccionar.",
  "Todo junto: barre la liquidez, impulsa con fuerza, regresa a la zona y continúa. Es la secuencia que aprendes a buscar.",
];
const ideas = $$("#quienes .pick");
function showIdea(i) {
  press(ideas, ideas[i]);
  $("smcMsg").textContent = SMC[i];
  $("smc").dataset.on = i;
  for (const [el, cls] of [[$("smc"), "go"], [$("smcMsg"), "in"]]) { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); }
}
ideas.forEach((b, i) => b.addEventListener("click", () => showIdea(i)));
showIdea(0);

// ---------- Cursos ----------
const tabs = $$("#cursos .pick");
function pickTab(i, focus) {
  tabs.forEach((t, k) => {
    t.setAttribute("aria-selected", String(k === i));
    t.tabIndex = k === i ? 0 : -1;
    $(`pan${k}`).hidden = k !== i;
  });
  if (focus) tabs[i].focus();
}
tabs.forEach((t, i) => {
  t.addEventListener("click", () => pickTab(i));
  t.addEventListener("keydown", (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); pickTab((i + d + tabs.length) % tabs.length, true); }
  });
});
pickTab(0);

// Encuentra el soporte
const hots = $$(".hot");
function tapHot(g) {
  const chart = $("supChart");
  if (chart.classList.contains("done")) return;
  if (g.dataset.low === "1") g.classList.add("ok");
  else { g.classList.add("no"); setTimeout(() => g.classList.remove("no"), 900); }
  const left = 3 - $$(".hot.ok").length;
  if (!left) chart.classList.add("done");
  $("supMsg").textContent = !left ? "¡Eso es! El precio rebotó tres veces en la misma zona: ese es tu soporte."
    : g.dataset.low === "1" ? `Bien, ahí rebotó. Te ${left === 1 ? "falta 1" : `faltan ${left}`}.`
    : "Ese es un techo: ahí el precio dejó de subir. Busca abajo.";
}
hots.forEach((g) => {
  g.addEventListener("click", () => tapHot(g));
  g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tapHot(g); } });
});
$("supReset").addEventListener("click", () => {
  hots.forEach((g) => g.classList.remove("ok", "no"));
  $("supChart").classList.remove("done");
  $("supMsg").textContent = "Te faltan 3.";
});

// Mala racha
$("bars").innerHTML = Array.from({ length: 11 }, (_, i) => `<i style="--i:${i}"></i>`).join("");
function drawStreak() {
  const r = Number($("streak").value), left = (1 - r / 100) ** 10;
  $("streakOut").textContent = `${r}%`;
  $$("#bars i").forEach((b, i) => { b.style.transform = `scaleY(${(1 - r / 100) ** i})`; });
  $("streakMsg").textContent = `Te quedan ${usd(1000 * left)}. Para volver a $1,000 tendrías que ganar ${((1 / left - 1) * 100).toFixed(0)}%.`;
}
$("streak").addEventListener("input", drawStreak);
drawStreak();

// Lista antes de entrar
const checks = $$(".check");
checks.forEach((c) => c.addEventListener("click", () => {
  c.setAttribute("aria-pressed", String(c.getAttribute("aria-pressed") !== "true"));
  const n = checks.filter((x) => x.getAttribute("aria-pressed") === "true").length;
  $("ring").style.strokeDasharray = `${n * 20} 100`;
  $("ring").closest(".gauge").classList.toggle("go", n === 5);
  $("planMsg").innerHTML = `<b>${n} de 5</b>${n === 5 ? "Cumples tu plan" : n > 2 ? "Casi, falta revisar" : "Mejor espera"}`;
}));

// ---------- Señales: gráfica y chat al mismo tiempo ----------
const SIG = [
  { sym: "EURUSD", side: "COMPRA", icon: "🟢", entry: 1.067, sl: 1.0645, tp1: 1.0695, tp2: 1.072,
    path: [1.067, 1.0662, 1.0676, 1.0667, 1.0685, 1.0679, 1.0695, 1.0687, 1.0703, 1.0697, 1.0712, 1.072],
    ev: { 6: ["tp1", "✅ TP1 alcanzado, +25 pips. Cierra la mitad y mueve el stop a la entrada."], 11: ["tp2", "✅ TP2 alcanzado, +50 pips. Operación cerrada."] } },
  { sym: "GBPUSD", side: "VENTA", icon: "🔴", entry: 1.2775, sl: 1.28, tp1: 1.275, tp2: 1.2725,
    path: [1.2775, 1.2767, 1.2773, 1.276, 1.277, 1.2764, 1.2779, 1.2773, 1.2789, 1.2784, 1.28],
    ev: { 10: ["sl", "❌ Stop alcanzado, −25 pips. Operación cerrada, pérdida de 1%."] } },
];
let run = 0; // cada reproducción nueva cancela la anterior
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
async function say(html, id) {
  const chat = $("chat");
  $("tgState").textContent = "escribiendo…";
  const dots = document.createElement("div");
  dots.className = "typing";
  dots.innerHTML = "<i></i><i></i><i></i>";
  chat.append(dots);
  chat.scrollTop = chat.scrollHeight;
  await wait(800);
  dots.remove();
  if (id !== run) return;
  const m = document.createElement("div");
  m.className = "msg";
  m.innerHTML = html;
  chat.append(m);
  chat.scrollTop = chat.scrollHeight;
  $("tgState").textContent = "canal privado";
}
async function play(i) {
  const s = SIG[i], id = ++run;
  press($$("[data-play]"), $$("[data-play]")[i]);
  $("chat").replaceChildren();
  const lv = { tp2: s.tp2, tp1: s.tp1, entry: s.entry, sl: s.sl };
  const lo = Math.min(s.sl, s.tp2), hi = Math.max(s.sl, s.tp2), pad = (hi - lo) * 0.1;
  const Y = (p) => 262 - ((p - lo + pad) / (hi - lo + 2 * pad)) * 254;
  const X = (k) => 128 + (k / (s.path.length - 1)) * 372;
  const names = { tp2: "TP2", tp1: "TP1", entry: "Entrada", sl: "Stop" };
  $("sigChart").innerHTML = Object.entries(lv).map(([k, p]) => `<line class="lv ${k.startsWith("tp") ? "tp" : k}" data-lv="${k}" x1="128" x2="512" y1="${Y(p)}" y2="${Y(p)}"/><text x="10" y="${Y(p) + 5}">${names[k]} ${p.toFixed(4)}</text>`).join("") +
    '<polyline class="pr"/><circle class="halo" r="8"/><circle class="tip" r="5"/>';
  const line = $("sigChart").querySelector(".pr"), tips = $$("#sigChart circle");
  await say(`<p><b>${s.icon} ${s.sym} | ${s.side}</b></p><dl><div><dt>Entrada</dt><dd>${s.entry.toFixed(4)}</dd></div><div><dt>Stop loss</dt><dd>${s.sl.toFixed(4)}</dd></div><div><dt>TP1</dt><dd>${s.tp1.toFixed(4)}</dd></div><div><dt>TP2</dt><dd>${s.tp2.toFixed(4)}</dd></div></dl><p>Riesgo: 1% de la cuenta</p>`, id);
  const last = s.path.length - 1, fired = new Set();
  const draw = (k) => {
    const n = Math.floor(k), f = k - n;
    const pts = s.path.slice(0, n + 1).map((p, a) => [X(a), Y(p)]);
    if (n < last) pts.push([X(k), Y(s.path[n] + (s.path[n + 1] - s.path[n]) * f)]);
    line.setAttribute("points", pts.map((p) => p.join()).join(" "));
    tips.forEach((c) => { c.setAttribute("cx", pts.at(-1)[0]); c.setAttribute("cy", pts.at(-1)[1]); });
    for (const [at, [lvl, text]] of Object.entries(s.ev)) if (k >= at && !fired.has(at)) {
      fired.add(at);
      $("sigChart").querySelector(`[data-lv=${lvl}]`).classList.add("hit");
      say(`<blockquote><b>${s.sym} | ${s.side}</b>Entrada ${s.entry.toFixed(4)}</blockquote><p>${text}</p>`, id);
    }
  };
  if (id !== run) return;
  if (calm) return draw(last);
  let k = 0, prev = performance.now();
  const tick = (now) => {
    if (id !== run) return;
    k = Math.min(last, k + Math.max(0, Math.min(now - prev, 60)) / 620);
    prev = now;
    draw(k);
    if (k < last) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
$$("[data-play]").forEach((b, i) => b.addEventListener("click", () => play(i)));
let seen = false;
new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) { seen = true; play(0); } }).observe($("sigChart"));

// ---------- Herramientas ----------
const F = $("calc").elements;
const val = (k) => Number(F[k].value);
const setPrice = (k, p) => { F[k].value = p.toFixed(digitsOf(pair, val("entry"))); touched = true; };
const DH = 240, MID = 120, REACH = 96;
let scale = 1, dragging = null;
function drawDrag() {
  const [e, s, t] = ["entry", "stop", "target"].map(val);
  const ok = [e, s, t].every((n) => n > 0) && (s - e) * (t - e) < 0;
  $("drag").style.visibility = ok ? "" : "hidden";
  if (!ok) return;
  press($$("[data-side]"), $$("[data-side]")[t > e ? 0 : 1]);
  $$("[data-risk]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.risk) === val("risk"))));
  if (!dragging) scale = REACH / Math.max(Math.abs(s - e), Math.abs(t - e));
  const Y = (p) => MID - (p - e) * scale;
  const zone = (p, c) => `<rect class="${c}" x="0" width="440" y="${Math.min(MID, Y(p))}" height="${Math.abs(MID - Y(p))}"/>`;
  const handle = (k, p, name) => `<g class="hd ${k}${dragging === k ? " on" : ""}" data-k="${k}"><rect x="112" y="${Y(p) - 16}" width="216" height="32" rx="8"/><text x="130" y="${Y(p) + 5}">${name} ${F[k].value}</text><path d="M306 ${Y(p) - 3}l5-5 5 5M306 ${Y(p) + 3}l5 5 5-5"/></g>`;
  $("drag").innerHTML = zone(t, "zg") + zone(s, "zl") + `<line class="en" x1="0" x2="440" y1="${MID}" y2="${MID}"/><text x="6" y="${MID - 7}">Entrada ${F.entry.value}</text>` + handle("target", t, "Take profit") + handle("stop", s, "Stop loss");
}
const baseCalc = calcRisk;
calcRisk = function () { baseCalc(); drawDrag(); };
$("drag").addEventListener("pointerdown", (ev) => {
  const g = ev.target.closest(".hd");
  if (!g) return;
  ev.preventDefault();
  dragging = g.dataset.k;
  const dir = Math.sign(val(dragging) - val("entry"));
  const move = (m) => {
    const r = $("drag").getBoundingClientRect();
    const y = Math.max(8, Math.min(DH - 8, ((m.clientY - r.top) / r.height) * DH));
    const dist = Math.max(8 / scale, ((MID - y) / scale) * dir);
    setPrice(dragging, val("entry") + dist * dir);
    calcRisk();
  };
  const up = () => {
    dragging = null;
    removeEventListener("pointermove", move);
    removeEventListener("pointerup", up);
    removeEventListener("pointercancel", up);
    drawDrag();
  };
  addEventListener("pointermove", move);
  addEventListener("pointerup", up);
  addEventListener("pointercancel", up);
});
// En el celular, que el dedo arrastre el nivel y no la página
$("drag").addEventListener("touchstart", (e) => { if (e.target.closest(".hd")) e.preventDefault(); }, { passive: false });
$$("[data-side]").forEach((b) => b.addEventListener("click", () => {
  const e = val("entry"), up = b.dataset.side === "buy";
  const ds = Math.abs(val("stop") - e), dt = Math.abs(val("target") - e);
  if (!(e > 0 && ds > 0 && dt > 0)) return;
  setPrice("stop", up ? e - ds : e + ds);
  setPrice("target", up ? e + dt : e - dt);
  calcRisk();
}));
$$("[data-risk]").forEach((b) => b.addEventListener("click", () => { F.risk.value = b.dataset.risk; calcRisk(); }));
calcRisk();

// ---------- Aplicaciones: lista de lo que ya instalaste ----------
const haves = $$(".have");
let owned = [];
try { owned = JSON.parse(localStorage.getItem("apps-listas")) ?? []; } catch {}
function drawApps() {
  haves.forEach((b, i) => {
    const on = owned.includes(i);
    b.setAttribute("aria-pressed", String(on));
    b.textContent = on ? "✓ Lista" : "Ya la tengo";
    b.closest("article").classList.toggle("ready", on);
  });
  $("progTxt").textContent = owned.length === haves.length ? "¡Todo listo para empezar!" : `${owned.length} de ${haves.length} listas`;
  $("progBar").style.transform = `scaleX(${owned.length / haves.length})`;
}
haves.forEach((b, i) => b.addEventListener("click", () => {
  owned = owned.includes(i) ? owned.filter((x) => x !== i) : [...owned, i];
  try { localStorage.setItem("apps-listas", JSON.stringify(owned)); } catch {}
  drawApps();
}));
drawApps();

// ---------- Precios: cambia la moneda del precio grande ----------
let coin = "USD";
function drawCoin() {
  $$(".plans article").forEach((a) => {
    const el = a.querySelector(".amount strong");
    const text = coin === "USD" ? el.dataset.usd : a.querySelectorAll(".conv dd")[coin].textContent;
    if (el.textContent === text) return;
    el.textContent = text;
    el.classList.toggle("long", text.length > 7);
    el.classList.remove("roll");
    void el.offsetWidth;
    el.classList.add("roll");
  });
}
$$("[data-coin]").forEach((b) => b.addEventListener("click", () => { coin = b.dataset.coin; press($$("[data-coin]"), b); drawCoin(); }));
const basePrices = drawPrices;
drawPrices = function (r) { basePrices(r); drawCoin(); };
