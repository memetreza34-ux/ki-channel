// Browser-Messung für Instagram-Reels (Skill vorbild-analyse). Im eingebauten Browser per javascript_tool ausführen.

// ── Teil A: Ranking auf https://www.instagram.com/<kanal>/reels/ (mehrfach aufrufen, bis total stabil) ──
window._seen = window._seen || new Map();
const zahl = (s) => { s = s.trim(); if (/Mio/.test(s)) return parseFloat(s.replace(',', '.')) * 1e6; return parseFloat(s.replace(/\./g, '')) || 0; };
const sammeln = () => [...document.querySelectorAll('a[href*="/reel/"]')].forEach((x) => window._seen.set(x.getAttribute('href').split('/reel/')[1], zahl(x.innerText.split('\n')[0])));
for (let i = 0; i < 30; i++) { sammeln(); window.scrollTo(0, document.body.scrollHeight); await new Promise((r) => setTimeout(r, 900)); }
for (let y = document.body.scrollHeight; y >= 0; y -= 1500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 250)); sammeln(); }
({total: window._seen.size, top: [...window._seen].sort((a, b) => b[1] - a[1]).slice(0, 8)});

// ── Teil B: auf https://www.instagram.com/reel/<id>/ – Hilfsfunktionen, Messung, erster Bogen ──
window._pick = () => [...document.querySelectorAll('video')].sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height)[0];
window._measure = async (step = 0.4) => {
  const v = window._pick(); v.muted = true; v.pause(); window._v = v;
  const c = document.createElement('canvas'); c.width = 36; c.height = 64; const g = c.getContext('2d', {willReadFrequently: true});
  const out = {dur: v.duration, diffs: [], bright: [], accent: [], done: false}; window._m = out; let prev = null;
  for (let t = 0.05; t < v.duration - 0.1; t += step) {
    await new Promise((res) => { const to = setTimeout(res, 1500); v.onseeked = () => { clearTimeout(to); res(); }; v.currentTime = t; });
    g.drawImage(v, 0, 0, 36, 64); const d = g.getImageData(0, 0, 36, 64).data; let s = 0, b = 0, acc = 0;
    for (let i = 0; i < d.length; i += 4) { const r = d[i], gg = d[i + 1], bb = d[i + 2]; b += (r + gg + bb) / 3; const mx = Math.max(r, gg, bb), mn = Math.min(r, gg, bb); if (mx > 120 && (mx - mn) / mx > 0.5) acc++; if (prev) s += Math.abs(r - prev[i]) + Math.abs(gg - prev[i + 1]) + Math.abs(bb - prev[i + 2]); }
    const n = d.length / 4; out.diffs.push(prev ? s / (3 * n) : 0); out.bright.push(b / n); out.accent.push(acc / n); prev = d.slice();
  }
  out.done = true;
};
window._sheet = async (times, cols = 6) => {
  const v = window._v; v.pause(); const n = times.length, rows = Math.ceil(n / cols), W = Math.floor(1200 / cols), H = Math.floor(W * 16 / 9);
  let c = document.getElementById('_sh'); if (!c) { c = document.createElement('canvas'); c.id = '_sh'; document.body.appendChild(c); }
  c.width = W * cols * 2; c.height = H * rows * 2; Object.assign(c.style, {position: 'fixed', left: '0', top: '0', width: W * cols + 'px', height: H * rows + 'px', zIndex: 2147483647, background: '#000', display: 'block'});
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < n; i++) {
    await new Promise((res) => { const to = setTimeout(res, 1500); v.onseeked = () => { clearTimeout(to); res(); }; v.currentTime = Math.min(times[i], v.duration - 0.05); });
    await new Promise((r) => setTimeout(r, 80));
    const x = (i % cols) * W * 2, y = Math.floor(i / cols) * H * 2; g.drawImage(v, x, y, W * 2, H * 2); g.fillStyle = '#ff0'; g.font = 'bold 30px sans-serif'; g.fillText(times[i].toFixed(1), x + 8, y + 34);
  }
};
for (let i = 0; i < 25 && !(window._pick() && window._pick().readyState >= 1); i++) await new Promise((r) => setTimeout(r, 400));
await window._measure(0.4);
const m = window._m, d = m.diffs.slice(1), step = 0.4;
const ct = d.map((x, i) => [x, i]).filter((x) => x[0] > 28).map((x) => +((x[1] + 1) * step).toFixed(1));
const cl = []; let last = -9; for (const t of ct) { if (t - last > 1.0) cl.push(t); last = t; }
const avg = (a) => a.reduce((p, q) => p + q, 0) / a.length;
window._T = [...Array(24)].map((_, i) => +(0.3 + i * (m.dur - 0.6) / 23).toFixed(1));
await window._sheet(window._T.slice(0, 12));
({dur: +m.dur.toFixed(1), schnittGruppen: cl.length, proMin: +(cl.length / m.dur * 60).toFixed(1), bewegung: +avg(d).toFixed(1), standbild: Math.round(d.filter((x) => x < 1.5).length / d.length * 100), hell: Math.round(avg(m.bright)), farbe: +(avg(m.accent) * 100).toFixed(2), caption: (document.querySelector('h1') || {}).innerText});

// ── Teil C: zweite Hälfte des Bogens ──
// await window._sheet(window._T.slice(12)); 1
