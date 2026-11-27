
// Sistem: m1 = m2 = 1
//   u1'' + (k1+k2) u1 = k2 u2
//   u2'' + k2 u2      = k2 u1
// Mengikuti langkah soal 39 (Boyce & DiPrima, Bagian 4.2).

const $ = (id) => document.getElementById(id);
const T = String.raw;                       // untuk menulis LaTeX tanpa menggandakan garis miring

// ---------- Format angka dan persamaan ----------
function f(x) {
  if (Math.abs(x) < 1e-9) return "0";
  return String(parseFloat(x.toPrecision(4)));
}
const co = (x) => (Math.abs(x - 1) < 1e-9 ? "" : f(x) + T`\,`);   // koefisien, sembunyikan angka 1
const arg = (w) => (Math.abs(w - 1) < 1e-9 ? "t" : f(w) + "t");

function suku(daftar) {                      // [[koefisien, fungsi], ...] -> LaTeX
  let s = "";
  daftar.forEach(([c, fn]) => {
    if (Math.abs(c) < 1e-9) return;
    const neg = c < 0, mag = Math.abs(c);
    s += (s ? (neg ? " - " : " + ") : (neg ? "-" : "")) + co(mag) + fn;
  });
  return s || "0";
}

function ltx(s) {
  if (window.katex) {
    try { return katex.renderToString(s, { displayMode: true, throwOnError: false }); } catch (e) { /* jatuh ke teks */ }
  }
  return `<code>${s}</code>`;
}
const eq = (s) => `<div class="eq">${ltx(s)}</div>`;

// ---------- Perhitungan ----------
function selesaikan(k1, k2, u10, v10, u20, v20) {
  const p = k1 + k2;                         // koefisien u1 pada persamaan (i)
  const a = k1 + 2 * k2;                     // koefisien u1'' pada persamaan (ii)
  const b = k1 * k2;                         // koefisien u1  pada persamaan (ii)
  const D = Math.sqrt(k1 * k1 + 4 * k2 * k2);
  const l1 = (a - D) / 2, l2 = (a + D) / 2;  // λ = ω²
  const w1 = Math.sqrt(l1), w2 = Math.sqrt(l2);

  const u1_2 = -p * u10 + k2 * u20;          // u1''(0)
  const u1_3 = -p * v10 + k2 * v20;          // u1'''(0)

  // u1 = A cos w1 t + B sin w1 t + C cos w2 t + E sin w2 t
  const sel = l1 - l2;
  const A = (-u1_2 - l2 * u10) / sel;
  const C = u10 - A;
  const bb = (-u1_3 - l2 * v10) / sel;       // = w1·B
  const dd = v10 - bb;                       // = w2·E
  const B = bb / w1, E = dd / w2;

  const r1 = (p - l1) / k2, r2 = (p - l2) / k2;   // u2 = r · u1 pada tiap mode

  const u1 = (t) => A * Math.cos(w1 * t) + B * Math.sin(w1 * t) + C * Math.cos(w2 * t) + E * Math.sin(w2 * t);
  const u2 = (t) => r1 * (A * Math.cos(w1 * t) + B * Math.sin(w1 * t)) + r2 * (C * Math.cos(w2 * t) + E * Math.sin(w2 * t));

  // Laju animasi: mode 1 berperiode sekitar 4 detik, mode 2 tidak lebih cepat dari ~0,6 detik per putaran
  const rate = Math.min(Math.PI / (2 * w1), 10 / w2);

  return { p, a, b, l1, l2, w1, w2, u1_2, u1_3, A, B, C, E, r1, r2, u1, u2, rate, amp: 1 };
}

// ---------- Langkah penyelesaian ----------
const step = (n, judul, isi, kelas) =>
  `<div class="step ${kelas || ""}"><div class="no">${n}</div><div class="isi"><h3>${judul}</h3>${isi}</div></div>`;

// Susun jumlah suku; setiap baris maksimal `per` suku agar tidak melebar di layar kecil
function sukuBaris(list, per) {
  const t = [];
  list.forEach(([c, fn]) => {
    if (Math.abs(c) < 1e-9) return;
    t.push({ neg: c < 0, s: co(Math.abs(c)) + fn });
  });
  if (!t.length) return "0";
  let out = "";
  t.forEach((x, i) => {
    if (i > 0 && i % per === 0) out += T` \\ &\quad ` + (x.neg ? "- " : "+ ") + x.s;
    else out += (i === 0 ? (x.neg ? "-" : "") : (x.neg ? " - " : " + ")) + x.s;
  });
  return out;
}

function tampilkan(k1, k2, u10, v10, u20, v20, R) {
  const { p, a, b, l1, l2, w1, w2 } = R;
  let h = "";

  h += step(1, "Persamaan gerak",
    eq(T`\begin{aligned} u_1'' + ${co(p)}u_1 &= ${co(k2)}u_2 \\ u_2'' + ${co(k2)}u_2 &= ${co(k2)}u_1 \end{aligned}`) +
    `<p>Dari hukum Newton: gaya pada m₁ adalah −k₁u₁ + k₂(u₂ − u₁), dan pada m₂ adalah −k₂(u₂ − u₁).</p>`);

  h += step(2, "Persamaan orde empat untuk u₁",
    `<p>Persamaan pertama diselesaikan untuk u₂, lalu disubstitusikan ke persamaan kedua.</p>` +
    eq(T`u_2 = \dfrac{u_1'' + ${co(p)}u_1}{${f(k2)}}`) +
    eq(T`u_1^{(4)} + ${co(a)}u_1'' + ${co(b)}u_1 = 0`));

  h += step(3, "Solusi umum",
    `<p>Misalkan r² = −λ. Persamaan karakteristiknya menjadi persamaan kuadrat dalam λ.</p>` +
    eq(T`\begin{aligned} \lambda^2 - ${co(a)}\lambda + ${f(b)} &= 0 \\ \lambda_{1,2} &= \dfrac{(k_1+2k_2) \mp \sqrt{k_1^2+4k_2^2}}{2} \end{aligned}`) +
    eq(T`\begin{aligned} \lambda_1 &= ${f(l1)}, & \lambda_2 &= ${f(l2)} \\ \omega_1 &= ${f(w1)}, & \omega_2 &= ${f(w2)} \end{aligned}`) +
    eq(T`\begin{aligned} u_1(t) &= A\cos ${arg(w1)} + B\sin ${arg(w1)} \\ &\quad + C\cos ${arg(w2)} + E\sin ${arg(w2)} \end{aligned}`));

  h += step(4, "Kondisi awal",
    eq(T`\begin{aligned} u_1(0) &= ${f(u10)}, & u_1'(0) &= ${f(v10)} \\ u_2(0) &= ${f(u20)}, & u_2'(0) &= ${f(v20)} \end{aligned}`) +
    `<p>Persamaan pertama memberi turunan tinggi di t = 0:</p>` +
    eq(T`\begin{aligned} u_1''(0) &= -${f(p)}(${f(u10)}) + ${f(k2)}(${f(u20)}) \\ &= ${f(R.u1_2)} \\[6pt] u_1^{(3)}(0) &= -${f(p)}(${f(v10)}) + ${f(k2)}(${f(v20)}) \\ &= ${f(R.u1_3)} \end{aligned}`) +
    `<p>Empat syarat untuk u₁:</p>` +
    eq(T`\begin{aligned} A + C &= ${f(u10)} \\ -${co(l1)}A - ${co(l2)}C &= ${f(R.u1_2)} \\ ${co(w1)}B + ${co(w2)}E &= ${f(v10)} \\ -${co(w1 ** 3)}B - ${co(w2 ** 3)}E &= ${f(R.u1_3)} \end{aligned}`) +
    eq(T`\begin{aligned} A &= ${f(R.A)}, & B &= ${f(R.B)} \\ C &= ${f(R.C)}, & E &= ${f(R.E)} \end{aligned}`));

  const C1 = T`\cos ` + arg(w1), S1 = T`\sin ` + arg(w1), C2 = T`\cos ` + arg(w2), S2 = T`\sin ` + arg(w2);
  const u1s = sukuBaris([[R.A, C1], [R.B, S1], [R.C, C2], [R.E, S2]], 2);
  const u2s = sukuBaris([[R.r1 * R.A, C1], [R.r1 * R.B, S1], [R.r2 * R.C, C2], [R.r2 * R.E, S2]], 2);
  h += step(5, "Solusi akhir",
    eq(T`\begin{aligned} u_1(t) &= ${u1s} \end{aligned}`) +
    eq(T`\begin{aligned} u_2(t) &= ${u2s} \end{aligned}`), "hasil");

  const arah = (r) => (r > 0 ? "sefase, kedua massa bergerak searah" : "berlawanan fase, kedua massa bergerak berlawanan arah");
  h += step(6, "Ragam getaran",
    `<p>Pada tiap mode, u₂ = u₁ · (k₁ + k₂ − ω²) / k₂.</p>` +
    eq(T`\begin{aligned} \omega_1 = ${f(w1)}&:\quad u_2 = ${f(R.r1)}\,u_1 \\ \omega_2 = ${f(w2)}&:\quad u_2 = ${f(R.r2)}\,u_1 \end{aligned}`) +
    `<p>Mode 1 ${arah(R.r1)}. Mode 2 ${arah(R.r2)}. Gerakan umum adalah gabungan keduanya.</p>`);

  $("steps").innerHTML = h;
}

// ---------- Utilitas kanvas ----------
// Warna dibaca sekali lalu disimpan (getComputedStyle di setiap frame sangat memberatkan HP)
const cacheWarna = {};
const css = (n) => cacheWarna[n] || (cacheWarna[n] = getComputedStyle(document.documentElement).getPropertyValue(n).trim());
let lebarTerakhir = 0;
if (window.matchMedia) {
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    Object.keys(cacheWarna).forEach((k) => delete cacheWarna[k]);
    if (cur) { gambar(cur); kotor = true; }
  });
}
function siapkan(cv, H) {                    // ukuran kanvas mengikuti lebar tampilan, tajam di layar retina
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = cv.clientWidth || 600;
  const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  cv.style.height = H + "px";
  const ctx = cv.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  return { ctx, W, H };
}

// ---------- Grafik ----------
function gambar(R) {
  const Hg = Math.round(Math.max(220, Math.min(320, ($("grafik").clientWidth || 600) * 0.5)));
  const { ctx, W, H } = siapkan($("grafik"), Hg);
  const pad = W < 480 ? 34 : 44;
  lebarTerakhir = W;

  const Tmax = 3 * 2 * Math.PI / R.w1;       // tiga periode mode paling lambat
  const N = Math.min(2500, Math.max(400, Math.ceil(2 * Tmax * R.w2)));
  const d1 = new Array(N + 1), d2 = new Array(N + 1);
  let m = 1e-6;
  for (let i = 0; i <= N; i++) {
    const t = Tmax * i / N;
    d1[i] = R.u1(t); d2[i] = R.u2(t);
    m = Math.max(m, Math.abs(d1[i]), Math.abs(d2[i]));
  }
  R.amp = m;
  m *= 1.1;
  const X = (i) => pad + (W - 2 * pad) * i / N;
  const Y = (v) => H / 2 - (v / m) * (H / 2 - pad / 2);

  ctx.strokeStyle = css("--rule"); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(pad, H / 2); ctx.lineTo(W - pad, H / 2); ctx.stroke();
  ctx.strokeStyle = css("--muted");
  ctx.beginPath(); ctx.moveTo(pad, 10); ctx.lineTo(pad, H - 10); ctx.stroke();

  ctx.fillStyle = css("--muted"); ctx.font = "13px Helvetica, Arial, sans-serif";
  ctx.textAlign = "right"; ctx.textBaseline = "middle";
  ctx.fillText(f(m), pad - 8, Y(m) + 6); ctx.fillText(f(-m), pad - 8, Y(-m) - 6);
  ctx.textAlign = "right"; ctx.textBaseline = "top";
  ctx.fillText("t = " + f(Tmax), W - pad, H / 2 + 8);

  [[d1, "--accent"], [d2, "--accent2"]].forEach(([d, c]) => {
    ctx.beginPath();
    for (let i = 0; i <= N; i++) i ? ctx.lineTo(X(i), Y(d[i])) : ctx.moveTo(X(i), Y(d[i]));
    ctx.strokeStyle = css(c); ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.stroke();
  });
}

// ---------- Animasi model ----------
let cur = null, t0 = performance.now(), tOff = 0, jalan = true;
let kotor = true, animTampak = true, lastDraw = 0;
function ulangi() { tOff = 0; t0 = performance.now(); kotor = true; }

function pegasGambar(ctx, x, y1, y2, k) {
  const n = 12, w = 16, len = y2 - y1;
  ctx.beginPath();
  ctx.moveTo(x, y1);
  ctx.lineTo(x, y1 + len * 0.1);
  for (let i = 0; i < n; i++) ctx.lineTo(x + (i % 2 ? w : -w), y1 + len * (0.1 + 0.8 * (i + 0.5) / n));
  ctx.lineTo(x, y1 + len * 0.9);
  ctx.lineTo(x, y2);
  ctx.strokeStyle = css("--ink");
  ctx.lineWidth = Math.min(1.2 + Math.log10(1 + k) * 1.5, 6);    // makin kaku, makin tebal
  ctx.lineJoin = "round";
  ctx.stroke();
}

function rr(ctx, x, y, w, h, r) {            // jalur persegi membulat
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
}

function kotak(ctx, x, cy, label, warna) {
  const w = 70, h = 44, r = 14;
  ctx.fillStyle = "rgba(20,30,70,.2)";       // bayangan murah (tanpa shadowBlur yang berat di HP)
  rr(ctx, x - w, cy - h / 2 + 5, w * 2, h, r); ctx.fill();
  ctx.fillStyle = warna;
  rr(ctx, x - w, cy - h / 2, w * 2, h, r); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.font = "600 17px -apple-system, Helvetica, Arial, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, x, cy);
}

function animasi(now) {
  requestAnimationFrame(animasi);
  if (!cur || !animTampak) return;           // belum siap, atau kanvas di luar layar
  if (!jalan && !kotor) return;              // dijeda dan tidak ada perubahan: tidak perlu menggambar
  if (now - lastDraw < 15) return;           // batasi sekitar 60 fps (layar 90 atau 120 Hz tidak perlu lebih)
  lastDraw = now; kotor = false;

  const { ctx, W, H } = siapkan($("anim"), 400);
  const sempit = W < 560;                    // layar kecil: model di kanan, angka di kiri atas
  const real = jalan ? tOff + (now - t0) / 1000 : tOff;
  const t = real * cur.rate;
  const sc = 40 / Math.max(cur.amp, 1e-6);   // simpangan terbesar = 40 px
  const u1 = cur.u1(t), u2 = cur.u2(t);
  const x = W * (sempit ? 0.62 : 0.38), top = 24, b1 = 130, b2 = 280;
  const y1 = b1 + u1 * sc, y2 = b2 + u2 * sc;
  const ink = css("--ink");

  ctx.fillStyle = ink;
  ctx.fillRect(x - 80, top - 4, 160, 3);

  ctx.setLineDash([4, 5]); ctx.strokeStyle = css("--rule"); ctx.lineWidth = 1;
  [b1, b2].forEach((b) => { ctx.beginPath(); ctx.moveTo(x - 170, b); ctx.lineTo(x + 170, b); ctx.stroke(); });
  ctx.setLineDash([]);

  ctx.strokeStyle = ink; ctx.lineJoin = "round";
  pegasGambar(ctx, x, top, y1 - 22, cur.k1);
  pegasGambar(ctx, x, y1 + 22, y2 - 22, cur.k2);
  kotak(ctx, x, y1, "m₁ = 1", css("--accent"));
  kotak(ctx, x, y2, "m₂ = 1", css("--accent2"));

  ctx.fillStyle = css("--muted"); ctx.font = "500 16px -apple-system, Helvetica, Arial, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText("k₁ = " + f(cur.k1), x + 34, (top + y1) / 2);
  ctx.fillText("k₂ = " + f(cur.k2), x + 34, (y1 + y2) / 2);

  ctx.fillStyle = ink; ctx.font = "500 15px -apple-system, Helvetica, Arial, sans-serif";
  ctx.textAlign = sempit ? "left" : "right";
  const ax = sempit ? 14 : W - 12;
  ctx.fillText("u₁ = " + f(u1), ax, 34);
  ctx.fillText("u₂ = " + f(u2), ax, 60);
  ctx.fillText("t = " + f(t), ax, 86);
}

// ---------- Slider logaritmik (0,01 sampai 1000) ----------
const LO = -2, HI = 3;
const keSlider = (k) => Math.min(100, Math.max(0, (Math.log10(k) - LO) / (HI - LO) * 100));
const dariSlider = (s) => Number((10 ** (LO + s / 100 * (HI - LO))).toPrecision(3));

// ---------- Kontrol ----------
// hitung() hanya menjadwalkan pekerjaan: banyak input beruntun (menggeser slider) digabung jadi satu per frame
let jadwal = 0, tTunda = 0;
function hitung() {
  ["k1r", "k2r"].forEach((id) => $(id).style.setProperty("--p", $(id).value + "%"));   // isi track slider
  if (!jadwal) jadwal = requestAnimationFrame(proses);
}

function proses() {
  jadwal = 0;
  const v = (id) => parseFloat($(id).value);
  const [k1, k2, u10, v10, u20, v20] = ["k1", "k2", "u10", "v10", "u20", "v20"].map(v);
  if ([k1, k2, u10, v10, u20, v20].some(Number.isNaN)) { $("err").textContent = "Semua kolom harus berisi angka."; return; }
  if (k1 <= 0 || k2 <= 0) { $("err").textContent = "k₁ dan k₂ harus lebih besar dari 0."; return; }
  $("err").textContent = "";
  const R = selesaikan(k1, k2, u10, v10, u20, v20);
  R.k1 = k1; R.k2 = k2;
  gambar(R);                                 // juga mengisi R.amp
  cur = R;
  ulangi();
  // Persamaan (KaTeX) paling berat: ditunda sampai input berhenti berubah
  clearTimeout(tTunda);
  tTunda = setTimeout(() => tampilkan(k1, k2, u10, v10, u20, v20, R), $("steps").firstChild ? 220 : 0);
}

["k1", "k2"].forEach((n) => {
  const r = $(n + "r"), i = $(n);
  r.value = keSlider(parseFloat(i.value));
  r.addEventListener("input", () => { i.value = dariSlider(parseFloat(r.value)); hitung(); });
  i.addEventListener("input", () => { const k = parseFloat(i.value); if (k > 0) r.value = keSlider(k); });
});
document.querySelectorAll("input[type=number]").forEach((i) => i.addEventListener("input", hitung));

document.querySelectorAll("[data-k]").forEach((b) =>
  b.addEventListener("click", () => {
    const [a, c] = b.dataset.k.split(",");
    $("k1").value = a; $("k1r").value = keSlider(+a);
    $("k2").value = c; $("k2r").value = keSlider(+c);
    hitung();
  })
);
document.querySelectorAll("[data-ic]").forEach((b) =>
  b.addEventListener("click", () => {
    const j = b.dataset.ic;
    let v;
    if (j === "m1") v = [1, 0, 0, 0];
    else if (j === "mode1") v = [1, 0, cur.r1, 0];        // u2 = r·u1 → hanya mode 1 yang muncul
    else if (j === "mode2") v = [1, 0, cur.r2, 0];
    else { const r = () => Number((Math.random() * 2 - 1).toFixed(2)); v = [r(), r(), r(), r()]; }
    ["u10", "v10", "u20", "v20"].forEach((id, i) => { $(id).value = f(v[i]); });
    hitung();
  })
);

$("pp").addEventListener("click", function () {
  if (jalan) tOff += (performance.now() - t0) / 1000; else t0 = performance.now();
  jalan = !jalan; kotor = true;
  this.textContent = jalan ? "Jeda" : "Lanjut";
});
$("ulang").addEventListener("click", ulangi);

hitung();
requestAnimationFrame(animasi);

// ---------- Efek muncul berulang saat di-scroll ----------
(function () {
  const bagian = document.querySelectorAll("main > header, main > section");
  bagian.forEach((s) => s.classList.add("reveal"));
  if (!("IntersectionObserver" in window)) { bagian.forEach((s) => s.classList.add("in")); return; }
  const io = new IntersectionObserver((daftar) => {
    daftar.forEach((e) => e.target.classList.toggle("in", e.isIntersecting));   // masuk: tampil, keluar: reset
  }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });
  bagian.forEach((s) => io.observe(s));
})();

// ---------- Kilau kaca mengikuti pointer ----------
document.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || !e.target.closest) return;
  ["button", "main > section, header"].forEach((sel) => {
    const el = e.target.closest(sel);
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", (e.clientX - r.left) + "px");
    el.style.setProperty("--my", (e.clientY - r.top) + "px");
  });
}, { passive: true });


// ---------- Tautan navigasi aktif ----------
(function () {
  const tautan = [...document.querySelectorAll(".nav .links a")];
  if (!tautan.length || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((daftar) => {
    daftar.forEach((e) => {
      if (!e.isIntersecting) return;
      const id = e.target.getAttribute("aria-labelledby");
      tautan.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("main > section").forEach((sec) => io.observe(sec));
})();


// ---------- Gambar ulang saat lebar layar berubah ----------
let rz = 0;
window.addEventListener("resize", () => {
  cancelAnimationFrame(rz);
  rz = requestAnimationFrame(() => {
    const w = $("grafik").clientWidth;
    if (w === lebarTerakhir) return;         // bilah alamat HP naik-turun saat scroll hanya mengubah tinggi
    if (cur) { gambar(cur); kotor = true; }
  });
});

// ---------- Hentikan gambar animasi saat kanvasnya tidak terlihat ----------
if ("IntersectionObserver" in window) {
  new IntersectionObserver((d) => {
    animTampak = d[d.length - 1].isIntersecting;
    if (animTampak) kotor = true;
  }).observe($("anim"));
}
