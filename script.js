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

// Precio en dólares de cada moneda, metal o cripto. Se llena con datos en vivo.
const usdPer = { USD: 1 };
const usd = (n) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
async function getJSON(url) {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(res.status);
  return res.json();
}

// ---------- Pares ----------
const METALS = { XAU: ["Oro", 100], XAG: ["Plata", 5000], XPT: ["Platino", 100], XPD: ["Paladio", 100] }; // onzas por lote
const MAJOR = "EUR GBP AUD NZD USD CAD CHF JPY".split(" "); // en orden de cotización
const EXOTIC = "MXN SEK NOK DKK PLN HUF CZK TRY ZAR SGD HKD CNY THB ILS RON".split(" ");
const FIAT = ("AED AFN ALL AMD ANG AOA ARS AUD AWG AZN BAM BBD BDT BGN BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CLP CNY COP CRC CVE CZK DJF DKK DOP DZD EGP ETB EUR FJD GBP GEL GHS GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS INR IQD ISK JMD JOD JPY KES KGS KHR KMF KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SEK SGD SOS SRD SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD UYU UZS VES VND VUV WST XAF XCD XOF XPF YER ZAR ZMW").split(" ");
const isFiat = new Set(FIAT);
let cryptoNames = { BTC: "Bitcoin", ETH: "Ethereum" };
const fiatNames = new Intl.DisplayNames(["es"], { type: "currency" });
const nameOf = (c) => METALS[c]?.[0] ?? (isFiat.has(c) ? fiatNames.of(c) : cryptoNames[c]) ?? c;
const makePair = (base, quote, group) => ({ base, quote, group, sym: base + quote, name: `${nameOf(base)} / ${nameOf(quote)}` });
let PAIRS = [];
function buildPairs() {
  const list = [];
  const add = (b, q, g) => list.push(makePair(b, q, g));
  for (const [b, q] of ["EUR USD", "GBP USD", "USD JPY", "USD CHF", "USD CAD", "AUD USD", "NZD USD"].map((s) => s.split(" "))) add(b, q, "Principales");
  add("XAU", "USD", "Metales"); add("XAG", "USD", "Metales"); add("XPT", "USD", "Metales"); add("XPD", "USD", "Metales"); add("XAU", "EUR", "Metales");
  MAJOR.forEach((b, i) => MAJOR.slice(i + 1).forEach((q) => { if (b !== "USD" && q !== "USD") add(b, q, "Cruces"); }));
  for (const b of ["USD", "EUR", "GBP"]) for (const q of EXOTIC) add(b, q, "Exóticos");
  for (const q of FIAT) if (!MAJOR.includes(q) && !EXOTIC.includes(q)) add("USD", q, "Otras monedas");
  for (const c of Object.keys(cryptoNames)) if (!isFiat.has(c)) add(c, "USD", "Criptomonedas");
  PAIRS = list;
}
buildPairs();

const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const known = (c) => isFiat.has(c) || c in METALS || Object.hasOwn(cryptoNames, c);
function findPairs(text) {
  const q = plain(text.trim());
  if (!q) return PAIRS.filter((p) => p.group !== "Otras monedas" && p.group !== "Criptomonedas").concat(PAIRS.filter((p) => p.group === "Criptomonedas").slice(0, 25));
  const code = q.replace(/[^a-z0-9]/g, "").toUpperCase();
  const bySym = code ? PAIRS.filter((p) => p.sym.startsWith(code)) : [];
  const rest = PAIRS.filter((p) => !bySym.includes(p) && ((code && p.sym.includes(code)) || plain(p.name).includes(q)));
  const found = [...bySym, ...rest].slice(0, 60);
  // Cualquier combinación de dos códigos conocidos también vale, por ejemplo MXNJPY
  if (!PAIRS.some((p) => p.sym === code)) {
    for (let i = 2; i <= code.length - 3; i++) {
      const [b, k] = [code.slice(0, i), code.slice(i)];
      if (b !== k && known(b) && known(k)) { found.unshift(makePair(b, k, "Otro par")); break; }
    }
  }
  if (!found.length && code) found.push({ sym: code, manual: true, group: "Sin precio en vivo", name: "Escribir los precios a mano" });
  return found;
}

let pair = PAIRS[0];
let touched = false; // el visitante ya cambió algún precio
const priceOf = (p) => (p.manual ? NaN : usdPer[p.base] / usdPer[p.quote]);
const isFx = (p) => !p.manual && isFiat.has(p.base) && isFiat.has(p.quote);
function pipOf(p, price) {
  if (p.base === "XAU" && p.quote === "USD") return 0.1;
  if (!isFx(p) || price < 0.01 || price >= 1000) return 0;
  return ["JPY", "HUF", "THB"].includes(p.quote) || price >= 80 ? 0.01 : 0.0001;
}
function digitsOf(p, price) {
  const pip = pipOf(p, price);
  if (isFx(p) && pip) return pip === 0.01 ? 3 : 5;
  return price >= 100 ? 2 : Math.min(12, Math.max(2, 4 - Math.floor(Math.log10(price))));
}
function fillPrices() {
  const price = priceOf(pair);
  if (!(price > 0)) return false;
  const d = digitsOf(pair, price), k = 10 ** d;
  const entry = Math.round(price * k);
  const dist = Math.max(1, Math.round(entry * (isFx(pair) || pair.base in METALS ? 0.0025 : 0.01)));
  const f = $("calc").elements;
  f.entry.value = (entry / k).toFixed(d);
  f.stop.value = ((entry - dist) / k).toFixed(d);
  f.target.value = ((entry + 2 * dist) / k).toFixed(d);
  touched = false;
  calcRisk();
  return true;
}
function drawLive() {
  const price = priceOf(pair);
  $("pairUse").hidden = !(price > 0);
  $("pairLive").textContent = price > 0 ? `Precio actual: ${price.toFixed(digitsOf(pair, price))}`
    : pair.manual ? "Sin precio en vivo. Escribe la entrada, el stop y el take profit."
    : "Precio en vivo no disponible. Escríbelo a mano.";
}
async function loadMetal(p) {
  await Promise.all([p.base, p.quote].filter((c) => c in METALS).map(async (c) => {
    try {
      const { price } = await getJSON(`https://api.gold-api.com/price/${c}`);
      if (price > 0) usdPer[c] = price;
    } catch { delete usdPer[c]; }
  }));
}
async function setPair(p) {
  pair = p;
  $("pair").value = p.sym;
  closeList();
  const f = $("calc").elements;
  f.entry.value = f.stop.value = f.target.value = "";
  touched = false;
  calcRisk();
  if (!(priceOf(p) > 0) && !p.manual) {
    $("pairUse").hidden = true;
    $("pairLive").textContent = "Consultando precio…";
    await loadMetal(p);
    if (pair !== p) return; // eligió otro mientras cargaba
  }
  if (!touched) fillPrices();
  drawLive();
}

// Buscador de pares
let options = [], active = -1;
function openList(text) {
  options = findPairs(text);
  active = text ? 0 : -1;
  const ul = $("pairList");
  ul.replaceChildren();
  let group = "";
  options.forEach((p, i) => {
    if (p.group !== group) {
      group = p.group;
      const g = document.createElement("li");
      g.className = "grp"; g.role = "presentation"; g.textContent = group;
      ul.append(g);
    }
    const li = document.createElement("li"), s = document.createElement("span");
    li.id = `opt${i}`; li.role = "option"; li.dataset.i = i;
    s.textContent = p.name;
    li.append(p.sym, s);
    ul.append(li);
  });
  ul.hidden = !options.length;
  ul.scrollTop = 0;
  $("pair").setAttribute("aria-expanded", String(!ul.hidden));
  mark();
}
function mark() {
  $("pairList").querySelectorAll("[role=option]").forEach((li, i) => li.setAttribute("aria-selected", String(i === active)));
  if (active >= 0 && options.length) {
    $("pair").setAttribute("aria-activedescendant", `opt${active}`);
    $(`opt${active}`).scrollIntoView({ block: "nearest" });
  } else $("pair").removeAttribute("aria-activedescendant");
}
function closeList() {
  $("pairList").hidden = true;
  $("pair").setAttribute("aria-expanded", "false");
  $("pair").removeAttribute("aria-activedescendant");
}
$("pair").addEventListener("focus", () => { $("pair").select(); openList(""); });
$("pair").addEventListener("click", () => { if ($("pairList").hidden) openList(""); });
$("pair").addEventListener("input", (e) => { e.stopPropagation(); openList($("pair").value); });
$("pair").addEventListener("blur", () => { closeList(); $("pair").value = pair.sym; });
$("pair").addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if ($("pairList").hidden) return openList("");
    active = Math.max(0, Math.min(options.length - 1, active + (e.key === "ArrowDown" ? 1 : -1)));
    mark();
  } else if (e.key === "Enter") {
    e.preventDefault();
    if (!$("pairList").hidden && options[active]) setPair(options[active]);
  } else if (e.key === "Escape") closeList();
});
$("pairList").addEventListener("mousedown", (e) => e.preventDefault()); // no perder el foco antes del clic
$("pairList").addEventListener("click", (e) => {
  const li = e.target.closest("[role=option]");
  if (li) { setPair(options[li.dataset.i]); $("pair").blur(); }
});
$("pairUse").addEventListener("click", fillPrices);

// ---------- Calculadora de riesgo beneficio ----------
function sizeText(loss, dist) {
  const quoteUsd = usdPer[pair.quote];
  if (pair.manual || !(quoteUsd > 0)) return "–";
  const units = loss / (dist * quoteUsd);
  const contract = METALS[pair.base]?.[1] ?? (isFiat.has(pair.base) ? 100000 : 0);
  if (!contract) return `${units.toLocaleString("en-US", { maximumSignificantDigits: 4 })} ${pair.base}`;
  const lots = Math.floor((units / contract) * 100 + 1e-6) / 100; // hacia abajo, para no arriesgar de más
  return lots < 0.01 ? "Menos de 0.01 lotes" : `${lots.toLocaleString("en-US", { minimumFractionDigits: 2 })} lotes`;
}
function calcRisk() {
  const f = $("calc").elements;
  const v = (k) => (f[k].value.trim() === "" ? NaN : Number(f[k].value));
  const [capital, risk, entry, stop, target] = ["capital", "risk", "entry", "stop", "target"].map(v);
  const show = (side, ratio, loss, gain, size, dist, note) => {
    $("cSide").textContent = side;
    $("cRatio").textContent = ratio;
    $("cLoss").textContent = loss;
    $("cGain").textContent = gain;
    $("cSize").textContent = size;
    $("cDist").textContent = dist;
    $("cNote").textContent = note;
  };
  const fail = (note) => { $("cBarGain").style.flexGrow = 1; show("Revisa los datos", "–", "–", "–", "–", "", note); };
  if (![capital, risk, entry, stop, target].every((n) => n > 0)) return fail("Completa todos los campos con números mayores que cero.");
  if (risk > 100) return fail("El riesgo no puede pasar del 100% de la cuenta.");
  const buy = stop < entry && target > entry;
  const sell = stop > entry && target < entry;
  if (!buy && !sell) return fail("En una compra, el stop va abajo de la entrada y el take profit arriba. En una venta es al revés.");
  const toStop = Math.abs(entry - stop), toTarget = Math.abs(target - entry);
  const r = toTarget / toStop;
  const loss = (capital * risk) / 100;
  const pip = pipOf(pair, entry);
  const pips = (n) => (n / pip).toLocaleString("en-US", { maximumFractionDigits: 1 });
  const pct = (n) => `${((n / entry) * 100).toFixed(2)}%`;
  $("cBarGain").style.flexGrow = Math.min(r, 20);
  show(
    `${buy ? "Compra" : "Venta"} de ${pair.sym}, riesgo beneficio`,
    `1 : ${r.toLocaleString("en-US", { maximumFractionDigits: 2 })}`,
    usd(loss), usd(loss * r), sizeText(loss, toStop),
    pip ? `Stop a ${pips(toStop)} pips y take profit a ${pips(toTarget)} pips.` : `Stop a ${pct(toStop)} y take profit a ${pct(toTarget)} de la entrada.`,
    `Con esta relación necesitas acertar más del ${(100 / (1 + r)).toFixed(1)}% de tus operaciones para no perder dinero.` +
      (risk > 2 ? " Ojo: arriesgar más de 2% por operación puede vaciar una cuenta en una mala racha." : "")
  );
}
$("calc").addEventListener("input", (e) => {
  if (["entry", "stop", "target"].includes(e.target.name)) touched = true;
  calcRisk();
});
$("calc").addEventListener("submit", (e) => e.preventDefault());
calcRisk();

// ---------- Precios con conversión en vivo ----------
// Devuelve cuánto vale 1 USD en cada moneda
async function getRates() {
  const valid = (r) => { if (![r.GTQ, r.USDT, r.BTC].every((n) => n > 0 && isFinite(n))) throw new Error("tipo de cambio inválido"); return r; };
  try {
    const { rates } = (await getJSON("https://api.coinbase.com/v2/exchange-rates?currency=USD")).data;
    return valid(Object.fromEntries(Object.entries(rates).map(([k, n]) => [k, +n])));
  } catch {
    const [fx, crypto] = await Promise.all([
      getJSON("https://open.er-api.com/v6/latest/USD"),
      getJSON("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,tether&vs_currencies=usd"),
    ]);
    return valid({ ...fx.rates, USDT: 1 / crypto.tether.usd, BTC: 1 / crypto.bitcoin.usd });
  }
}
const COINS = { GTQ: ["Quetzales", 2], USDT: ["USDT", 2], BTC: ["Bitcoin", 6] };
function money(n, coin) {
  const d = COINS[coin][1];
  const up = Math.ceil(n * 10 ** d - 1e-6) / 10 ** d; // redondea hacia arriba
  const t = up.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  return coin === "GTQ" ? `Q${t}` : `${t} ${coin}`;
}
// Todos los precios están fijos en dólares; las demás monedas se calculan
function drawPrices(rates) {
  document.querySelectorAll("[data-price]").forEach((el) => {
    el.querySelector(".conv").innerHTML = ["GTQ", "USDT", "BTC"].map((c) => {
      const n = el.dataset.price * (rates?.[c] ?? 0) * (1 + MARGEN_CAMBIO / 100);
      return `<div><dt>${COINS[c][0]}</dt><dd>${rates ? money(n, c) : "–"}</dd></div>`;
    }).join("");
  });
}
// Cinta de precios en vivo, arriba de todo
const TICKER = [["EUR", "USD"], ["GBP", "USD"], ["USD", "JPY"], ["XAU", "USD"], ["BTC", "USD"], ["ETH", "USD"], ["SOL", "USD"], ["USD", "GTQ"]].map(([b, q]) => ({ ...makePair(b, q, ""), last: 0 }));
function drawTicker() {
  const el = $("ticker");
  const live = TICKER.filter((p) => priceOf(p) > 0);
  const key = live.map((p) => p.sym).join();
  if (el.dataset.key !== key) { // solo se arma de nuevo si cambia la lista, para no cortar el movimiento
    el.dataset.key = key;
    const group = `<div>${live.map((p) => `<span data-s="${p.sym}"><b>${p.sym}</b> <em></em></span>`).join("")}</div>`;
    el.innerHTML = live.length ? `<div class="belt">${group}${group}</div>` : "";
  }
  for (const p of live) {
    const price = priceOf(p), text = price.toFixed(digitsOf(p, price));
    const dir = !p.last || p.last === price ? "" : price > p.last ? "up" : "down";
    p.last = price;
    el.querySelectorAll(`[data-s="${p.sym}"]`).forEach((s) => {
      s.lastElementChild.textContent = text + (dir === "up" ? " ▲" : dir === "down" ? " ▼" : "");
      s.className = "";
      void s.offsetWidth;
      s.className = dir;
    });
  }
}

// Tarjeta de precios del inicio: el mismo precio va pasando por cada moneda
let flipAt = 0;
function flipPrice() {
  const vals = [...document.querySelectorAll("#precios .conv")][0].querySelectorAll("dd");
  const el = $("flip");
  el.classList.remove("in");
  el.textContent = vals[flipAt % vals.length].textContent;
  void el.offsetWidth; // reinicia la animación
  el.classList.add("in");
}
setInterval(() => { if (!document.hidden) { flipAt++; flipPrice(); } }, 1700);

// Tarjeta de herramientas: la relación y la barra cambian solas
let ratioAt = 1;
setInterval(() => {
  if (document.hidden) return;
  const r = [1, 2, 3, 4][ratioAt++ % 4];
  const lo = 160 / (1 + r);
  $("rText").textContent = `1 : ${r}`;
  $("rLo").style.width = `${lo}px`;
  $("rGa").style.x = `${23 + lo}px`;
  $("rGa").style.width = `${160 - lo}px`;
}, 1500);

// Las tarjetas se inclinan siguiendo el mouse
if (matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
  document.querySelectorAll(".doors a").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const b = card.getBoundingClientRect();
      card.style.setProperty("--ry", `${((e.clientX - b.left) / b.width - 0.5) * 14}deg`);
      card.style.setProperty("--rx", `${(0.5 - (e.clientY - b.top) / b.height) * 12}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  });
}

let lastOk = 0;
async function refreshRates() {
  try {
    const r = await getRates();
    lastOk = Date.now();
    drawPrices(r);
    flipPrice();
    for (const [k, n] of Object.entries(r)) if (n > 0 && !(k in METALS)) usdPer[k] = 1 / n;
    const time = new Date().toLocaleTimeString("es-GT", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    $("rate").textContent = `1 USD = Q${r.GTQ.toFixed(4)}. 1 BTC = ${usd(1 / r.BTC)}. Precio de mercado, actualizado a las ${time}.`;
  } catch {
    // No dejar en pantalla un precio viejo
    if (Date.now() - lastOk > 300000) {
      drawPrices(null);
      for (const k of Object.keys(usdPer)) if (k !== "USD") delete usdPer[k];
      $("rate").textContent = "No pudimos consultar el tipo de cambio. Confirma el monto por Telegram.";
    }
  }
  await Promise.all([loadMetal(pair), pair.base === "XAU" ? null : loadMetal(TICKER[3])]);
  drawTicker();
  drawLive();
  calcRisk();
}
refreshRates().then(() => { if (!touched) fillPrices(); });
getJSON("https://api.coinbase.com/v2/currencies/crypto").then(({ data }) => {
  cryptoNames = Object.fromEntries(data.map((c) => [c.code, c.name]));
  buildPairs();
}).catch(() => {});
setInterval(() => { if (!document.hidden) refreshRates(); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshRates(); });

// Franja decorativa de velas en la portada (no son datos reales). Se repite sin cortes.
let tapeWidth = 0;
function drawTape() {
  const svg = $("tape");
  const w = svg.clientWidth, h = svg.clientHeight, step = 20;
  if (!w || w === tapeWidth) return; // oculta o sin cambios
  tapeWidth = w;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = Math.ceil(w / step) + 1;
  const wave = (i, k) => Math.sin((2 * Math.PI * k * i) / n);
  const closes = Array.from({ length: n }, (_, i) => 0.48 + 0.17 * wave(i, 1) + 0.1 * wave(i, 4) + (rnd() - 0.5) * 0.16);
  const Y = (v) => (h * (1 - v)).toFixed(1);
  const candles = closes.map((close, i) => {
    const open = closes[(i + n - 1) % n];
    const top = Math.max(open, close), bot = Math.min(open, close), x = i * step + 10;
    return `<g class="${close >= open ? "up" : "dn"}"><line x1="${x}" x2="${x}" y1="${Y(top + rnd() * 0.12)}" y2="${Y(bot - rnd() * 0.12)}"/>` +
      `<rect x="${x - 5}" y="${Y(top)}" width="10" height="${Math.max((top - bot) * h, 2).toFixed(1)}" rx="1.5"/></g>`;
  }).join("");
  const period = n * step;
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.innerHTML = `<g class="run" style="--w:${-period}px;animation-duration:${period / 32}s">${candles}<g transform="translate(${period} 0)">${candles}</g></g>`;
}
drawTape();
addEventListener("resize", drawTape);

// Pestañas: cada una tiene su enlace directo, por ejemplo #cursos o #herramientas
const views = [...document.querySelectorAll(".view")];
const baseTitle = document.title;
// Línea del menú: se desliza hasta la pestaña activa o la que señala el mouse
const navBar = document.querySelector("nav");
const ink = navBar.querySelector(".ink");
function moveInk(to = navBar.querySelector("[aria-current]")) {
  if (!to) return;
  ink.style.width = `${to.offsetWidth}px`;
  ink.style.transform = `translateX(${to.offsetLeft}px)`;
}
navBar.addEventListener("pointerover", (e) => { const a = e.target.closest("a"); if (a && e.pointerType === "mouse") moveInk(a); });
navBar.addEventListener("pointerleave", () => moveInk());
addEventListener("resize", () => moveInk());
document.fonts?.ready.then(() => moveInk());

function showView(first) {
  const id = decodeURIComponent(location.hash.slice(1)) || "inicio";
  let view = views.find((v) => v.dataset.view === id);
  const inner = view ? null : document.getElementById(id); // enlaces a una parte, como #calculadora
  view ??= inner?.closest(".view") ?? views[0];
  const name = view.dataset.view;
  views.forEach((v) => v.classList.toggle("on", v === view));
  document.querySelectorAll("nav a").forEach((a) => {
    if (a.hash === `#${name}`) {
      a.setAttribute("aria-current", "page");
      const bar = a.parentElement; // en el celular el menú se desliza: deja la pestaña activa a la vista
      bar.scrollTo({ left: a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2, behavior: first ? "auto" : "smooth" });
    }
    else a.removeAttribute("aria-current");
  });
  moveInk();
  document.title = name === "inicio" ? baseTitle : `${view.dataset.title} | Trading Lab GT`;
  if (name === "inicio") drawTape();
  if (inner && view.contains(inner)) inner.scrollIntoView();
  else scrollTo(0, 0);
  if (!first) view.querySelector("h1[tabindex]")?.focus({ preventScroll: true });
}
addEventListener("hashchange", () => showView(false));
showView(true);
