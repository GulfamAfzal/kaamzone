// Simple HTTP load/timing tool for NFR-01 and NFR-03 (fallback for JMeter). No dependencies.
// node testing/tests/perf/load.mjs sequential <url> <n>        -> n requests one after another
// node testing/tests/perf/load.mjs concurrent <url> <users> <seconds>
const [mode, url, a, b] = process.argv.slice(2);
const stats = (ms) => { const s = [...ms].sort((x, y) => x - y); const q = (p) => s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)];
  return { n: s.length, avg: +(s.reduce((t, x) => t + x, 0) / s.length).toFixed(1), p50: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), max: +s.at(-1).toFixed(1) }; };
async function hit() { const t = performance.now(); const r = await fetch(url, { redirect: 'manual' }); await r.arrayBuffer(); return { ms: performance.now() - t, status: r.status }; }
const codes = {}; const times = [];
if (mode === 'sequential') {
  for (let i = 0; i < +a; i++) { const r = await hit(); times.push(r.ms); codes[r.status] = (codes[r.status] ?? 0) + 1; }
} else {
  const end = Date.now() + (+b) * 1000;
  await Promise.all(Array.from({ length: +a }, async () => { while (Date.now() < end) { const r = await hit(); times.push(r.ms); codes[r.status] = (codes[r.status] ?? 0) + 1; } }));
}
const fivexx = Object.entries(codes).filter(([c]) => c >= 500).reduce((t, [, n]) => t + n, 0);
console.log(JSON.stringify({ mode, url, users: mode === 'concurrent' ? +a : 1, durationSec: mode === 'concurrent' ? +b : undefined, statusCodes: codes, errors5xx: fivexx, ms: stats(times) }));
