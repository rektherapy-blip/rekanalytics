// Practice Insights: small SVG charts. Every chart has a text alternative and a "Show the numbers" table.
import { fmtMoney, fmtPct, fmtNum } from '../lib/insights.js';

const NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs = {}, text) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}
function fmt(v, f) {
  if (f === 'pct') return fmtPct(v);
  if (f === 'money') return v >= 10000 ? '$' + fmtNum(v / 1000, 0) + 'k' : v >= 1000 ? '$' + fmtNum(v / 1000, 1) + 'k' : fmtMoney(v);
  if (f === 'num1') return fmtNum(v, 1);
  return fmtNum(v);
}
function fmtLong(v, f) { return f === 'money' ? fmtMoney(v) : fmt(v, f); }

function svgRoot(w, h, label) {
  const svg = el('svg', { viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': label, preserveAspectRatio: 'xMidYMid meet' });
  return svg;
}

function bars(c) {
  const n = c.data.length, W = 560, H = 190, top = 18, bottom = 24, gap = n > 8 ? 4 : 10;
  const max = Math.max(...c.data.map(d => d.value), 0) || 1;
  const bw = (W - gap * (n - 1)) / n;
  const svg = svgRoot(W, H, chartAlt(c));
  svg.appendChild(el('line', { x1: 0, x2: W, y1: H - bottom + 0.5, y2: H - bottom + 0.5, class: 'grid' }));
  c.data.forEach((d, i) => {
    const h = Math.max(1, (d.value / max) * (H - top - bottom));
    const x = i * (bw + gap), y = H - bottom - h;
    const r = el('rect', { x, y, width: bw, height: h, rx: 3, class: 'bar' + (d.highlight ? ' hi' : '') + (d.muted ? ' mute' : '') });
    r.appendChild(el('title', {}, `${d.long || d.label}: ${fmtLong(d.value, c.format)}${d.note ? ' (' + d.note + ')' : ''}`));
    svg.appendChild(r);
    if (n <= 13) svg.appendChild(el('text', { x: x + bw / 2, y: y - 5, 'text-anchor': 'middle', class: 'val' }, fmt(d.value, c.format)));
    svg.appendChild(el('text', { x: x + bw / 2, y: H - 7, 'text-anchor': 'middle' }, d.label));
  });
  return svg;
}

function stacked(c) {
  const n = c.data.length, W = 560, H = 200, top = 10, bottom = 24, gap = n > 8 ? 4 : 10;
  const totals = c.data.map(d => Object.values(d.values).reduce((a, b) => a + b, 0));
  const max = Math.max(...totals, 0) || 1;
  const bw = (W - gap * (n - 1)) / n;
  const svg = svgRoot(W, H, chartAlt(c));
  svg.appendChild(el('line', { x1: 0, x2: W, y1: H - bottom + 0.5, y2: H - bottom + 0.5, class: 'grid' }));
  c.data.forEach((d, i) => {
    let y = H - bottom;
    const x = i * (bw + gap);
    for (const [k, name] of c.keys) {
      const v = d.values[k] || 0;
      if (!v) continue;
      const h = (v / max) * (H - top - bottom);
      y -= h;
      const r = el('rect', { x, y, width: bw, height: Math.max(h, 0.5), class: 's-' + k });
      r.appendChild(el('title', {}, `${d.long}: ${fmtNum(v)} ${name.toLowerCase()}`));
      svg.appendChild(r);
    }
    svg.appendChild(el('text', { x: x + bw / 2, y: H - 7, 'text-anchor': 'middle' }, d.label));
  });
  return svg;
}

function hbars(c) {
  const n = c.data.length, rowH = 30, W = 560, labelW = 150, H = n * rowH + 6;
  const max = Math.max(...c.data.map(d => d.value), 0) || 1;
  const svg = svgRoot(W, H, chartAlt(c));
  c.data.forEach((d, i) => {
    const y = i * rowH + 4, w = Math.max(1, (d.value / max) * (W - labelW - 60));
    svg.appendChild(el('text', { x: 0, y: y + 16 }, d.label.length > 22 ? d.label.slice(0, 21) + '…' : d.label));
    const r = el('rect', { x: labelW, y, width: w, height: 20, rx: 3, class: 'bar' + (d.highlight ? ' hi' : '') + (d.small ? ' mute' : '') });
    r.appendChild(el('title', {}, `${d.label}: ${fmtLong(d.value, c.format)}${d.note ? ' (' + d.note + ')' : ''}`));
    svg.appendChild(r);
    svg.appendChild(el('text', { x: labelW + w + 6, y: y + 15, class: 'val' }, fmt(d.value, c.format) + (d.small ? '  · too few to read a trend' : '')));
  });
  return svg;
}

function split(c) {
  const W = 560, H = 34, total = c.data.reduce((t, d) => t + d.value, 0) || 1;
  const svg = svgRoot(W, H, chartAlt(c));
  let x = 0;
  c.data.forEach((d, i) => {
    const w = (d.value / total) * W;
    const r = el('rect', { x, y: 0, width: Math.max(w, 0.5), height: H, class: i === 0 ? 's-clients' : 's-insurance' });
    r.appendChild(el('title', {}, `${d.label}: ${fmtMoney(d.value)} (${fmtPct(d.value / total)})`));
    svg.appendChild(r);
    x += w;
  });
  return svg;
}

function meter(c) {
  const W = 560, H = 46, max = Math.max(c.max, 1) * 1.08;
  const svg = svgRoot(W, H, chartAlt(c));
  svg.appendChild(el('rect', { x: 0, y: 8, width: W, height: 18, rx: 9, class: 'track' }));
  svg.appendChild(el('rect', { x: 0, y: 8, width: Math.max(4, (c.value / max) * W), height: 18, rx: 9, class: 'bar hi' }));
  const tx = (c.target / max) * W;
  svg.appendChild(el('line', { x1: tx, x2: tx, y1: 2, y2: 32, class: 'target' }));
  svg.appendChild(el('text', { x: Math.min(tx, W - 4), y: 44, 'text-anchor': tx > W - 60 ? 'end' : 'middle' }, `Target ${fmtNum(c.target)}`));
  return svg;
}

export function chartAlt(c) {
  if (c.type === 'meter') return `${c.label}: ${fmtNum(c.value, 1)} sessions a week against a target of ${fmtNum(c.target)}.`;
  if (c.type === 'stacked') return `${c.label}. ${c.data.map(d => `${d.long}: ${c.keys.map(([k, n]) => `${fmtNum(d.values[k] || 0)} ${n.toLowerCase()}`).join(', ')}`).join('. ')}.`;
  if (c.type === 'split') { const t = c.data.reduce((a, d) => a + d.value, 0) || 1; return `${c.label}: ${c.data.map(d => `${d.label} ${fmtMoney(d.value)} (${fmtPct(d.value / t)})`).join(', ')}.`; }
  return `${c.label}: ${c.data.map(d => `${d.long || d.label} ${fmtLong(d.value, c.format)}`).join(', ')}.`;
}

export function renderChart(c) {
  const wrap = document.createElement('div');
  wrap.className = 'chart';
  const svg = { bars, stacked, hbars, split, meter }[c.type](c);
  wrap.appendChild(svg);
  if (c.type === 'stacked') {
    const lg = document.createElement('div'); lg.className = 'legend'; lg.setAttribute('aria-hidden', 'true');
    for (const [k, n] of c.keys) { const s = document.createElement('span'); s.className = 'k-' + k; s.textContent = n; lg.appendChild(s); }
    wrap.appendChild(lg);
  }
  if (c.type === 'split') {
    const lg = document.createElement('div'); lg.className = 'legend'; lg.setAttribute('aria-hidden', 'true');
    const t = c.data.reduce((a, d) => a + d.value, 0) || 1;
    c.data.forEach((d, i) => { const s = document.createElement('span'); s.className = i === 0 ? 'k-clients' : 'k-insurance'; s.textContent = `${d.label} ${fmtMoney(d.value)} (${fmtPct(d.value / t)})`; lg.appendChild(s); });
    wrap.appendChild(lg);
  }
  return wrap;
}

// A plain table of the chart's numbers, for screen readers and anyone who prefers numbers.
export function chartTable(c) {
  if (c.type === 'meter' || c.type === 'split') return null;
  const t = document.createElement('table'); t.className = 'data';
  const head = c.type === 'stacked' ? ['Month', ...c.keys.map(k => k[1])] : ['', c.valueLabel || (c.format === 'pct' ? 'Rate' : 'Value')];
  const tr = t.createTHead().insertRow();
  head.forEach(h => { const th = document.createElement('th'); th.scope = 'col'; th.textContent = h; tr.appendChild(th); });
  const body = t.createTBody();
  for (const d of c.data) {
    const r = body.insertRow();
    const cells = c.type === 'stacked' ? [d.long, ...c.keys.map(([k]) => fmtNum(d.values[k] || 0))] : [d.long || d.label, fmtLong(d.value, c.format) + (d.note ? ` (${d.note})` : '')];
    cells.forEach(v => { r.insertCell().textContent = v; });
  }
  return t;
}
