// Pega aquí el enlace de Telegram y todos los botones quedan activos.
// Ejemplo: const TELEGRAM_URL = "https://t.me/nombre_del_canal";
const TELEGRAM_URL = "";

// Colchón sobre el tipo de cambio, en porcentaje. Los bancos suelen vender el dólar
// más caro que el mercado: con 2, cada conversión sale 2% más alta.
const MARGEN_CAMBIO = 0;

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

// Calculadora de riesgo beneficio
const usd = (n) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
function calcRisk() {
  const f = $("calc").elements;
  const v = (k) => (f[k].value.trim() === "" ? NaN : Number(f[k].value));
  const [capital, risk, entry, stop, target] = ["capital", "risk", "entry", "stop", "target"].map(v);
  const show = (side, ratio, loss, gain, note) => {
    $("cSide").textContent = side;
    $("cRatio").textContent = ratio;
    $("cLoss").textContent = loss;
    $("cGain").textContent = gain;
    $("cNote").textContent = note;
  };
  const fail = (note) => { $("cBarGain").style.flexGrow = 1; show("Revisa los datos", "–", "–", "–", note); };
  if (![capital, risk, entry, stop, target].every((n) => n > 0)) return fail("Completa todos los campos con números mayores que cero.");
  if (risk > 100) return fail("El riesgo no puede pasar del 100% de la cuenta.");
  const buy = stop < entry && target > entry;
  const sell = stop > entry && target < entry;
  if (!buy && !sell) return fail("En una compra, el stop va abajo de la entrada y el take profit arriba. En una venta es al revés.");
  const r = Math.abs(target - entry) / Math.abs(entry - stop);
  const loss = (capital * risk) / 100;
  const ratio = r.toLocaleString("en-US", { maximumFractionDigits: 2 });
  $("cBarGain").style.flexGrow = Math.min(r, 20);
  show(
    `Operación de ${buy ? "compra" : "venta"}, riesgo beneficio`, `1 : ${ratio}`, usd(loss), usd(loss * r),
    `Con esta relación necesitas acertar más del ${(100 / (1 + r)).toFixed(1)}% de tus operaciones para no perder dinero.` +
      (risk > 2 ? " Ojo: arriesgar más de 2% por operación puede vaciar una cuenta en una mala racha." : "")
  );
}
$("calc").addEventListener("input", calcRisk);
$("calc").addEventListener("submit", (e) => e.preventDefault());
calcRisk();

// Precios: conversión con datos de mercado en vivo
async function getJSON(url) {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(res.status);
  return res.json();
}
// Devuelve cuánto vale 1 USD en cada moneda
async function getRates() {
  const valid = (r) => { if (![r.GTQ, r.USDT, r.BTC].every((n) => n > 0 && isFinite(n))) throw new Error("tipo de cambio inválido"); return r; };
  try {
    const { rates } = (await getJSON("https://api.coinbase.com/v2/exchange-rates?currency=USD")).data;
    return valid({ GTQ: +rates.GTQ, USDT: +rates.USDT, BTC: +rates.BTC });
  } catch {
    const [fx, crypto] = await Promise.all([
      getJSON("https://open.er-api.com/v6/latest/USD"),
      getJSON("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,tether&vs_currencies=usd"),
    ]);
    return valid({ GTQ: fx.rates.GTQ, USDT: 1 / crypto.tether.usd, BTC: 1 / crypto.bitcoin.usd });
  }
}
const COINS = { USD: ["Dólares", 2], GTQ: ["Quetzales", 2], USDT: ["USDT", 2], BTC: ["Bitcoin", 6] };
function money(n, coin) {
  const d = COINS[coin][1];
  const up = Math.ceil(n * 10 ** d - 1e-6) / 10 ** d; // redondea hacia arriba
  const t = up.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  return coin === "USD" ? `$${t}` : coin === "GTQ" ? `Q${t}` : `${t} ${coin}`;
}
function drawPrices(rates) {
  document.querySelectorAll("[data-price]").forEach((el) => {
    const base = el.dataset.base;
    const all = { USD: 1, ...rates };
    el.querySelector(".conv").innerHTML = Object.keys(COINS).filter((c) => c !== base).map((c) => {
      const n = (el.dataset.price / all[base]) * all[c] * (1 + MARGEN_CAMBIO / 100);
      return `<div><dt>${COINS[c][0]}</dt><dd>${rates ? money(n, c) : "–"}</dd></div>`;
    }).join("");
  });
}
let lastOk = 0;
async function refreshRates() {
  try {
    const r = await getRates();
    lastOk = Date.now();
    drawPrices(r);
    const time = new Date().toLocaleTimeString("es-GT", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    $("rate").textContent = `1 USD = Q${r.GTQ.toFixed(4)}. 1 BTC = ${usd(1 / r.BTC)}. Precio de mercado, actualizado a las ${time}.`;
  } catch {
    // No dejar en pantalla un precio viejo
    if (Date.now() - lastOk > 300000) {
      drawPrices(null);
      $("rate").textContent = "No pudimos consultar el tipo de cambio. Confirma el monto por Telegram.";
    }
  }
}
drawPrices(null);
refreshRates();
setInterval(() => { if (!document.hidden) refreshRates(); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshRates(); });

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
