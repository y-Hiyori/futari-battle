// QRコードを作る（バイトモード・誤り訂正M・バージョン1〜6）
const SPEC = [null, [10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27]];
const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
function ecc(data, n) {
  let g = [1];
  for (let i = 0; i < n; i++) { const t = Array(g.length + 1).fill(0); g.forEach((c, j) => { t[j] ^= c; t[j + 1] ^= mul(c, EXP[i]); }); g = t; }
  const r = [...data, ...Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) for (let j = 0; j < g.length; j++) r[i + j] ^= mul(g[j], f); }
  return r.slice(data.length);
}
const MASK = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];

export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)];
  let v = 1; while (v < 7 && bytes.length + 2 > SPEC[v][1] * SPEC[v][2]) v++;
  if (v > 6) throw new Error("QR: too long");
  const [en, blocks, dn] = SPEC[v], cap = blocks * dn, size = 17 + 4 * v;
  const bits = []; const put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); };
  put(4, 4); put(bytes.length, 8); bytes.forEach((b) => put(b, 8));
  put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (let i = 0; data.length < cap; i++) data.push(i % 2 ? 17 : 236);
  const D = [], E = []; for (let b = 0; b < blocks; b++) { D.push(data.slice(b * dn, (b + 1) * dn)); E.push(ecc(D[b], en)); }
  const out = []; for (let i = 0; i < dn; i++) D.forEach((d) => out.push(d[i])); for (let i = 0; i < en; i++) E.forEach((e) => out.push(e[i]));

  const m = Array.from({ length: size }, () => Array(size).fill(null));
  const square = (r, c, f, n) => { for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) if (m[r + y]?.[c + x] !== undefined) m[r + y][c + x] = f(Math.max(Math.abs(x), Math.abs(y))) ? 1 : 0; };
  for (const [r, c] of [[3, 3], [3, size - 4], [size - 4, 3]]) square(r, c, (d) => d !== 2 && d !== 4, 4);
  for (let i = 8; i < size - 8; i++) m[6][i] = m[i][6] = i % 2 ? 0 : 1;
  if (v > 1) square(size - 7, size - 7, (d) => d !== 1, 2);
  const fmt = (k) => { let d = k, r = d << 10; for (let i = 14; i >= 10; i--) if ((r >> i) & 1) r ^= 0x537 << (i - 10); return ((d << 10) | r) ^ 0x5412; }; // 誤り訂正M = 00
  const format = (g, k) => {
    const f = fmt(k), b = (i) => (f >> i) & 1;
    for (let i = 0; i < 6; i++) g[i][8] = b(i); g[7][8] = b(6); g[8][8] = b(7); g[8][7] = b(8); for (let i = 9; i < 15; i++) g[8][14 - i] = b(i);
    for (let i = 0; i < 8; i++) g[8][size - 1 - i] = b(i); for (let i = 8; i < 15; i++) g[size - 15 + i][8] = b(i); g[size - 8][8] = 1;
  };
  format(m, 0);
  const free = m.map((r) => r.map((x) => x === null));
  let n = 0, up = true;
  for (let c = size - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < size; i++) { const r = up ? size - 1 - i : i; for (const x of [c, c - 1]) if (free[r][x]) { m[r][x] = n < out.length * 8 ? (out[n >> 3] >> (7 - (n & 7))) & 1 : 0; n++; } } up = !up; }
  let best = null, low = Infinity;
  MASK.forEach((f, k) => {
    const g = m.map((row, r) => row.map((x, c) => (free[r][c] && f(r, c) === 0 ? x ^ 1 : x))); format(g, k);
    let p = 0; const T = g[0].map((_, c) => g.map((r) => r[c]));
    for (const G of [g, T]) for (const row of G) { let run = 1; for (let i = 1; i <= size; i++) { if (row[i] === row[i - 1]) run++; else { if (run >= 5) p += run - 2; run = 1; } } const s = row.join(""); for (const q of ["10111010000", "00001011101"]) for (let i = s.indexOf(q); i >= 0; i = s.indexOf(q, i + 1)) p += 40; }
    for (let r = 1; r < size; r++) for (let c = 1; c < size; c++) if (g[r][c] === g[r - 1][c] && g[r][c] === g[r][c - 1] && g[r][c] === g[r - 1][c - 1]) p += 3;
    p += 10 * Math.floor(Math.abs((g.flat().reduce((a, b) => a + b) * 20) / (size * size) - 10));
    if (p < low) { low = p; best = g; }
  });
  return best;
}
export function drawQr(canvas, text) {
  const m = qrMatrix(text), q = 4, s = 8; canvas.width = canvas.height = (m.length + q * 2) * s;
  const g = canvas.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, canvas.width, canvas.height); g.fillStyle = "#111";
  m.forEach((row, r) => row.forEach((x, c) => x && g.fillRect((c + q) * s, (r + q) * s, s, s)));
}
