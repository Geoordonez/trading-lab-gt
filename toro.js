// El toro de la portada, vivo: respira, rasca el suelo, baja la cabeza y embiste.
// Toma el logo como textura y mueve cada parte por separado con WebGL.
// Si el navegador no puede, o la persona pidió menos movimiento, queda la imagen normal.
(() => {
  const box = document.getElementById("bull");
  const img = box?.querySelector("img");
  if (!img || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Las medidas están en pixeles del logo (928 x 804), con margen alrededor para el movimiento
  const X0 = -120, Y0 = -110, W = 1168, H = 1004;
  const PIVOT = [430, 330]; // base del cuello
  const NOSE = [668, 545], HOOF = [120, 798];

  const glCanvas = document.createElement("canvas");
  const fxCanvas = document.createElement("canvas");
  const gl = glCanvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  const fx = fxCanvas.getContext("2d");
  if (!gl || !fx) return;

  // Malla sobre el logo: cada punto se mueve según la parte del cuerpo a la que pertenece
  const VS = `
precision highp float;
attribute vec2 a;
varying vec2 q;
uniform float head, breath, tail;
uniform vec2 body, paw;
void main() {
  vec2 s = vec2(-16.0, -16.0) + a * vec2(960.0, 836.0);
  q = s;
  vec2 p = s;
  // Pata que rasca
  p += paw * smoothstep(560.0, 770.0, s.y) * (1.0 - smoothstep(225.0, 330.0, s.x));
  // Punta del lomo
  p.y += tail * (1.0 - smoothstep(0.0, 230.0, s.x)) * (1.0 - smoothstep(150.0, 300.0, s.y));
  // Cabeza y cuernos giran desde el cuello, sin arrastrar la pata
  float band = mix(110.0, 270.0, 1.0 - smoothstep(100.0, 420.0, s.y));
  float w = smoothstep(-25.0, band - 25.0, s.x - 425.0 - max(0.0, s.y - 450.0) * 0.55) * (1.0 - smoothstep(650.0, 740.0, s.y));
  float c = cos(head * w), n = sin(head * w);
  vec2 pivot = vec2(${PIVOT[0]}.0, ${PIVOT[1]}.0), d = p - pivot;
  p = pivot + vec2(c * d.x - n * d.y, n * d.x + c * d.y);
  // Respiración en el pecho
  d = s - vec2(300.0, 380.0);
  p += d * breath * exp(-dot(d, d) / 72000.0);
  // El cuerpo se agacha y avanza, con las patas plantadas
  p += body * (1.0 - smoothstep(470.0, 801.0, s.y));
  vec2 v = (p - vec2(${X0}.0, ${Y0}.0)) / vec2(${W}.0, ${H}.0);
  gl_Position = vec4(v.x * 2.0 - 1.0, 1.0 - v.y * 2.0, 0.0, 1.0);
}`;
  const FS = `
precision highp float;
varying vec2 q;
uniform sampler2D tex;
uniform float eye, sweep, pulse;
void main() {
  vec2 uv = q / vec2(928.0, 804.0);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
  vec4 t = texture2D(tex, uv);
  float g = dot(t.rgb, vec3(0.3, 0.59, 0.11));
  t.rgb = mix(vec3(g), t.rgb, 0.8) * 0.95;
  // Luz que recorre el lomo
  float b = (q.x * 0.8 + q.y * 0.6 - sweep) / 80.0;
  t.rgb += vec3(0.16, 0.13, 0.15) * exp(-b * b) * t.a * smoothstep(0.5, 0.9, t.r + t.b);
  // Ojo del oso: brilla y parpadea
  vec2 e = abs(q - vec2(375.0, 227.0));
  if (e.x < 38.0 && e.y < 17.0) {
    t.rgb = mix(t.rgb, vec3(1.0, 0.88, 1.0) * t.a, 0.35 + 0.5 * pulse);
    t *= 1.0 - smoothstep(eye * 18.0 - 2.0, eye * 18.0, e.y);
  }
  gl_FragColor = t;
}`;

  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };

  let U, count = 0;
  function setup() {
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const NX = 72, NY = 62, pts = [];
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
      const [l, r, t, b] = [x / NX, (x + 1) / NX, y / NY, (y + 1) / NY];
      pts.push(l, t, r, t, l, b, r, t, r, b, l, b);
    }
    count = pts.length / 2;
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    U = Object.fromEntries(["head", "breath", "tail", "eye", "sweep", "pulse", "body", "paw"].map((n) => [n, gl.getUniformLocation(prog, n)]));
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(glCanvas.clientWidth * dpr), h = Math.round(glCanvas.clientHeight * dpr);
    if (!w || (glCanvas.width === w && glCanvas.height === h)) return;
    glCanvas.width = fxCanvas.width = w;
    glCanvas.height = fxCanvas.height = h;
    gl.viewport(0, 0, w, h);
  }

  // Resortes: el peso del toro sale de aquí
  const spring = (k, c) => ({ x: 0, v: 0, to(target, dt) { this.v += ((target - this.x) * k - this.v * c) * dt; this.x += this.v * dt; return this.x; } });
  const head = spring(95, 9), lean = spring(80, 10), bob = spring(110, 12), look = spring(40, 11);
  let aim = 0, charge = -9, time = 0, snorted = false, scraped = -1;
  let parts = [];

  const CYCLE = 6.5;
  function step(dt) {
    time += dt;
    const t = time % CYCLE;
    const since = time - charge; // embestida pedida con un toque
    const asked = since < 1.1;
    const scraping = !asked && t > 1.2 && t < 3;
    const tossing = asked ? since > 0.3 && since < 0.62 : t > 3.35 && t < 3.67;
    const low = asked ? since <= 0.3 : t > 0.9 && t <= 3.35;

    // Pata: dos rascadas por ciclo
    let paw = [0, 0];
    if (scraping) {
      const n = Math.floor((t - 1.2) / 0.9), k = ((t - 1.2) / 0.9) % 1;
      paw = [Math.sin(k * Math.PI * 2) * 24, -Math.sin(k * Math.PI) * 34];
      const id = Math.floor(time / CYCLE) * 2 + n;
      if (k > 0.62 && scraped !== id) { scraped = id; dust(9); }
    }
    if (tossing && !snorted) { snorted = true; snort(); dust(6); }
    if (!tossing) snorted = false;

    const sub = 3;
    for (let i = 0; i < sub; i++) {
      head.to(tossing ? -0.4 : low ? 0.1 : 0.025 * Math.sin(time * 1.7), dt / sub);
      lean.to(tossing ? 62 : low ? -14 : 4 * Math.sin(time * 0.9), dt / sub);
      bob.to(tossing ? -20 : low ? 16 : 3 * Math.sin(time * 2.1), dt / sub);
      look.to(aim, dt / sub);
    }
    const blink = time % 3.1;
    const angle = head.x + look.x;
    gl.uniform1f(U.head, angle);
    gl.uniform2f(U.body, lean.x, bob.x);
    gl.uniform2f(U.paw, paw[0], paw[1]);
    gl.uniform1f(U.breath, 0.045 * Math.sin(time * (low ? 5 : 2.6)));
    gl.uniform1f(U.tail, 13 * Math.sin(time * 2.3) + 8 * Math.sin(time * 5.1));
    gl.uniform1f(U.eye, blink < 0.16 ? Math.abs(blink - 0.08) / 0.08 : 1.15);
    gl.uniform1f(U.pulse, low || tossing ? 1 : 0.5 + 0.5 * Math.sin(time * 2));
    gl.uniform1f(U.sweep, ((time * 520) % 2300) - 300);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, count);
    drawParts(dt);
  }

  const rand = (a, b) => a + Math.random() * (b - a);
  function dust(n) {
    for (let i = 0; i < n; i++) parts.push({ x: HOOF[0] + rand(-40, 60), y: HOOF[1], vx: rand(-190, -20), vy: rand(-170, -30), g: 260, r: rand(4, 11), grow: 14, life: rand(0.5, 0.95), age: 0, c: "150,120,175", a: 0.5 });
  }
  function snort() {
    for (let i = 0; i < 16; i++) {
      const a = -0.25 + look.x, dx = NOSE[0] - PIVOT[0], dy = NOSE[1] - PIVOT[1];
      parts.push({ x: PIVOT[0] + dx * Math.cos(a) - dy * Math.sin(a) + 40, y: PIVOT[1] + dx * Math.sin(a) + dy * Math.cos(a), vx: rand(70, 260), vy: rand(-20, 120), g: -120, r: rand(8, 18), grow: 46, life: rand(0.6, 1.2), age: rand(-0.18, 0), c: "222,205,238", a: 0.26 });
    }
  }
  function drawParts(dt) {
    const k = fxCanvas.width / W;
    fx.setTransform(1, 0, 0, 1, 0, 0);
    fx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    fx.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k);
    parts = parts.filter((p) => (p.age += dt) < p.life);
    for (const p of parts) {
      if (p.age < 0) continue;
      p.vy += p.g * dt; p.vx *= 1 - 1.8 * dt;
      p.x += p.vx * dt; p.y = Math.min(p.y + p.vy * dt, 806); p.r += p.grow * dt;
      const alpha = p.a * (1 - p.age / p.life);
      const grad = fx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      grad.addColorStop(0, `rgba(${p.c},${alpha})`);
      grad.addColorStop(1, `rgba(${p.c},0)`);
      fx.fillStyle = grad;
      fx.beginPath(); fx.arc(p.x, p.y, p.r, 0, 7); fx.fill();
    }
  }

  // Solo trabaja mientras se ve en pantalla
  let visible = false, raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    step(Math.min((now - last) / 1000, 0.04));
    last = now;
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  img.decode().then(() => {
    setup();
    box.append(glCanvas, fxCanvas);
    box.classList.add("alive");
    resize();
    new ResizeObserver(resize).observe(box);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(box);
    document.addEventListener("visibilitychange", start);
    glCanvas.addEventListener("webglcontextlost", () => { visible = false; box.classList.remove("alive"); });
    // Mira hacia el mouse y embiste al tocarlo
    addEventListener("pointermove", (e) => {
      if (!visible || e.pointerType === "touch") return;
      const b = box.getBoundingClientRect();
      aim = Math.max(-0.11, Math.min(0.1, ((e.clientY - (b.top + b.height * 0.45)) / b.height) * 0.16));
    });
    box.addEventListener("click", () => { charge = time; });
  }).catch((err) => { box.classList.remove("alive"); console.warn("Toro animado no disponible:", err); });
})();
