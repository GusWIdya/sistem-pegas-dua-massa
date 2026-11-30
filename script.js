// Sistem dua massa dan dua pegas (tanpa redaman)
//   m1 u1'' + (k1 + k2) u1 - k2 u2 = 0
//   m2 u2'' - k2 u1 + k2 u2 = 0

const ambil = (id) => document.getElementById(id);

// Urutan: m1, m2, k1, k2, u10, u20, v10, v20, tAkhir, dt
const NAMA = ["m1", "m2", "k1", "k2", "u10", "u20", "v10", "v20", "tAkhir", "dt"];
const KASUS = [
 [1, 1, 3, 2, 1, 0, 0, 0, 5, 0.5],
 [1, 1, 3, 2, 1, 2, 0, 0, 5, 0.5],
 [1, 1, 6, 4, 1, 0, 0, 0, 5, 0.5],
 [1, 1, 3, 2, 0, 0, 1, 0, 5, 0.5],
];

let solusi = null;     // hasil perhitungan terakhir
let waktu = 0;         // waktu animasi
let berjalan = false;
let sebelumnya = null;

// 1. Membaca dan memeriksa input
function bacaInput() {
 const p = {};
 for (const nama of NAMA) {
   const teks = ambil(nama).value.trim().replace(",", ".");
   const x = Number(teks);
   let bawah = 0.001, atas = 10000;
   if (["u10", "u20", "v10", "v20"].includes(nama)) { bawah = -1000; atas = 1000; }
   if (nama === "tAkhir" || nama === "dt") atas = 1000;
   if (teks === "" || !Number.isFinite(x) || x < bawah || x > atas) {
     throw new Error(`Input ${nama} salah. Isi angka dari ${bawah} sampai ${atas}.`);
   }
   p[nama] = x;
 }
 if (p.tAkhir / p.dt > 1000) throw new Error("Tabel terlalu panjang, perbesar Î”t.");
 return p;
}

// 2. Menyelesaikan persamaan diferensial secara analitik
function selesaikan(p) {
 const { m1, m2, k1, k2, u10, u20, v10, v20 } = p;
 const B = m2 * (k1 + k2) + m1 * k2;
 const D = (m2 * (k1 + k2) - m1 * k2) ** 2 + 4 * m1 * m2 * k2 ** 2;
 const lam2 = (B + Math.sqrt(D)) / (2 * m1 * m2);   // lambda = omega kuadrat
 const lam1 = (k1 * k2) / (m1 * m2 * lam2);
 const w1 = Math.sqrt(lam1), w2 = Math.sqrt(lam2);   // frekuensi alami
 const r1 = (k1 + k2 - m1 * lam1) / k2;              // rasio amplitudo u2/u1
 const r2 = (k1 + k2 - m1 * lam2) / k2;
 const A1 = (u20 - r2 * u10) / (r1 - r2);            // konstanta dari kondisi awal
 const A2 = (r1 * u10 - u20) / (r1 - r2);
 const B1 = (v20 - r2 * v10) / (w1 * (r1 - r2));
 const B2 = (r1 * v10 - v20) / (w2 * (r1 - r2));
 return { ...p, B, w1, w2, r1, r2, A1, A2, B1, B2 };
}

// 3. Menghitung u1(t) dan u2(t)
function posisi(s, t) {
 const a = s.A1 * Math.cos(s.w1 * t) + s.B1 * Math.sin(s.w1 * t);
 const b = s.A2 * Math.cos(s.w2 * t) + s.B2 * Math.sin(s.w2 * t);
 return [a + b, s.r1 * a + s.r2 * b];
}

// Format angka (menghindari tulisan -0.0000)
function angka(x, d = 4) {
 const teks = x.toFixed(d);
 return Number(teks) === 0 ? (0).toFixed(d) : teks;
}

// Penulisan rumus memakai MathML (tampil seperti Equation)
const mn = (x) => `<mn>${x}</mn>`;
const mo = (x) => `<mo>${x}</mo>`;
const mi = (x) => `<mi>${x}</mi>`;
const sub = (a, i) => `<msub><mi>${a}</mi><mn>${i}</mn></msub>`;
const turunan = (i) => `<mrow>${sub("u", i)}<mo>â€³</mo></mrow>`;
const pangkat = (a, n) => `<msup><mi>${a}</mi><mn>${n}</mn></msup>`;
const uT = (i) => sub("u", i) + `<mrow><mo>(</mo><mi>t</mi><mo>)</mo></mrow>`;
const minus = '<mo form="prefix">âˆ’</mo>';
const nilai = (x) => (Number(angka(x)) < 0 ? minus : "") + mn(angka(Math.abs(x)));
const kurung = (isi) => `<mrow>${mo("(")}${isi}${mo(")")}</mrow>`;
const ringkas = (x) => String(Number(angka(x)));            // 5.0000 ditulis 5
const koefisien = (x) => (ringkas(x) === "1" ? "" : mn(ringkas(x)));
const rumus = (isi) => `<div class="rumus"><math display="block"><mrow>${isi}</mrow></math></div>`;
const judul = (teks) => `<h3>${teks}</h3>`;

// Rumus solusi u1(t) atau u2(t); suku yang koefisiennya nol tidak ditulis
function rumusSolusi(i, c1, s1, c2, s2, s) {
 const daftar = [[c1, "cos", s.w1], [s1, "sin", s.w1], [c2, "cos", s.w2], [s2, "sin", s.w2]]
   .filter(([koef]) => Number(angka(koef)) !== 0);
 if (daftar.length === 0) return rumus(uT(i) + mo("=") + mn(0));
 const suku = daftar.map(([koef, fungsi, w], n) => {
   const tanda = n > 0 ? mo(koef < 0 ? "âˆ’" : "+") : koef < 0 ? minus : "";
   return tanda + mn(angka(Math.abs(koef))) + '<mspace width="0.15em"/>' + mi(fungsi) + kurung(mn(angka(w)) + mi("t"));
 });
 // dua suku per baris
 let hasil = rumus(uT(i) + mo("=") + suku.slice(0, 2).join(""));
 if (suku.length > 2) hasil += rumus('<mspace width="3em"/>' + suku.slice(2).join(""));
 return hasil;
}

function tampilkanHasil(s) {
 const gerak1 = koefisien(s.m1) + turunan(1) + mo("+") + koefisien(s.k1 + s.k2) + sub("u", 1) +
                mo("âˆ’") + koefisien(s.k2) + sub("u", 2) + mo("=") + mn(0);
 const gerak2 = koefisien(s.m2) + turunan(2) + mo("âˆ’") + koefisien(s.k2) + sub("u", 1) +
                mo("+") + koefisien(s.k2) + sub("u", 2) + mo("=") + mn(0);
 const karakteristik = koefisien(s.m1 * s.m2) + pangkat("r", 4) + mo("+") + koefisien(s.B) +
                       pangkat("r", 2) + mo("+") + mn(ringkas(s.k1 * s.k2)) + mo("=") + mn(0);
 const pasangan = (a, b) => rumus(a + '<mspace width="1.5em"/>' + b);
 const sama = (kiri, x) => kiri + mo("=") + nilai(x);
 const periode = (i, w) => sub("T", i) + mo("=") +
   `<mfrac><mrow><mn>2</mn><mi>Ï€</mi></mrow>${sub("Ï‰", i)}</mfrac>` + mo("=") + mn(angka(2 * Math.PI / w));
 const rasio = (i, r) => sub("r", i) + mo("=") +
   `<mfrac><mrow>${sub("k", 1)}${mo("+")}${sub("k", 2)}${mo("âˆ’")}${sub("m", 1)}` +
   `<msubsup><mi>Ï‰</mi><mn>${i}</mn><mn>2</mn></msubsup></mrow>${sub("k", 2)}</mfrac>` + mo("=") + nilai(r);

 ambil("hasil").innerHTML = [
   judul("Persamaan gerak"),
   rumus(gerak1),
   rumus(gerak2),
   judul("Persamaan karakteristik"),
   rumus(karakteristik),
   rumus(mi("r") + mo("=") + '<mo form="prefix">Â±</mo>' + mn(angka(s.w1)) + mi("i") + mo(",") +
         '<mspace width="1em"/>' + mi("r") + mo("=") + '<mo form="prefix">Â±</mo>' + mn(angka(s.w2)) + mi("i")),
   judul("Frekuensi dan periode"),
   pasangan(sama(sub("Ï‰", 1), s.w1), sama(sub("Ï‰", 2), s.w2)),
   pasangan(periode(1, s.w1), periode(2, s.w2)),
   judul("Rasio amplitudo"),
   rumus(rasio(1, s.r1)),
   rumus(rasio(2, s.r2)),
   judul("Konstanta dari kondisi awal"),
   pasangan(sama(sub("A", 1), s.A1), sama(sub("B", 1), s.B1)),
   pasangan(sama(sub("A", 2), s.A2), sama(sub("B", 2), s.B2)),
   judul("Solusi khusus"),
   rumusSolusi(1, s.A1, s.B1, s.A2, s.B2, s),
   rumusSolusi(2, s.r1 * s.A1, s.r1 * s.B1, s.r2 * s.A2, s.r2 * s.B2, s),
 ].join("");
}

function tampilkanTabel(s) {
 const n = Math.floor(s.tAkhir / s.dt + 1e-9);
 let baris = "";
 for (let i = 0; i <= n; i++) {
   const t = i * s.dt;
   const [u1, u2] = posisi(s, t);
   baris += `<tr><td>${angka(t, 3)}</td><td>${angka(u1)}</td><td>${angka(u2)}</td></tr>`;
 }
 ambil("isi").innerHTML = baris;
}

// 4. Ilustrasi pegas
function bentukPegas(atas, bawah) {
 const titik = [`150,${atas}`, `150,${atas + 8}`];
 const lilitan = 12;
 const langkah = (bawah - atas - 16) / lilitan;
 for (let i = 0; i < lilitan; i++) {
   const x = i % 2 === 0 ? 172 : 128;
   titik.push(`${x},${atas + 8 + langkah * (i + 0.5)}`);
 }
 titik.push(`150,${bawah - 8}`, `150,${bawah}`);
 return titik.join(" ");
}

function gambarPegas() {
 const [u1, u2] = posisi(solusi, waktu);
 // simpangan terbesar yang mungkin, untuk mengatur skala gambar
 const a = Math.hypot(solusi.A1, solusi.B1), b = Math.hypot(solusi.A2, solusi.B2);
 const maks = Math.max(a + b, Math.abs(solusi.r1) * a + Math.abs(solusi.r2) * b, 1);
 const skala = 60 / maks;
 const y1 = 180 + skala * u1;
 const y2 = 370 + skala * u2;
 ambil("massa1").setAttribute("transform", `translate(0 ${y1})`);
 ambil("massa2").setAttribute("transform", `translate(0 ${y2})`);
 ambil("pegas1").setAttribute("points", bentukPegas(20, y1 - 25));
 ambil("pegas2").setAttribute("points", bentukPegas(y1 + 25, y2 - 25));
 ambil("status").textContent = `t = ${waktu.toFixed(2)} | u1 = ${angka(u1)} | u2 = ${angka(u2)}`;
}

// 5. Grafik simpangan
function gambarGrafik() {
 const c = ambil("grafik"), g = c.getContext("2d");
 const kiri = 60, kanan = 980, atas = 15, bawah = 285;
 const awal = Math.max(0, waktu - solusi.tAkhir);   // grafik bergeser mengikuti waktu
 const N = 900;
 const data = [];
 let maks = 0.1;
 for (let i = 0; i <= N; i++) {
   const t = awal + (solusi.tAkhir * i) / N;
   const u = posisi(solusi, t);
   data.push(u);
   maks = Math.max(maks, Math.abs(u[0]), Math.abs(u[1]));
 }
 maks *= 1.1;
 const X = (i) => kiri + ((kanan - kiri) * i) / N;
 const Y = (u) => (atas + bawah) / 2 - (u / maks) * ((bawah - atas) / 2);

 g.clearRect(0, 0, c.width, c.height);
 g.font = "14px Arial";
 g.fillStyle = "#444";
 g.strokeStyle = "#d3dbe4";
 g.lineWidth = 1;
 for (let j = -2; j <= 2; j++) {
   const nilai = (maks * j) / 2;
   g.beginPath(); g.moveTo(kiri, Y(nilai)); g.lineTo(kanan, Y(nilai)); g.stroke();
   g.textAlign = "right"; g.fillText(angka(nilai, 2), kiri - 8, Y(nilai) + 5);
 }
 g.textAlign = "center";
 for (let j = 0; j <= 5; j++) {
   const t = awal + (solusi.tAkhir * j) / 5;
   g.fillText(angka(t, 2), X((N * j) / 5), bawah + 22);
 }
 ["#1f77b4", "#e8710a"].forEach((warna, k) => {
   g.strokeStyle = warna;
   g.lineWidth = 2.5;
   g.beginPath();
   data.forEach((u, i) => (i ? g.lineTo(X(i), Y(u[k])) : g.moveTo(X(i), Y(u[k]))));
   g.stroke();
 });
 // garis penanda waktu animasi
 const x = X((N * (waktu - awal)) / solusi.tAkhir);
 g.strokeStyle = "#b00020";
 g.lineWidth = 1.5;
 g.beginPath(); g.moveTo(x, atas); g.lineTo(x, bawah); g.stroke();
}

function gambarSemua() { gambarPegas(); gambarGrafik(); }

function animasi(sekarang) {
 if (!berjalan) return;
 if (sebelumnya !== null) {
   waktu += ((sekarang - sebelumnya) / 1000) * Number(ambil("laju").value);
 }
 sebelumnya = sekarang;
 gambarSemua();
 requestAnimationFrame(animasi);
}

function setBerjalan(nilai) {
 const mulai = nilai && !berjalan;
 berjalan = nilai;
 ambil("main").textContent = nilai ? "Jeda" : "Jalankan";
 if (mulai) { sebelumnya = null; requestAnimationFrame(animasi); }
}

function hitung() {
 try {
   solusi = selesaikan(bacaInput());
 } catch (e) {
   ambil("pesan").textContent = e.message;
   return;
 }
 ambil("pesan").textContent = "";
 waktu = 0;
 sebelumnya = null;
 tampilkanHasil(solusi);
 tampilkanTabel(solusi);
 gambarSemua();
}

// 6. Tombol-tombol
ambil("form").addEventListener("submit", (e) => { e.preventDefault(); hitung(); });
document.querySelectorAll("[data-kasus]").forEach((tombol) => {
 tombol.addEventListener("click", () => {
   KASUS[tombol.dataset.kasus].forEach((v, i) => (ambil(NAMA[i]).value = v));
   hitung();
 });
});
ambil("main").addEventListener("click", () => setBerjalan(!berjalan));
ambil("ulang").addEventListener("click", () => {
 setBerjalan(false);
 waktu = 0;
 gambarSemua();
});

hitung();