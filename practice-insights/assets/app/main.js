// Practice Insights: the page code for the demo and the tool.
// Files are read in this browser tab only. Nothing is uploaded, stored or cached:
// no network requests, no localStorage, no IndexedDB, no cookies, no service worker.
// Everything lives in the `state` object below and is gone when the tab closes.

import { readFile, buildRecords, FriendlyError, mappingFor } from '../lib/files.js';
import { REPORTS, CONCEPTS, guessReport } from '../lib/reports.js';
import { computeAll, DEFAULT_SETTINGS } from '../lib/metrics.js';
import { buildDashboards, TABS, rangeLabel, fmtDate, fmtMoney, fmtNum } from '../lib/insights.js';
import { renderChart, chartTable } from './charts.js';

const MODE = document.body.dataset.mode; // 'demo' or 'app'
const root = document.getElementById('pi-root');
const RANGE_OPTS = [['30', '30 days'], ['90', '90 days'], ['365', '12 months'], ['all', 'All']];
const REPORT_ORDER = ['attendance', 'outstandingBalances', 'income', 'clientAging', 'clientDetails', 'appointmentStatus', 'clientDemographics'];
const NEED = { attendance: 'Needed', outstandingBalances: 'Recommended', income: 'Recommended', clientAging: 'Optional', clientDetails: 'Optional', appointmentStatus: 'Optional', clientDemographics: 'Optional' };

const fresh = () => ({ files: [], range: '90', clinician: null, settings: { ...DEFAULT_SETTINGS }, showNames: false, tab: 'overview', settingsOpen: false, timing: null });
let state = fresh();
let nextId = 1;

// ---------------------------------------------------------------- tiny DOM helper
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) e.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  return e;
}
const LOCK = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', 'M8 1a3.5 3.5 0 0 0-3.5 3.5V7H4a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1h-.5V4.5A3.5 3.5 0 0 0 8 1Zm-2 6V4.5a2 2 0 1 1 4 0V7H6Z'); s.appendChild(p); return s; };

function toast(msg) {
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

// ---------------------------------------------------------------- data
function currentData() {
  const data = {};
  for (const f of state.files) if (f.status === 'ok') data[f.type] = (data[f.type] || []).concat(f.records);
  return data;
}
const foundTypes = () => new Set(state.files.filter(f => f.status === 'ok').map(f => f.type));

async function addFiles(list) {
  const t0 = performance.now();
  let rows = 0;
  for (const file of list) {
    const entry = { id: nextId++, name: file.name, status: 'reading' };
    state.files.push(entry);
    try {
      const buf = await file.arrayBuffer();
      const parsed = await readFile(file.name, buf);
      entry.parsed = parsed;
      rows += Math.max(0, parsed.rows.length - 1);
      settle(entry);
    } catch (e) {
      entry.status = 'error';
      entry.error = e instanceof FriendlyError ? e.message : 'We could not read this file. Try downloading the report again as CSV.';
    }
    delete entry.buf;
  }
  state.timing = { ms: performance.now() - t0, rows, files: list.length };
  render();
}

function settle(entry) {
  const p = entry.parsed;
  if (!p.det.type) { entry.status = 'ask'; entry.ask = 'type'; entry.guess = guessReport(p.rows, p.det.headerIdx); return; }
  if (p.det.missing.length) { entry.status = 'ask'; entry.ask = 'columns'; return; }
  try {
    const out = buildRecords(p);
    // The same report added twice replaces the older copy.
    state.files = state.files.filter(f => f === entry || !(f.status === 'ok' && f.type === p.det.type));
    Object.assign(entry, { status: 'ok', type: p.det.type, records: out.records, skipped: out.skipped, rowsRead: out.rowsRead });
    delete entry.parsed; // drop the raw rows; only the needed columns are kept
  } catch (e) {
    entry.status = 'error';
    entry.error = e instanceof FriendlyError ? e.message : 'We could not read the rows in this file.';
  }
}

async function loadDemo(which) {
  const { DEMO } = await import('./demo-data.js');
  state = fresh();
  state.sample = which;
  const enc = new TextEncoder();
  const t0 = performance.now();
  for (const [name, text] of Object.entries(DEMO[which])) {
    const entry = { id: nextId++, name: `${name}.csv`, status: 'reading' };
    state.files.push(entry);
    const bytes = enc.encode(text);
    entry.parsed = await readFile(entry.name, bytes.buffer);
    settle(entry);
  }
  state.timing = { ms: performance.now() - t0 };
  render();
}

// ---------------------------------------------------------------- start screen (tool only)
function reportChecklist() {
  const have = foundTypes();
  return h('ol', { class: 'report-list' }, REPORT_ORDER.map(t => h('li', { class: have.has(t) ? 'found' : '' },
    h('span', { class: 'mark', 'aria-hidden': 'true' }),
    h('span', { class: 'rname' }, REPORTS[t].name, h('span', { class: 'tag' + (NEED[t] === 'Optional' ? ' opt' : '') }, NEED[t]), have.has(t) ? h('span', { class: 'sr-only' }, ' (added)') : null),
    h('span', { class: 'where' }, `${REPORTS[t].where}. ${REPORTS[t].tip}`))));
}

function dropZone() {
  const input = h('input', { type: 'file', id: 'file-input', class: 'sr-only', multiple: true, accept: '.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  input.addEventListener('change', () => { if (input.files.length) addFiles([...input.files]); input.value = ''; });
  const zone = h('div', { class: 'drop', id: 'drop' },
    h('h2', {}, 'Drag your report files here'),
    h('p', {}, 'CSV or Excel. Drop several at once.'),
    h('label', { class: 'btn', for: 'file-input', tabindex: '0', role: 'button', onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } } }, 'Choose files'),
    input);
  ['dragenter', 'dragover'].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.remove('over'); }));
  zone.addEventListener('drop', e => { const fl = [...(e.dataTransfer?.files || [])]; if (fl.length) addFiles(fl); });
  return zone;
}

function privacyNote() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('aria-hidden', 'true');
  s.appendChild(LOCK().firstChild);
  return h('p', { class: 'privacy-note' }, s, h('span', {}, 'Your files are read by this browser on this device. Nothing is uploaded, and nothing is saved. Close the tab or press Clear data and it is all gone.'));
}

function fileRows() {
  if (!state.files.length) return null;
  return h('div', { class: 'files', 'aria-live': 'polite' }, state.files.map(fileRow));
}

function fileRow(f) {
  if (f.status === 'reading') return h('div', { class: 'file-row' }, h('div', { class: 'fhead' }, h('span', { class: 'fname' }, f.name), h('span', { class: 'fstate' }, 'Reading…')));
  if (f.status === 'error') return h('div', { class: 'file-row err' }, h('div', { class: 'fhead' }, h('span', { class: 'fname' }, f.name), h('span', { class: 'fstate' }, f.error)),
    h('button', { class: 'btn sm ghost', type: 'button', onclick: () => { state.files = state.files.filter(x => x !== f); render(); } }, 'Remove'));
  if (f.status === 'ok') {
    const skipped = Object.entries(f.skipped || {});
    return h('div', { class: 'file-row ok' }, h('div', { class: 'fhead' }, h('span', { class: 'fname' }, f.name),
      h('span', { class: 'fstate' }, `${REPORTS[f.type].name} report, ${fmtNum(f.records.length)} rows read`)),
      skipped.length ? h('div', { class: 'fstate' }, 'Skipped: ' + skipped.map(([r, n]) => `${fmtNum(n)} ${n === 1 ? r.replace(/\brows\b/, 'row') : r}`).join(', ') + '.') : null);
  }
  // Ask the clinician which report, or which columns.
  const p = f.parsed;
  const form = h('form', { class: 'map-form' });
  if (f.ask === 'type') {
    const sel = h('select', { id: `type-${f.id}` }, h('option', { value: '' }, 'Choose a report'), REPORT_ORDER.map(t => h('option', { value: t, selected: f.guess === t }, REPORTS[t].name)));
    form.append(h('div', {}, h('label', { for: `type-${f.id}` }, 'Which SimplePractice report is this?'), sel),
      h('button', { class: 'btn sm', type: 'submit' }, 'Next'));
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!sel.value) return;
      p.det = mappingFor(p.rows, p.det.headerIdx, sel.value);
      settle(f); render();
    });
    return h('div', { class: 'file-row ask' }, h('div', { class: 'fhead' }, h('span', { class: 'fname' }, f.name),
      h('span', { class: 'fstate' }, f.guess
        ? `The column names are new to us, but this looks like the ${REPORTS[f.guess].name} report. Is that right?`
        : 'This doesn\'t look like one of the SimplePractice reports we read. If it is one, choose which. If not, remove it.')), form,
      h('button', { class: 'btn sm ghost', type: 'button', onclick: () => { state.files = state.files.filter(x => x !== f); render(); } }, 'Remove'));
  }
  const headers = p.det.headers;
  const sample = i => { for (let r = p.det.headerIdx + 1; r < Math.min(p.rows.length, p.det.headerIdx + 6); r++) { const v = (p.rows[r] || [])[i]; if (v !== undefined && String(v).trim()) return ` (for example "${String(v).slice(0, 24)}")`; } return ''; };
  const selects = p.det.missing.map(concept => {
    const sel = h('select', { id: `col-${f.id}-${concept}`, 'data-concept': concept }, h('option', { value: '' }, 'Choose a column'),
      headers.map((name, i) => name ? h('option', { value: String(i) }, name + sample(i)) : null));
    return h('div', {}, h('label', { for: `col-${f.id}-${concept}` }, `Which column holds the ${CONCEPTS[concept].label}?`), sel);
  });
  form.append(...selects, h('button', { class: 'btn sm', type: 'submit' }, 'Use these columns'));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const picks = [...form.querySelectorAll('select')];
    if (picks.some(s => !s.value)) { toast('Please choose a column for each question.'); return; }
    for (const s of picks) p.det.map[s.dataset.concept] = Number(s.value);
    p.det.missing = [];
    settle(f); render();
  });
  return h('div', { class: 'file-row ask' }, h('div', { class: 'fhead' }, h('span', { class: 'fname' }, f.name),
    h('span', { class: 'fstate' }, `This looks like the ${REPORTS[p.det.type].name} report, but some column names are new to us.`)), form);
}

function renderStart() {
  return h('section', { class: 'start' }, h('div', { class: 'wrap start-grid' },
    h('div', {},
      h('h1', {}, 'See where your practice is losing time and money'),
      h('p', { class: 'lede' }, 'Export a few reports from SimplePractice and drop them here. You will have answers in seconds.'),
      dropZone(), privacyNote(), fileRows()),
    h('aside', { class: 'howto', 'aria-labelledby': 'howto-h' },
      h('h2', { id: 'howto-h' }, 'Which reports to export'),
      h('p', { class: 'small' }, 'In SimplePractice, open each report, set the date range, then choose Download CSV or Download XLSX. The Attendance report is the only one you need to start. The more you add, the more you will see.'),
      reportChecklist())));
}

// ---------------------------------------------------------------- dashboard
function namesList(card) {
  if (!card.list || !card.list.length) return null;
  return h('div', { class: 'names' }, h('h4', {}, card.listLabel + (state.showNames ? '' : ' (names hidden)')),
    h('ol', {}, card.list.map((x, i) => h('li', {}, h('span', { class: 'n' + (state.showNames ? '' : ' masked') }, state.showNames ? x.name : `Client ${i + 1}`), h('span', {}, x.value)))));
}

function tableEl(t) {
  const table = h('table', { class: 'data' });
  const tr = table.createTHead().insertRow();
  t.head.forEach(x => tr.appendChild(h('th', { scope: 'col' }, x)));
  const tb = table.createTBody();
  t.rows.forEach(r => { const row = tb.insertRow(); r.forEach(v => { row.insertCell().textContent = v; }); });
  return h('div', { class: 'table-wrap' }, table);
}

function cardEl(card, opts = {}) {
  const wide = card.table && card.table.head.length > 4 || (card.chart && (card.chart.type === 'stacked' || (card.chart.data && card.chart.data.length > 8)));
  const el = h('article', { class: 'card' + (wide ? ' wide' : ''), id: 'card-' + card.id, 'aria-labelledby': 'h-' + card.id });
  el.append(h('h3', { id: 'h-' + card.id }, card.title, card.estimate ? h('span', { class: 'pill' }, 'Estimate') : null));
  if (card.empty) {
    el.append(h('p', { class: 'empty-msg' }, card.empty));
    if (MODE === 'app' && card.needs) el.append(h('p', { class: 'empty-msg' }, `Find it in ${REPORTS[card.needs].where}.`));
    return el;
  }
  if (card.value) el.append(h('div', { class: 'value' }, card.value));
  if (card.sub) el.append(h('div', { class: 'sub' }, card.sub));
  if (card.meaning) el.append(h('p', { class: 'meaning' }, card.meaning));
  if (opts.compact) return el;
  if (card.chart) {
    el.append(renderChart(card.chart));
    const t = chartTable(card.chart);
    if (t) el.append(h('details', {}, h('summary', {}, 'Show the numbers'), h('div', { class: 'table-wrap' }, t)));
  }
  if (card.table && !card.chart) el.append(tableEl(card.table));
  if (card.table && card.chart && card.chart.type !== 'stacked') el.append(h('details', {}, h('summary', {}, 'Show the table'), tableEl(card.table)));
  el.append(namesList(card) || '');
  if (card.ideas && card.ideas.length) el.append(h('div', { class: 'ideas' }, h('h4', {}, 'Ideas to try'), h('ul', {}, card.ideas.map(i => h('li', {}, i)))));
  if (card.how) el.append(h('details', {}, h('summary', {}, 'How we calculated this'), h('p', {}, card.how)));
  return el;
}

function goTo(tab, cardId) {
  state.tab = tab;
  render();
  if (cardId) {
    const c = document.getElementById('card-' + cardId);
    if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); c.classList.add('flash'); c.setAttribute('tabindex', '-1'); c.focus({ preventScroll: true }); setTimeout(() => c.classList.remove('flash'), 1600); }
  }
}

function storyEl(items, onOverview) {
  return h('section', { class: 'story', 'aria-label': 'Top findings' }, h('h3', {}, 'What stands out'),
    items.length ? h('ol', {}, items.map(s => h('li', {}, h('button', { type: 'button', onclick: () => goTo(s.tab || state.tab, s.card) }, s.text))))
      : h('p', { class: 'none' }, state.tab === 'people' ? 'This tab describes who you see, as counts, so it doesn\'t pick out findings. Use it for grant and annual reports, or to see who you\'re reaching.' : 'Nothing stands out here. Add more reports or choose a longer date range.'));
}

function controls(m) {
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Date range' }, RANGE_OPTS.map(([v, label]) =>
    h('button', { type: 'button', 'aria-pressed': String(state.range === v), onclick: () => { state.range = v; render(); } }, label)));
  const kids = [h('span', { class: 'label', 'aria-hidden': 'true' }, 'Dates'), seg];
  if (m.clinicians.length >= 2) {
    const sel = h('select', { 'aria-label': 'Clinician', onchange: e => { state.clinician = e.target.value || null; if (state.clinician && state.tab === 'clinicians') state.tab = 'overview'; render(); } },
      h('option', { value: '' }, 'All clinicians'), m.clinicians.map(c => h('option', { value: c, selected: state.clinician === c }, c)));
    kids.push(sel);
  }
  kids.push(h('span', { class: 'spacer' }));
  const sw = h('input', { type: 'checkbox', id: 'show-names', checked: state.showNames, onchange: e => { state.showNames = e.target.checked; render(); } });
  kids.push(h('label', { class: 'switch', for: 'show-names' }, sw, 'Show names'));
  kids.push(h('button', { class: 'btn sm ghost', type: 'button', 'aria-expanded': String(state.settingsOpen), 'aria-controls': 'settings', onclick: () => { state.settingsOpen = !state.settingsOpen; render(); } }, 'Settings'));
  kids.push(h('button', { class: 'btn sm', type: 'button', onclick: printSummary }, 'Download PDF summary'));
  return h('div', { class: 'controls' }, kids);
}

function settingsPanel(m) {
  if (!state.settingsOpen) return null;
  const num = (key, label, hint) => {
    const id = 'set-' + key;
    const input = h('input', { id, type: 'number', min: '0', step: key === 'target' ? '1' : '5', inputmode: 'decimal', value: String(state.settings[key]) });
    input.addEventListener('change', () => { const v = Number(input.value); if (Number.isFinite(v) && v >= 0) { state.settings[key] = v; render(); document.getElementById(id)?.focus(); } });
    return h('div', {}, h('label', { for: id }, label), input, hint ? h('p', { class: 'hint' }, hint) : null);
  };
  const fees = m.money.fees;
  const feeHint = fees ? h('span', {}, `Your files show an average of ${fmtMoney(fees.avgFee)}. `, h('button', { type: 'button', onclick: () => { state.settings.fee = Math.round(fees.avgFee); render(); } }, 'Use it')) : 'Used to estimate the value of missed and open sessions.';
  return h('section', { class: 'settings-panel', id: 'settings', 'aria-label': 'Settings' },
    h('div', { class: 'grid3' },
      num('fee', 'Average fee per session ($)', feeHint),
      num('target', m.clinicians.length > 1 ? 'Target sessions per week, per clinician' : 'Target sessions per week', 'How many sessions a week you aim to see.'),
      num('lateFee', 'Late-cancel or no-show fee ($)', 'Set to 0 if you don\'t charge one.')),
    h('p', { class: 'note' }, 'These settings stay on this page only and reset when you close it.'));
}

function windowNote(m) {
  const w = m.window;
  if (!w.anchor) return null;
  const parts = [`Appointments from ${fmtDate(w.dataStart)} to ${fmtDate(w.anchor)}. Date ranges count back from your latest appointment, ${fmtDate(w.anchor)}.`];
  if (m.has.outstandingBalances || m.has.clientAging) parts.push('Balances are as of the day you exported them.');
  return parts.join(' ');
}

function renderDashboard() {
  const data = currentData();
  const m = computeAll(data, { range: state.range, clinician: state.clinician, settings: state.settings });
  const dash = buildDashboards(m);
  state.lastMetrics = m; state.lastDash = dash;
  const tabs = TABS.filter(t => dash[t.id]);
  if (!dash[state.tab]) state.tab = 'overview';
  const tablist = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Dashboards' }, tabs.map(t => h('button', {
    type: 'button', role: 'tab', id: 'tab-' + t.id, 'aria-selected': String(state.tab === t.id), 'aria-controls': 'panel', tabindex: state.tab === t.id ? '0' : '-1',
    onclick: () => { state.tab = t.id; render(); document.getElementById('tab-' + t.id)?.focus(); },
    onkeydown: e => {
      const i = tabs.findIndex(x => x.id === state.tab);
      const n = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
      if (n !== null) { e.preventDefault(); state.tab = tabs[n].id; render(); document.getElementById('tab-' + tabs[n].id)?.focus(); }
    }
  }, t.name)));
  const panel = h('section', { id: 'panel', role: 'tabpanel', 'aria-labelledby': 'tab-' + state.tab });
  const title = state.tab === 'overview' ? (state.clinician ? `${state.clinician}: overview` : 'Your practice at a glance') : TABS.find(t => t.id === state.tab).name;
  panel.append(h('div', { class: 'panel-head' }, h('h2', {}, title), h('span', { class: 'when' }, state.tab === 'collections' ? 'Balances as of your export' : rangeLabel(m).replace(/^./, c => c.toUpperCase()))));
  if (state.tab === 'overview') {
    panel.append(storyEl(dash.overview.story, true));
    panel.append(h('div', { class: 'cards' }, dash.overview.tiles.map(t => {
      const c = cardEl(t.card, { compact: true });
      c.classList.add('overview-tile');
      c.prepend(h('div', { class: 'tab-name' }, TABS.find(x => x.id === t.tab).name));
      c.append(h('div', { class: 'go' }, h('button', { type: 'button', onclick: () => goTo(t.tab, t.card.id) }, `See ${TABS.find(x => x.id === t.tab).name}`)));
      return c;
    })));
  } else {
    const d = dash[state.tab];
    panel.append(storyEl(d.story.map(s => ({ ...s, tab: state.tab }))));
    panel.append(h('div', { class: 'cards' }, d.cards.map(c => cardEl(c))));
  }
  const foot = h('div', { class: 'dash-foot' },
    h('p', {}, windowNote(m) || ''),
    h('p', {}, 'Dollar figures marked Estimate use the settings above. These are business numbers to help you decide where to look, not financial, legal or clinical advice.'),
    state.timing && state.timing.rows ? h('p', {}, `Read ${fmtNum(state.files.length)} file${state.files.length === 1 ? '' : 's'} (${fmtNum(state.timing.rows)} rows) in ${(state.timing.ms / 1000).toFixed(1)} seconds, on this device.`) : null);
  const filesBox = MODE === 'app' ? h('details', { class: 'files-box' }, h('summary', { class: 'btn sm ghost' }, `Manage files (${state.files.length})${state.files.some(f => f.status === 'error') ? ', some could not be read' : ''}`), h('div', { class: 'start-grid' }, h('div', {}, dropZone(), fileRows()), h('aside', { class: 'howto' }, h('h2', {}, 'Reports'), reportChecklist()))) : null;
  return h('div', { class: 'dash wrap' }, controls(m), settingsPanel(m), filesBox, tablist, panel, foot);
}

// ---------------------------------------------------------------- PDF summary (practice-level numbers only, never names)
function buildPrintSummary() {
  const m = state.lastMetrics, dash = state.lastDash;
  const old = document.getElementById('print-summary');
  if (old) old.remove();
  if (!m) return;
  const ps = h('section', { id: 'print-summary' });
  ps.append(h('h1', {}, 'Practice Insights summary'),
    h('p', { class: 'ps-sub' }, `${MODE === 'demo' ? 'Sample practice (made-up data). ' : ''}${state.clinician ? state.clinician + '. ' : ''}${rangeLabel(m).replace(/^./, c => c.toUpperCase())}. ${windowNote(m) || ''}`));
  ps.append(h('h2', {}, 'What stands out'), h('ol', {}, dash.overview.story.map(s => h('li', {}, s.text))));
  for (const t of TABS.filter(t => t.id !== 'overview' && dash[t.id])) {
    const items = dash[t.id].cards.filter(c => !c.empty && c.value && c.id !== 'clin-table');
    if (!items.length) continue;
    if (t.id === 'people') {
      // Shared summaries show groups under 5 clients as "fewer than 5", never the exact count.
      ps.append(h('h2', {}, t.name), h('p', { class: 'ps-note' }, 'Counts of clients served, never individual clients. Groups under 5 show as "fewer than 5", and when only one group is that small, one more is "not shown".'),
        h('div', { class: 'ps-grid ps-people' }, items.map(c => h('div', { class: 'ps-item' }, h('span', {}, c.title),
          c.pdf ? h('span', { class: 'ps-v' }, c.id === 'people-served' ? h('b', {}, c.value + ' ') : null, h('small', {}, c.pdf.map(r => `${r.label}: ${r.text}`).join(' · ')))
            : h('span', { class: 'ps-v' }, h('b', {}, c.value), c.sub ? h('small', {}, ' ' + c.sub) : null)))));
      continue;
    }
    ps.append(h('h2', {}, t.name), h('div', { class: 'ps-grid' }, items.map(c => h('div', { class: 'ps-item' }, h('span', {}, c.title + (c.estimate ? ' (estimate)' : '')), h('span', { class: 'ps-v' }, h('b', {}, c.value), c.sub ? h('small', {}, ' ' + c.sub) : null)))));
  }
  ps.append(h('p', { class: 'ps-foot' }, `Settings used: $${m.settings.fee} per session, ${m.settings.target} sessions a week target, $${m.settings.lateFee} late-cancel fee. Made with Practice Insights by REK Analytics on this device; your files were not uploaded. Estimates are approximate. SimplePractice is a trademark of its owner. REK Analytics is not affiliated with SimplePractice.`));
  document.body.appendChild(ps);
}
function printSummary() { buildPrintSummary(); window.print(); }
window.addEventListener('beforeprint', buildPrintSummary);

// ---------------------------------------------------------------- page
function render() {
  const scroll = window.scrollY;
  root.replaceChildren();
  // Show the dashboard once at least one report is read and no file is waiting on a question.
  const ready = state.files.some(f => f.status === 'ok') && !state.files.some(f => f.status === 'ask' || f.status === 'reading');
  if (MODE === 'demo') {
    root.append(ready ? renderDashboard() : h('div', { class: 'loading wrap' }, 'Loading the sample practice…'));
  } else {
    root.append(ready ? renderDashboard() : renderStart());
  }
  window.scrollTo(0, scroll);
}

function clearData() {
  state = fresh();
  document.getElementById('print-summary')?.remove();
  render();
  toast('Cleared. Nothing from your files is left on this page.');
}

document.getElementById('clear-data')?.addEventListener('click', clearData);
for (const b of document.querySelectorAll('[data-sample]')) {
  b.addEventListener('click', () => {
    document.querySelectorAll('[data-sample]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    loadDemo(b.dataset.sample);
  });
}
// Stop the browser from opening a file dropped outside the drop zone.
window.addEventListener('dragover', e => e.preventDefault());
window.addEventListener('drop', e => { e.preventDefault(); if (MODE === 'app' && !e.target.closest?.('#drop') && e.dataTransfer?.files?.length) addFiles([...e.dataTransfer.files]); });

if (MODE === 'demo') {
  const pick = new URLSearchParams(location.search).get('sample') === 'group' ? 'group' : 'solo';
  document.querySelectorAll('[data-sample]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.sample === pick)));
  loadDemo(pick);
} else {
  render();
}

// For the automated browser tests only: lets a test read the numbers on screen. Holds nothing private beyond this tab.
window.__pi = { get metrics() { return state.lastMetrics; }, get state() { return state; } };
