// Practice Insights: recognizing SimplePractice reports and reading their rows.
// Columns are matched by header name, never by position. Only the columns listed here are
// ever read; anything else in a file (addresses, phone numbers, insurance IDs, notes) is ignored.

import { normHeader, cleanText, isBlank, parseMoney, parseDateTime, parseMonth, parseStatus, parseClientStatus } from './values.js';

// Every concept the tool understands, with the header spellings we accept.
// Sources for these spellings: research/simplepractice-exports.md, section 8.
export const CONCEPTS = {
  client: { label: 'client name', aliases: ['client', 'client name', 'name', 'patient', 'patient name', 'client full name'] },
  clinician: { label: 'clinician', aliases: ['clinician', 'clinician name', 'primary clinician', 'provider', 'rendering provider', 'therapist', 'practitioner', 'team member'] },
  date: { label: 'appointment date', aliases: ['date of service', 'dos', 'service date', 'appointment date', 'date', 'session date', 'start date', 'appointment date and time', 'date and time'] },
  time: { label: 'appointment time', aliases: ['time', 'start time', 'scheduled start time', 'appointment time', 'session time'] },
  status: { label: 'appointment status', aliases: ['status', 'appointment status', 'attendance', 'attendance status'] },
  location: { label: 'location', aliases: ['location', 'office', 'place of service'] },
  serviceCode: { label: 'service code', aliases: ['service code', 'service codes', 'cpt', 'cpt code', 'code', 'billing code', 'service', 'procedure code'] },
  fee: { label: 'session fee', aliases: ['total fee', 'fee', 'rate', 'rate per unit', 'appointment fee', 'session fee'] },
  clientPaidAppt: { label: 'client paid', aliases: ['paid', 'client paid'] },
  insurancePaidAppt: { label: 'insurance paid', aliases: ['paid 2', 'insurance paid', 'ins paid'] },
  insuranceUnpaidAppt: { label: 'insurance unpaid', aliases: ['unpaid 2', 'insurance unpaid', 'ins unpaid', 'ins balance'] },
  insuranceCharge: { label: 'insurance charge', aliases: ['charge 2', 'insurance charge'] },
  servicesProvided: { label: 'services provided', aliases: ['services provided'] },
  uninvoiced: { label: 'uninvoiced amount', aliases: ['uninvoiced', 'un invoiced', 'not invoiced', 'uninvoiced amount'] },
  invoiced: { label: 'invoiced amount', aliases: ['invoiced', 'invoiced amount', 'total invoiced'] },
  clientPaid: { label: 'client paid', aliases: ['client paid', 'client payments'] },
  clientBalance: { label: 'client balance', aliases: ['client balance', 'balance', 'client balance due'] },
  insuranceBalance: { label: 'insurance balance', aliases: ['insurance balance', 'ins balance'] },
  current: { label: 'current (not yet due)', aliases: ['current', 'not yet due'] },
  past30: { label: '1 to 30 days past due', aliases: ['1 30 days past due', '1 30 days', '0 30 days past due', '1 30'] },
  past60: { label: '31 to 60 days past due', aliases: ['31 60 days past due', '31 60 days', '31 60'] },
  past61: { label: '61 or more days past due', aliases: ['61 days past due', '61+ days past due', '61 days', '60+ days past due', 'over 60 days', '61+'] },
  totalBalance: { label: 'total balance', aliases: ['total balance', 'total'] },
  month: { label: 'month', aliases: ['month', 'date', 'period', 'month year'] },
  clientPayments: { label: 'client payments', aliases: ['client payments', 'client payment', 'total client payments'] },
  insurancePayments: { label: 'insurance payments', aliases: ['insurance payments', 'insurance payment', 'total insurance payments'] },
  gross: { label: 'gross income', aliases: ['gross income', 'gross', 'total income'] },
  cardFees: { label: 'card processing fees', aliases: ['credit card fees', 'card fees', 'processing fees', 'credit card processing fees', 'card processing fees'] },
  net: { label: 'net income', aliases: ['net income', 'net'] },
  clientStatus: { label: 'client status', aliases: ['status', 'client status'] },
  dateAdded: { label: 'date the client was added', aliases: ['date added', 'created', 'created date', 'date created', 'client since'] },
  nextAppt: { label: 'next appointment', aliases: ['next appointment', 'next appt', 'next appointment date'] },
  lastAppt: { label: 'last appointment', aliases: ['last appointment', 'last appt', 'last appointment date'] },
  clientType: { label: 'client type', aliases: ['client type'] },
  age: { label: 'age', aliases: ['age', 'client age'] },
  dateOfBirth: { label: 'date of birth', aliases: ['date of birth', 'dob', 'birth date', 'birthdate', 'birthday'] },
  sex: { label: 'sex', aliases: ['sex', 'sex assigned at birth', 'legal sex'] },
  genderIdentity: { label: 'gender identity', aliases: ['gender identity', 'gender'] },
  race: { label: 'race', aliases: ['race', 'race ethnicity', 'race and ethnicity'] },
  language: { label: 'preferred language', aliases: ['preferred language', 'language', 'primary language'] },
  city: { label: 'city', aliases: ['city', 'town'] },
  primaryInsurance: { label: 'primary insurance', aliases: ['primary insurance', 'insurance', 'primary insurance payer', 'insurance payer', 'primary payer', 'payer', 'insurance company'] }
};

// The reports we read. "signature" columns tell reports apart.
export const REPORTS = {
  attendance: {
    name: 'Attendance', where: 'Analytics > Reports > Clients & appointments > Attendance',
    required: ['client', 'date', 'status'], optional: ['clinician', 'time', 'location'], signature: ['status'],
    tip: 'Set the date range to the last 12 months and leave every filter on All.'
  },
  appointmentStatus: {
    name: 'Appointment status', where: 'Analytics > Reports > Clients & appointments > Appointment status',
    required: ['client', 'date', 'fee'], optional: ['clinician', 'serviceCode', 'clientPaidAppt', 'insurancePaidAppt', 'insuranceUnpaidAppt', 'insuranceCharge'], signature: ['fee', 'serviceCode'],
    tip: 'Optional. Turn on "Include insurance" for the most accurate fees.'
  },
  outstandingBalances: {
    name: 'Outstanding balances', where: 'Analytics > Reports > Billing > Outstanding balances',
    required: ['client', 'uninvoiced', 'clientBalance'], optional: ['clinician', 'invoiced', 'clientPaid', 'servicesProvided', 'insuranceBalance'], signature: ['uninvoiced', 'clientBalance'],
    tip: 'Turn on "Include Insurance". Turn off "With Balance" to include every client.'
  },
  clientAging: {
    name: 'Client invoice aging', where: 'Analytics > Reports > Billing > Client invoice aging',
    required: ['client', 'current', 'past30', 'past60', 'past61'], optional: ['clinician', 'totalBalance'], signature: ['past30', 'past60', 'past61'],
    tip: 'Optional. Shows how long unpaid invoices have been waiting.'
  },
  income: {
    name: 'Income', where: 'Analytics > Reports > Income > Income',
    required: ['month', 'clientPayments', 'insurancePayments'], optional: ['gross', 'cardFees', 'net'], signature: ['clientPayments', 'insurancePayments'],
    tip: 'Set the date range to the last 12 months.'
  },
  clientDetails: {
    name: 'Client details', where: 'Analytics > Reports > Clients & appointments > Client details',
    required: ['client', 'clientStatus'], optional: ['clinician', 'dateAdded', 'nextAppt', 'lastAppt', 'clientType', 'primaryInsurance'], signature: ['dateAdded', 'nextAppt', 'clientType'],
    tip: 'Select every client status before exporting.'
  },
  clientDemographics: {
    name: 'Client demographics', where: 'Analytics > Reports > Clients & appointments > Client demographics',
    required: ['client'], optional: ['age', 'dateOfBirth', 'sex', 'genderIdentity', 'race', 'language', 'city'], signature: ['dateOfBirth', 'genderIdentity', 'race', 'age'],
    tip: 'Optional, on Essential and Plus. Adds the age and other mix of the clients you served, as counts only.'
  }
};

export const CORE_REPORTS = ['attendance', 'outstandingBalances', 'income'];

const ALIAS_INDEX = (() => {
  const all = new Set();
  for (const c of Object.values(CONCEPTS)) for (const a of c.aliases) all.add(a);
  return all;
})();

// Header names in the file, made unique: a second "Paid" becomes "paid 2".
export function uniqueHeaders(row) {
  const seen = {};
  return row.map(h => {
    const n = normHeader(h);
    if (!n) return '';
    seen[n] = (seen[n] || 0) + 1;
    return seen[n] > 1 ? `${n} ${seen[n]}` : n;
  });
}

// SimplePractice may put a title or date-range line above the column names.
// The header row is the row near the top with the most recognized column names.
export function findHeaderRow(rows) {
  let best = -1, bestScore = 0;
  const limit = Math.min(rows.length, 15);
  for (let i = 0; i < limit; i++) {
    const cells = uniqueHeaders(rows[i] || []);
    let score = 0;
    for (const c of cells) if (c && ALIAS_INDEX.has(c)) score++;
    if (score > bestScore) { best = i; bestScore = score; }
  }
  if (bestScore >= 2) return best;
  // Fall back to the first row with at least two filled cells, so column matching can still help.
  for (let i = 0; i < limit; i++) if ((rows[i] || []).filter(v => !isBlank(v)).length >= 2) return i;
  return -1;
}

function matchConcepts(headers, conceptIds) {
  const map = {};
  const used = new Set();
  for (const id of conceptIds) {
    const aliases = CONCEPTS[id].aliases;
    for (const a of aliases) {
      const idx = headers.findIndex((h, i) => h === a && !used.has(i));
      if (idx >= 0) { map[id] = idx; used.add(idx); break; }
    }
  }
  return map;
}

function sampleValues(rows, headerIdx, col, n = 40) {
  const out = [];
  for (let i = headerIdx + 1; i < rows.length && out.length < n; i++) {
    const v = (rows[i] || [])[col];
    if (!isBlank(v)) out.push(v);
  }
  return out;
}

function shareParsing(values, fn) {
  if (!values.length) return 1; // no rows to check: trust the header
  return values.filter(v => fn(v) !== null).length / values.length;
}

// Look at a parsed table and decide which report it is.
// Returns { type, headerIdx, headers, map, missing, confidence } or { type: null }.
export function detectReport(rows) {
  const headerIdx = findHeaderRow(rows);
  if (headerIdx < 0) return { type: null, reason: 'no-headers' };
  const headers = uniqueHeaders(rows[headerIdx]);
  const candidates = [];
  for (const [type, def] of Object.entries(REPORTS)) {
    const map = matchConcepts(headers, [...def.required, ...def.optional]);
    // Status columns must hold the kind of status this report uses.
    if (type === 'attendance' && map.status !== undefined) {
      if (shareParsing(sampleValues(rows, headerIdx, map.status), parseStatus) < 0.5) delete map.status;
    }
    if (type === 'clientDetails' && map.clientStatus !== undefined) {
      if (shareParsing(sampleValues(rows, headerIdx, map.clientStatus), parseClientStatus) < 0.5) delete map.clientStatus;
    }
    if (type === 'income' && map.client !== undefined) continue; // the Income report has no client column
    const sig = def.signature.filter(c => map[c] !== undefined).length;
    if (!sig) continue;
    const req = def.required.filter(c => map[c] !== undefined).length;
    const missing = def.required.filter(c => map[c] === undefined);
    candidates.push({ type, map, missing, score: req / def.required.length + sig * 0.5 + (missing.length === 0 ? 1 : 0) });
  }
  if (!candidates.length) return { type: null, reason: 'unknown', headerIdx, headers: rows[headerIdx].map(cleanText) };
  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0];
  return { type: best.type, headerIdx, headers: rows[headerIdx].map(cleanText), map: best.map, missing: best.missing };
}

// When we know which report it is but some column names did not match,
// list the file's columns so the clinician can pick.
export function mappingFor(rows, headerIdx, type) {
  const headers = uniqueHeaders(rows[headerIdx]);
  const def = REPORTS[type];
  const map = matchConcepts(headers, [...def.required, ...def.optional]);
  return { type, headerIdx, headers: rows[headerIdx].map(cleanText), map, missing: def.required.filter(c => map[c] === undefined) };
}

const TOTAL_RE = /^(grand )?totals?:?$|^report total/i;

// Read the rows of a recognized report into clean records.
// Returns { records, skipped: { reason: count }, rowsRead }.
export function extractRecords(rows, det) {
  const { type, headerIdx, map } = det;
  const records = [];
  const skipped = {};
  const skip = r => { skipped[r] = (skipped[r] || 0) + 1; };
  let rowsRead = 0;
  const get = (row, id) => (map[id] === undefined ? undefined : row[map[id]]);
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i] || [];
    if (row.every(isBlank)) { skip('blank rows'); continue; }
    rowsRead++;
    if (row.slice(0, 3).some(v => TOTAL_RE.test(cleanText(v))) || (map.client !== undefined && TOTAL_RE.test(cleanText(row[map.client])))) { skip('totals rows'); continue; }
    // A header row repeated mid-file (some exports repeat headers per page)
    if (uniqueHeaders(row).join('|') === uniqueHeaders(rows[headerIdx]).join('|')) { skip('repeated header rows'); continue; }
    const client = cleanText(get(row, 'client'));
    const clinician = cleanText(get(row, 'clinician')) || null;
    if (type === 'attendance') {
      if (/^group appt/i.test(client)) { skip('group appointment summary rows'); continue; }
      const dt = parseDateTime(get(row, 'date'));
      const status = parseStatus(get(row, 'status'));
      if (!client) { skip('rows with no client'); continue; }
      if (!dt) { skip('rows with a date we could not read'); continue; }
      if (!status) { skip('rows with an unknown status'); continue; }
      let time = dt.time;
      if (map.time !== undefined) { const t = parseDateTime('2000-01-01 ' + cleanText(get(row, 'time'))); if (t && t.time !== null) time = t.time; else if (typeof get(row, 'time') === 'number' && get(row, 'time') < 1) time = Math.round(get(row, 'time') * 1440); }
      records.push({ client, clinician, date: dt.date, time, status, location: cleanText(get(row, 'location')) || null });
    } else if (type === 'appointmentStatus') {
      const dt = parseDateTime(get(row, 'date'));
      const fee = parseMoney(get(row, 'fee'));
      if (!client) { skip('rows with no client'); continue; }
      if (!dt) { skip('rows with a date we could not read'); continue; }
      if (fee === null) { skip('rows with no fee'); continue; }
      const insCharge = parseMoney(get(row, 'insuranceCharge'));
      const insPaid = parseMoney(get(row, 'insurancePaidAppt'));
      records.push({
        client, clinician, date: dt.date, fee,
        serviceCode: cleanText(get(row, 'serviceCode')) || null,
        insurance: (insCharge !== null && insCharge > 0) || (insPaid !== null && insPaid > 0),
        insurancePaid: insPaid !== null && insPaid > 0 ? insPaid : 0,
        insuranceUnpaid: Math.max(parseMoney(get(row, 'insuranceUnpaidAppt')) || 0, 0)
      });
    } else if (type === 'outstandingBalances') {
      if (!client) { skip('rows with no client'); continue; }
      const rec = {
        client, clinician,
        uninvoiced: parseMoney(get(row, 'uninvoiced')) || 0,
        invoiced: parseMoney(get(row, 'invoiced')) || 0,
        clientPaid: parseMoney(get(row, 'clientPaid')) || 0,
        clientBalance: parseMoney(get(row, 'clientBalance')) || 0,
        insuranceBalance: map.insuranceBalance === undefined ? null : (parseMoney(get(row, 'insuranceBalance')) || 0)
      };
      records.push(rec);
    } else if (type === 'clientAging') {
      if (!client) { skip('rows with no client'); continue; }
      const current = parseMoney(get(row, 'current')) || 0, past30 = parseMoney(get(row, 'past30')) || 0;
      const past60 = parseMoney(get(row, 'past60')) || 0, past61 = parseMoney(get(row, 'past61')) || 0;
      const total = map.totalBalance === undefined ? current + past30 + past60 + past61 : (parseMoney(get(row, 'totalBalance')) ?? current + past30 + past60 + past61);
      records.push({ client, clinician, current, past30, past60, past61, total });
    } else if (type === 'income') {
      const month = parseMonth(get(row, 'month'));
      if (!month) { skip('rows with a month we could not read'); continue; }
      const cp = parseMoney(get(row, 'clientPayments')) || 0, ip = parseMoney(get(row, 'insurancePayments')) || 0;
      const gross = parseMoney(get(row, 'gross')) ?? (cp + ip);
      const cardFees = Math.abs(parseMoney(get(row, 'cardFees')) || 0);
      const net = parseMoney(get(row, 'net')) ?? (gross - cardFees);
      records.push({ month, clientPayments: cp, insurancePayments: ip, gross, cardFees, net });
    } else if (type === 'clientDemographics') {
      // Only the fields used for practice-level counts are kept. Contact, relationship, employment
      // and ZIP are never read.
      if (!client) { skip('rows with no client'); continue; }
      const dob = parseDateTime(get(row, 'dateOfBirth'));
      const ageRaw = get(row, 'age');
      const ageNum = typeof ageRaw === 'number' ? ageRaw : (/^\s*\d{1,3}\s*$/.test(String(ageRaw ?? '')) ? Number(String(ageRaw).trim()) : null);
      const txt = id => { const v = cleanText(get(row, id)); return v && v !== '--' ? v : null; };
      records.push({ client, dob: dob ? dob.date : null, age: ageNum, sex: txt('sex'), gender: txt('genderIdentity'), race: txt('race'), language: txt('language'), city: txt('city') });
    } else if (type === 'clientDetails') {
      if (!client) { skip('rows with no client'); continue; }
      const status = parseClientStatus(get(row, 'clientStatus'));
      if (!status) { skip('rows with an unknown client status'); continue; }
      const added = parseDateTime(get(row, 'dateAdded'));
      const next = parseDateTime(get(row, 'nextAppt'));
      const last = parseDateTime(get(row, 'lastAppt'));
      records.push({ client, clinician, status, dateAdded: added ? added.date : null, nextAppt: next ? next.date : null, lastAppt: last ? last.date : null, hasNextColumn: map.nextAppt !== undefined, payer: cleanText(get(row, 'primaryInsurance')) || null });
    }
  }
  return { records, skipped, rowsRead };
}

// When no column names match, look at the values: a column of appointment statuses
// next to a column of dates is almost certainly an Attendance report.
// Returns 'attendance' or null. The clinician still confirms the guess.
export function guessReport(rows, headerIdx) {
  const width = Math.max(...rows.slice(headerIdx, headerIdx + 20).map(r => (r || []).length));
  let statusCol = false, dateCol = false;
  for (let c = 0; c < width; c++) {
    const vals = sampleValues(rows, headerIdx, c);
    if (vals.length < 3) continue;
    if (shareParsing(vals, parseStatus) >= 0.6) statusCol = true;
    else if (shareParsing(vals, v => parseDateTime(v)) >= 0.6) dateCol = true;
  }
  return statusCol && dateCol ? 'attendance' : null;
}
