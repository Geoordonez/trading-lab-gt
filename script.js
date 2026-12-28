// Pega aquí el enlace de Telegram y todos los botones quedan activos.
// Ejemplo: const TELEGRAM_URL = "https://t.me/nombre_del_canal";
const TELEGRAM_URL = "";

const $ = (id) => document.getElementById(id);

// Botones de Telegram
let toastTimer;
document.querySelectorAll("[data-telegram]").forEach((a) => {
  if (TELEGRAM_URL) {
    a.href = TELEGRAM_URL;
    a.target = "_blank";
    a.rel = "noopener";
    return;
  }
  a.addEventListener("click", (e) => {
    e.preventDefault();
    $("toast").textContent = "El canal de Telegram estará disponible muy pronto.";
    $("toast").classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("toast").classList.remove("on"), 3200);
  });
});

// Lección: la vela cambia según el cierre
const OPEN = 100;
const y = (price) => 190 - (price - OPEN) * 14;
function drawCandle() {
  const close = Number($("close").value);
  const diff = close - OPEN;
  const pts = Math.abs(diff) === 1 ? "1 punto" : `${Math.abs(diff)} puntos`;
  $("body").setAttribute("y", Math.min(y(close), y(OPEN)) - (diff ? 0 : 1));
  $("body").setAttribute("height", Math.max(Math.abs(diff) * 14, 2));
  $("body").setAttribute("class", diff > 0 ? "up" : "dn");
  $("closeLine").setAttribute("y1", y(close));
  $("closeLine").setAttribute("y2", y(close));
  $("closeLab").setAttribute("transform", `translate(0 ${y(close)})`);
  $("closeNum").textContent = close;
  $("closeOut").textContent = close;
  $("verdict").textContent =
    diff > 0 ? `Vela alcista: cerró ${pts} arriba de la apertura. Ganaron los compradores, el toro.`
    : diff < 0 ? `Vela bajista: cerró ${pts} abajo de la apertura. Ganaron los vendedores, el oso.`
    : "Doji: cerró donde abrió. Ninguno de los dos lados ganó.";
}
$("close").addEventListener("input", drawCandle);
drawCandle();

// Franja decorativa de velas en la portada (no son datos reales)
function drawTape() {
  const svg = $("tape");
  const w = svg.clientWidth, h = svg.clientHeight, step = 20;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = Math.ceil(w / step);
  let level = 0.25, out = "";
  for (let i = 0; i < n; i++) {
    const target = 0.25 + 0.4 * (i / n) + 0.13 * Math.sin(i / 4);
    const next = target + (rnd() - 0.5) * 0.16;
    const top = Math.max(level, next), bot = Math.min(level, next);
    const Y = (v) => (h * (1 - v)).toFixed(1);
    const x = i * step + 10;
    const c = next >= level ? "up" : "dn";
    out += `<g class="${c}"><line x1="${x}" x2="${x}" y1="${Y(top + rnd() * 0.12)}" y2="${Y(bot - rnd() * 0.12)}"/>` +
      `<rect x="${x - 5}" y="${Y(top)}" width="10" height="${Math.max((top - bot) * h, 2).toFixed(1)}" rx="1.5"/></g>`;
    level = next;
  }
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.innerHTML = out;
}
drawTape();
addEventListener("resize", drawTape);
