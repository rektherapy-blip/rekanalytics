// Every insight must match the answer key (computed separately in tools/answer_keys.py)
// for every test scenario, in both CSV and Excel form.
import test from 'node:test';
import { loadScenario, answerKey, close, metrics } from './helpers.mjs';

const SETTINGS = { fee: 150, target: 25, lateFee: 75 };

function checkStopped(got, exp, label) {
  for (const f of ['count', 'avgSessions', 'median', 'avgWeeks', 'early', 'earlyShare']) close(got[f], exp[f], `${label} ${f}`);
  if (got.buckets.map(b => b.count).join(',') !== exp.buckets.join(',')) throw new Error(`${label}: buckets differ`);
}

function checkPeople(got, exp, label) {
  close(got.served, exp.served, `${label} served`);
  close(got.newClients, exp.newClients, `${label} new clients`);
  const q = Object.fromEntries(got.byQuarter.map(x => [x.quarter, x.clients]));
  if (JSON.stringify(q) !== JSON.stringify(exp.byQuarter)) throw new Error(`${label}: quarters differ`);
  for (const f of ['age', 'gender', 'race', 'language', 'city']) {
    if (!(f in exp)) { if (got.demographics) throw new Error(`${label}: unexpected demographics`); continue; }
    const rows = got.demographics[f].rows;
    const g = Object.fromEntries(rows.map(r => [r.label, { count: r.count, pdfHidden: r.pdfHidden }]));
    if (Object.keys(g).sort().join('|') !== Object.keys(exp[f]).sort().join('|')) throw new Error(`${label} ${f}: groups differ: ${Object.keys(g)} vs ${Object.keys(exp[f])}`);
    for (const [name, e] of Object.entries(exp[f])) {
      close(g[name].count, e.count, `${label} ${f} ${name}`);
      if (g[name].pdfHidden !== e.pdfHidden) throw new Error(`${label} ${f} ${name}: PDF hiding differs`);
      if (rows.find(r => r.label === name).small !== (e.count < 5)) throw new Error(`${label} ${f} ${name}: small flag wrong`);
    }
  }
}

function check(m, k, label) {
  const a = m.attendance;
  for (const s of ['show', 'noshow', 'late', 'canceled', 'clinician', 'total']) close(a.counts[s], k.counts[s], `${label} count ${s}`);
  close(a.missedRate, k.missedRate, `${label} missed rate`);
  close(a.overallRate, k.overallRate, `${label} overall rate`);
  close(a.noShowRate, k.noShowRate, `${label} no-show rate`);
  close(a.lostIncome, k.lostIncome, `${label} lost income`);
  close(a.clinicianCanceledValue, k.clinicianCanceledValue, `${label} clinician canceled value`);
  if (k.topDay) { close(a.topDay.day, k.topDay.day, `${label} top day`); close(a.topDay.missed, k.topDay.missed, `${label} top day missed`); close(a.topDay.share, k.topDay.share, `${label} top day share`); }
  else if (a.topDay) throw new Error(`${label}: unexpected top day`);
  close(a.repeat.count, k.repeat.count, `${label} repeat count`);
  close(a.repeat.missed, k.repeat.missed, `${label} repeat missed`);
  close(a.repeat.lost, k.repeat.lost, `${label} repeat lost`);
  const shows = Object.fromEntries(a.byMonth.map(r => [r.month, r.show]).filter(([, n]) => n > 0));
  if (JSON.stringify(shows) !== JSON.stringify(k.showsByMonth)) throw new Error(`${label}: shows by month differ`);
  if ('topSlot' in k) {
    if (!a.hasTimes) throw new Error(`${label}: times not found`);
    close(a.topSlot.day, k.topSlot.day, `${label} slot day`); close(a.topSlot.part, k.topSlot.part, `${label} slot part`); close(a.topSlot.missed, k.topSlot.missed, `${label} slot missed`);
  }
  for (const f of ['showsPerWeek', 'targetWeekly', 'openPerWeek', 'openIncomePerMonth', 'fillRate']) close(m.capacity[f], k.capacity[f], `${label} capacity ${f}`);
  const c = m.caseload;
  for (const f of ['newClients', 'dropEligible', 'dropped', 'dropoffRate', 'retEligible', 'retained', 'retentionRate', 'activeClients']) close(c[f], k.caseload[f], `${label} caseload ${f}`);
  close(c.quiet.count, k.caseload.quietCount, `${label} quiet count`);
  close(c.quiet.monthlyValue, k.caseload.quietMonthlyValue, `${label} quiet value`);
  checkStopped(c.stopped, k.caseload.stopped, `${label} stopped`);
  checkPeople(m.people, k.people, `${label} people`);
  if (k.payers) {
    const got = Object.fromEntries(m.money.payers.list.map(p => [p.payer, p]));
    if (Object.keys(got).sort().join('|') !== Object.keys(k.payers).sort().join('|')) throw new Error(`${label}: payers differ`);
    for (const [name, e] of Object.entries(k.payers)) for (const f of ['paidSessions', 'paid', 'unpaid', 'avgPaid']) close(got[name][f], e[f], `${label} payer ${name} ${f}`);
  } else if (m.money.payers) throw new Error(`${label}: unexpected payers`);
  if (m.has.income) for (const f of ['gross', 'client', 'insurance', 'cardFees', 'net', 'monthCount', 'trend', 'projection3', 'partialMonth', 'grossPerSession']) {
    if (f in k.income) close(m.money.income[f], k.income[f], `${label} income ${f}`);
  }
  if (m.has.appointmentStatus) { close(m.money.fees.count, k.fees.count, `${label} fee count`); close(m.money.fees.avgFee, k.fees.avgFee, `${label} avg fee`); }
  if (m.has.outstandingBalances) for (const f of ['clientOwed', 'owingClients', 'unbilled', 'unbilledClients', 'credits', 'insuranceOwed']) close(m.collections[f], k.collections[f], `${label} collections ${f}`);
  if (m.has.clientAging) for (const f of ['past61', 'pastDue', 'chaseCount', 'total']) close(m.collections.aging[f], k.aging[f], `${label} aging ${f}`);
  if (k.byClinician && !m.clinician) {
    for (const row of m.byClinician) {
      const e = k.byClinician[row.name];
      for (const f of ['shows', 'missedRate', 'lost', 'activeClients', 'retEligible', 'retained', 'retentionRate']) close(row[f], e[f], `${label} ${row.name} ${f}`);
      checkStopped(row.stopped, e.stopped, `${label} ${row.name} stopped`);
    }
  }
}

const SCENARIOS = [
  ['solo-12-months', ['csv', 'xlsx']],
  ['group-6-clinicians', ['csv', 'xlsx']],
  ['new-practice-2-months', ['csv', 'xlsx']],
  ['messy-export', ['csv']],
  ['demo-solo', ['csv']],
  ['demo-group', ['csv']],
  ['large-50000-rows', ['csv']]
];

for (const [name, exts] of SCENARIOS) {
  for (const ext of exts) {
    test(`${name} (${ext}) matches the answer key`, async () => {
      const { data } = await loadScenario(name, ext);
      const key = answerKey(name);
      for (const [rk, k] of Object.entries(key.keys)) {
        const [range, clinician] = rk.split('|');
        const m = metrics.computeAll(data, { range, clinician: clinician || null, settings: SETTINGS });
        check(m, k, `${name}.${ext} [${rk}]`);
      }
    });
  }
}

test('a 2-month practice shows "not enough data" for drop-off and retention', async () => {
  const { data } = await loadScenario('new-practice-2-months', 'csv');
  const m = metrics.computeAll(data, { range: 'all', settings: SETTINGS });
  if (m.caseload.retentionRate !== null) throw new Error('retention should need more data');
  if (m.money.income.trend !== null) throw new Error('trend should need 6 months');
});
