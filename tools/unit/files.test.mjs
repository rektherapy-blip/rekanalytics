// File reading: report detection, clear rejections, messy files and the column-matching step.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { read, TD, files, reports, metrics, values, answerKey, close } from './helpers.mjs';

const TYPE_BY_FILE = {
  'attendance': 'attendance', 'outstanding-balances': 'outstandingBalances', 'client-invoice-aging': 'clientAging',
  'income': 'income', 'client-details': 'clientDetails', 'appointment-status': 'appointmentStatus', 'client-demographics': 'clientDemographics'
};

test('every report file in every scenario is detected as the right report', async () => {
  for (const scenario of ['solo-12-months', 'group-6-clinicians', 'new-practice-2-months', 'messy-export', 'demo-solo', 'demo-group']) {
    for (const f of fs.readdirSync(path.join(TD, scenario)).filter(f => /\.(csv|xlsx)$/.test(f))) {
      const file = await read(path.join(TD, scenario, f));
      assert.equal(file.det.type, TYPE_BY_FILE[f.replace(/\.(csv|xlsx)$/, '')], `${scenario}/${f}`);
      assert.deepEqual(file.det.missing, [], `${scenario}/${f} missing columns`);
    }
  }
});

test('files that are not SimplePractice reports are rejected with a clear message', async () => {
  const dir = path.join(TD, 'bad-files');
  await assert.rejects(read(path.join(dir, 'empty.csv')), e => e.code === 'empty' && /empty/.test(e.message));
  await assert.rejects(read(path.join(dir, 'picture-renamed.csv')), e => e.code === 'not-spreadsheet' && /picture/.test(e.message));
  const wrong = await read(path.join(dir, 'wrong-report-invoices.csv'));
  assert.equal(wrong.det.type, null);
  const other = await read(path.join(dir, 'not-simplepractice.csv'));
  assert.equal(other.det.type, null);
  const headersOnly = await read(path.join(dir, 'headers-only.csv'));
  assert.equal(headersOnly.det.type, 'attendance');
  assert.throws(() => files.buildRecords(headersOnly), e => e.code === 'no-rows' && /no rows/.test(e.message));
});

test('messy exports: title rows, reordered and extra columns, blank rows, totals rows, text amounts and mixed dates', async () => {
  const att = await read(path.join(TD, 'messy-export', 'attendance.csv'));
  assert.equal(att.det.type, 'attendance');
  assert.equal(att.det.headerIdx, 2, 'header found below the two title rows');
  const out = files.buildRecords(att);
  const truth = JSON.parse(fs.readFileSync(path.join(TD, 'messy-export', 'truth', 'attendance.json')));
  assert.equal(out.records.length, truth.length);
  assert.ok(out.skipped['blank rows'] > 0, 'blank rows counted');
  assert.equal(out.skipped['totals rows'], 1, 'totals row skipped');
  const byKey = r => `${r.client}|${r.date}`;
  assert.deepEqual(out.records.map(byKey).sort(), truth.map(byKey).sort(), 'every date read correctly, whatever its format');
  const bal = await read(path.join(TD, 'messy-export', 'outstanding-balances.csv'));
  const b = files.buildRecords(bal);
  assert.equal(b.skipped['totals rows'], 1);
  const tb = JSON.parse(fs.readFileSync(path.join(TD, 'messy-export', 'truth', 'balances.json')));
  assert.equal(b.records.length, tb.length);
  const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
  assert.ok(Math.abs(sum(b.records, r => r.clientBalance) - sum(tb, r => r.clientBalance)) < 0.01, 'credits (CR) read as negative');
});

test('column matching: unrecognized headers can be matched by hand and give the right answers', async () => {
  const file = await read(path.join(TD, 'unmatched-headers', 'attendance.csv'));
  assert.equal(file.det.type, null, 'not recognized on its own');
  const det = reports.mappingFor(file.rows, file.det.headerIdx, 'attendance');
  assert.deepEqual(det.missing.sort(), ['client', 'date', 'status']);
  // What the clinician picks in the "Which column holds…" dropdowns
  det.map = { ...det.map, client: 0, clinician: 1, date: 2, status: 3 };
  det.missing = [];
  file.det = det;
  const out = files.buildRecords(file);
  const m = metrics.computeAll({ attendance: out.records }, { range: 'all', settings: { fee: 150, target: 25, lateFee: 75 } });
  const k = answerKey('unmatched-headers').keys.all;
  close(m.attendance.lostIncome, k.lostIncome, 'lost income');
  close(m.attendance.missedRate, k.missedRate, 'missed rate');
  close(m.capacity.showsPerWeek, k.capacity.showsPerWeek, 'shows per week');
});

test('a partly recognized report asks only for the missing column', async () => {
  const rows = [['Client', 'Clinician Name', 'Appt Day', 'Status'], ['Test Client A001', 'Clinician Ash', '01/05/2026', 'Show'], ['Test Client A002', 'Clinician Ash', '01/06/2026', 'No show']];
  const det = reports.detectReport(rows);
  assert.equal(det.type, 'attendance');
  assert.deepEqual(det.missing, ['date']);
});

test('money, dates and statuses are read in every format the research found', () => {
  const m = values.parseMoney;
  assert.equal(m('$1,250.00'), 1250); assert.equal(m('($50.00)'), -50); assert.equal(m('$50.00 CR'), -50);
  assert.equal(m('-$12.5'), -12.5); assert.equal(m('--'), null); assert.equal(m(''), null); assert.equal(m(99), 99); assert.equal(m('abc'), null);
  const d = values.parseDate;
  assert.equal(d('01/05/2026'), '2026-01-05'); assert.equal(d('1/5/26'), '2026-01-05'); assert.equal(d('2026-01-05'), '2026-01-05');
  assert.equal(d('Jan 5, 2026'), '2026-01-05'); assert.equal(d('January 5 2026'), '2026-01-05'); assert.equal(d('Mon, Jan 5, 2026'), '2026-01-05');
  assert.equal(d(46027), '2026-01-05'); assert.equal(d('02/30/2026'), null); assert.equal(d('25/12/2026'), '2026-12-25');
  const t = values.parseDateTime('01/05/2026 2:30 PM');
  assert.deepEqual(t, { date: '2026-01-05', time: 870 });
  assert.deepEqual(values.parseDateTime('2026-01-05T09:00:00'), { date: '2026-01-05', time: 540 });
  assert.equal(values.parseMonth('December 2025'), '2025-12'); assert.equal(values.parseMonth('12/2025'), '2025-12'); assert.equal(values.parseMonth('2025-12'), '2025-12');
  const s = values.parseStatus;
  assert.equal(s('No Show'), 'noshow'); assert.equal(s('No-show'), 'noshow'); assert.equal(s('Late Cancelled'), 'late');
  assert.equal(s('Clinician Canceled'), 'clinician'); assert.equal(s('Cancelled'), 'canceled'); assert.equal(s('SHOW'), 'show'); assert.equal(s('Maybe'), null);
});

test('only the columns we need are kept: addresses, phones, emails and insurance ID numbers are never read', async () => {
  const file = await read(path.join(TD, 'solo-12-months', 'client-details.csv'));
  const out = files.buildRecords(file);
  const keys = new Set(out.records.flatMap(r => Object.keys(r)));
  for (const k of keys) assert.ok(['client', 'clinician', 'status', 'dateAdded', 'nextAppt', 'lastAppt', 'hasNextColumn', 'payer'].includes(k), `unexpected field ${k}`);
  assert.ok(!JSON.stringify(out.records).includes('@example.com'));
  assert.ok(!JSON.stringify(out.records).includes('TEST-0000'), 'insurance ID numbers must not be kept');
  assert.ok(out.records.some(r => r.payer), 'the insurance company name is kept for the payer card');
});

test('demographics: only practice-level fields are kept; contact, relationship, employment and ZIP are never read', async () => {
  const file = await read(path.join(TD, 'demo-group', 'client-demographics.csv'));
  const out = files.buildRecords(file);
  const keys = new Set(out.records.flatMap(r => Object.keys(r)));
  for (const k of keys) assert.ok(['client', 'dob', 'age', 'sex', 'gender', 'race', 'language', 'city'].includes(k), `unexpected field ${k}`);
  const text = JSON.stringify(out.records);
  for (const never of ['Married', 'Partnered', 'Employed', 'Retired', '00000']) assert.ok(!text.includes(never), `${never} should not be read`);
});

test('a file with unknown column names is guessed from its values', async () => {
  const { guessReport } = await import('../../practice-insights/assets/lib/reports.js');
  const { readFile } = await import('../../practice-insights/assets/lib/files.js');
  const fs = await import('node:fs');
  const load = async p => { const b = fs.readFileSync(new URL(p, import.meta.url)); return readFile(p, b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
  const un = await load('../../test-data/unmatched-headers/attendance.csv');
  if (guessReport(un.rows, un.det.headerIdx) !== 'attendance') throw new Error('unmatched attendance not guessed');
  for (const f of ['not-simplepractice.csv', 'wrong-report-invoices.csv']) {
    const r = await load('../../test-data/bad-files/' + f);
    if (guessReport(r.rows, r.det.headerIdx) !== null) throw new Error(f + ' wrongly guessed');
  }
});
