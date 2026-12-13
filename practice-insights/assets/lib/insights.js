// Practice Insights: turning numbers into plain-English findings, cards and ideas.
// Ideas are business suggestions only (scheduling, billing, policies, marketing), never clinical advice.

import { WEEKDAYS } from './values.js';

const PARTS = ['mornings', 'afternoons', 'evenings'];

export function fmtMoney(n, { estimate = false } = {}) {
  if (n === null || n === undefined || !Number.isFinite(n)) return '–';
  const v = estimate && Math.abs(n) >= 1000 ? Math.round(n / 10) * 10 : Math.round(n);
  return (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US');
}
export function fmtCents(n) { return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
export function fmtPct(r, digits = 0) { if (r === null || r === undefined || !Number.isFinite(r)) return '–'; const p = r * 100; return (digits ? p.toFixed(digits) : String(Math.round(p))) + '%'; }
export function fmtNum(n, digits = 0) { if (n === null || n === undefined || !Number.isFinite(n)) return '–'; return n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }); }
export function fmtMonth(ym, short = false) { const [y, m] = ym.split('-').map(Number); const d = new Date(Date.UTC(y, m - 1, 1)); if (!short) return d.toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }); return d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }) + " '" + String(y).slice(2); }
export function fmtDate(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); }
const plural = (n, one, many) => `${fmtNum(n)} ${n === 1 ? one : (many || one + 's')}`;

// The month of the latest appointment, when the file stops well before that month ends.
function partialMonthOf(m) {
  const a = m.window && m.window.anchor;
  if (!a) return null;
  const [y, mo, d] = a.split('-').map(Number);
  const dim = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  return d < dim - 2 ? a.slice(0, 7) : null;
}

export function rangeLabel(m) {
  const w = m.window;
  if (!w.anchor) return 'your data';
  if (m.range === '30') return 'the last 30 days';
  if (m.range === '90') return 'the last 90 days';
  if (m.range === '365') return w.dataDays < 365 ? `all ${fmtNum(Math.round(w.days / 30.4))} months of your data` : 'the last 12 months';
  return `all your data (${fmtDate(w.start)} to ${fmtDate(w.anchor)})`;
}

export const REPORT_HELP = {
  attendance: 'the Attendance report',
  outstandingBalances: 'the Outstanding balances report',
  clientAging: 'the Client invoice aging report',
  income: 'the Income report',
  clientDetails: 'the Client details report',
  appointmentStatus: 'the Appointment status report',
  clientDemographics: 'the Client demographics report'
};

function needs(report, what) {
  return { empty: `Add ${REPORT_HELP[report]} to see ${what}.`, needs: report };
}

// ---------------------------------------------------------------- Attendance

function attendanceCards(m) {
  const a = m.attendance, s = m.settings, R = rangeLabel(m);
  const cards = [];
  if (!m.has.attendance) return [{ id: 'att-none', title: 'Attendance', ...needs('attendance', 'no-shows, late cancels and what they cost') }];
  if (a.counts.total < 10) {
    return [{ id: 'att-few', title: 'Attendance', empty: `There are only ${plural(a.counts.total, 'appointment')} in ${R}. Choose a longer date range to see patterns.` }];
  }
  const net = Math.max(s.fee - s.lateFee, 0);
  cards.push({
    id: 'att-lost', title: 'Income lost to no-shows and late cancels', estimate: true, value: fmtMoney(a.lostIncome, { estimate: true }),
    sub: `${plural(a.missed, 'session')} in ${R}`,
    meaning: a.missed
      ? `${plural(a.missed, 'session')} ended as a no-show or late cancel in ${R}. At your $${s.fee} fee, after the $${s.lateFee} late-cancel fee, that is about ${fmtMoney(a.lostIncome, { estimate: true })} you did not earn.`
      : `No one missed a session or canceled late in ${R}. That is unusual and worth celebrating.`,
    how: `Number of no-shows plus late cancels, times your session fee ($${s.fee}) minus your late-cancel fee ($${s.lateFee}): ${fmtNum(a.missed)} × $${net}. Both amounts are in Settings. If you don't always collect the late-cancel fee, the real loss is higher. Canceled sessions with enough notice are not counted, since you can usually fill those times.`,
    ideas: [
      'Send reminders 48 hours and 24 hours ahead. SimplePractice can send text and email reminders automatically.',
      'Keep a card on file and charge your late-cancel fee every time, so the policy is fair and predictable.',
      'Go over your cancellation policy at the first session and have clients sign it.',
      'Keep a short list of clients who want an earlier time, and offer them late openings.'
    ],
    story: a.missed ? { weight: a.lostIncome, text: `You lost an estimated ${fmtMoney(a.lostIncome, { estimate: true })} to no-shows and late cancels in ${R}.` } : null
  });

  if (a.topDay && a.missed >= 5) {
    const t = a.topDay, slot = a.topSlot;
    const useSlot = slot && slot.missed >= 3 && slot.share >= 0.15;
    const where = useSlot ? `${WEEKDAYS[slot.day]} ${PARTS[slot.part]}` : `${WEEKDAYS[t.day]}s`;
    const share = useSlot ? slot.share : t.share;
    const missedThere = useSlot ? slot.missed : t.missed;
    const lostThere = useSlot ? slot.lost : t.lost;
    const fraction = share >= 0.45 ? 'almost half' : share >= 0.3 ? 'about a third' : share >= 0.23 ? 'about a quarter' : `${fmtPct(share)}`;
    cards.push({
      id: 'att-hotspot', title: 'When sessions get missed', value: where, sub: `${fmtPct(share)} of missed sessions`, estimate: true,
      meaning: `${where} account for ${fraction} of your no-shows and late cancels (${fmtNum(missedThere)} of ${fmtNum(a.missed)}), about ${fmtMoney(lostThere, { estimate: true })}. On ${WEEKDAYS[t.day]}s, ${fmtPct(t.rate)} of scheduled sessions were missed, compared with ${fmtPct(a.missedRate)} overall.`,
      how: `We counted no-shows and late cancels by the day of the week of the appointment${useSlot ? ', and by time of day (morning before noon, afternoon noon to 5 PM, evening after 5 PM)' : ''}. Each day's rate is its missed sessions divided by all sessions scheduled that day.${a.hasTimes ? '' : ' Your Attendance report has no appointment times, so we can show days but not times of day.'}`,
      chart: { type: 'bars', label: 'No-shows and late cancels by day of the week', format: 'num', valueLabel: 'Missed sessions',
        data: a.byWeekday.map((w, i) => ({ label: WEEKDAYS[i].slice(0, 3), long: WEEKDAYS[i], value: w.missed, scheduled: w.scheduled, note: `${fmtPct(w.rate || 0)} of ${fmtNum(w.scheduled)} scheduled`, highlight: i === t.day })).filter(d => d.scheduled > 0) },
      ideas: [
        `Send reminders for ${where} a day earlier than usual, or add a same-day reminder.`,
        `When you set up recurring times with new clients, offer ${where} only to clients who say it suits them well.`,
        `If one regular time keeps going unused, try moving it to a day that fills more reliably.`
      ],
      story: share >= 0.22 ? { weight: lostThere * 0.9, text: `${where} account for ${fraction} of your missed sessions, about ${fmtMoney(lostThere, { estimate: true })}.` } : null
    });
  }

  if (a.repeat) {
    const r = a.repeat;
    cards.push({
      id: 'att-repeat', title: 'Clients who miss more than once', value: plural(r.count, 'client'), sub: 'in the last 90 days', estimate: true,
      meaning: r.count
        ? `${plural(r.count, 'client')} missed 2 or more sessions in the last 90 days, ${fmtNum(r.missed)} sessions between them, about ${fmtMoney(r.lost, { estimate: true })}.${r.share ? ` That is ${fmtPct(r.share)} of all missed sessions in that time.` : ''}`
        : 'No client missed more than one session in the last 90 days.',
      how: 'Clients with 2 or more no-shows or late cancels in the 90 days up to the latest appointment in your file. This always looks at the last 90 days, whatever date range you pick.',
      list: r.clients.slice(0, 8).map(x => ({ name: x.client, value: `${x.missed} missed` })),
      listLabel: 'Clients with repeat no-shows or late cancels',
      ideas: [
        'Ask whether a different day or time would be easier to keep. Often the time slot is the problem.',
        'Remind them of your cancellation policy and the fee, kindly and in writing.',
        'Ask clients with repeat late cancels to keep a card on file.'
      ],
      story: r.count >= 2 ? { weight: r.lost * 0.6, text: `${plural(r.count, 'client')} account for ${fmtNum(r.missed)} missed sessions in the last 90 days.` } : null
    });
  }

  if (a.byMonth.length >= 2) {
    cards.push({
      id: 'att-month', title: 'Attendance by month', value: fmtPct(a.missedRate, 1), sub: 'missed (no-shows and late cancels)',
      meaning: `In ${R}, ${fmtPct(a.missedRate, 1)} of scheduled sessions were no-shows or late cancels${a.missedRate !== null && a.missedRate < 0.1 ? ', under the 10% many practice coaches aim for' : a.missedRate !== null ? '. Many practice coaches aim for under 10%' : ''}. Counting regular cancels and sessions you canceled, ${fmtPct(a.overallRate, 1)} of sessions didn't happen.`,
      how: 'We use SimplePractice\'s own definition, so you can compare with its Insights tab: each status divided by all sessions scheduled in the period. "Missed" means no-shows plus late cancels. Each month is counted by the appointment date.',
      chart: { type: 'stacked', label: 'Sessions by month and outcome',
        keys: [['show', 'Showed'], ['noshow', 'No-show'], ['late', 'Late cancel'], ['canceled', 'Canceled'], ['clinician', 'You canceled']],
        data: a.byMonth.map(r => ({ label: fmtMonth(r.month, true), long: fmtMonth(r.month) + (r.month === partialMonthOf(m) ? ' (so far)' : ''), values: { show: r.show, noshow: r.noshow, late: r.late, canceled: r.canceled, clinician: r.clinician }, note: `${fmtPct(r.missedRate)} missed` })) },
      table: { head: ['Month', 'Showed', 'No-show', 'Late cancel', 'Canceled', 'You canceled', 'Missed rate'],
        rows: a.byMonth.map(r => [fmtMonth(r.month), r.show, r.noshow, r.late, r.canceled, r.clinician, fmtPct(r.missedRate, 1)]) },
      ideas: ['Watch for months that jump. Holidays and school breaks often bring more late cancels, so send extra reminders then.']
    });
  }

  if (a.counts.clinician > 0) {
    cards.push({
      id: 'att-clin', title: 'Sessions you canceled', value: plural(a.counts.clinician, 'session'), sub: `about ${fmtMoney(a.clinicianCanceledValue, { estimate: true })} of work`, estimate: true,
      meaning: `${plural(a.counts.clinician, 'session')} in ${R} were canceled by ${m.clinicians.length > 1 && !m.clinician ? 'your clinicians' : 'you'}. At $${s.fee} each, that is about ${fmtMoney(a.clinicianCanceledValue, { estimate: true })} of sessions that didn't happen.`,
      how: `Appointments marked "Clinician canceled", times your session fee ($${s.fee}).`,
      ideas: ['Block time off on your calendar early so clients book around it.', 'When you need to cancel, offer a make-up time in the same week.']
    });
  }
  return cards;
}

// ---------------------------------------------------------------- Money

function moneyCards(m) {
  const cards = [], s = m.settings, R = rangeLabel(m);
  const inc = m.money.income;
  if (inc) {
    const months = inc.months;
    if (inc.trend !== null) {
      const up = inc.trend >= 0;
      cards.push({
        id: 'money-trend', title: 'Income in your last 3 full months', value: fmtMoney(inc.last3), sub: `${up ? 'up' : 'down'} ${fmtPct(Math.abs(inc.trend))} from the 3 months before`,
        meaning: `You collected ${fmtMoney(inc.last3)} in your last 3 full months, ${up ? 'up' : 'down'} ${fmtPct(Math.abs(inc.trend))} from ${fmtMoney(inc.prev3)} in the 3 months before.${!up && m.has.attendance ? ' Check the Attendance and Caseload tabs: missed sessions and open slots are the usual reasons.' : ''}`,
        how: `Gross income (client payments plus insurance payments) from your Income report, by month. ${inc.partialMonth ? `${fmtMonth(inc.partialMonth)} is left out of this comparison because your files stop partway through it.` : ''} Income is counted when money arrives, so insurance payments can land a month or more after the session.`,
        chart: { type: 'bars', label: 'Income by month', format: 'money', valueLabel: 'Income', data: months.map(r => ({ label: fmtMonth(r.month, true), long: fmtMonth(r.month), value: r.gross, note: r.month === inc.partialMonth ? 'partial month' : '' , muted: r.month === inc.partialMonth })) },
        ideas: up ? ['Note what changed in your best months (more new clients, fewer cancels) and keep doing it.'] : ['Compare your session count month by month with the Attendance tab to see whether fewer sessions or lower fees explain the drop.', 'Review your fee. Many practices raise fees once a year for new clients.'],
        story: { weight: Math.abs(inc.last3 - inc.prev3), text: `Your income over the last 3 full months was ${fmtMoney(inc.last3)}, ${up ? 'up' : 'down'} ${fmtPct(Math.abs(inc.trend))} from the 3 months before.` }
      });
    } else {
      cards.push({
        id: 'money-avg', title: 'Income per month', value: fmtMoney(inc.avgMonthly), sub: `average over ${plural(inc.monthCount, 'month')}`,
        meaning: `You collected ${fmtMoney(inc.gross)} over ${plural(inc.monthCount, 'month')}. We need at least 6 full months to show whether income is going up or down.`,
        how: 'Gross income (client payments plus insurance payments) from your Income report, divided by the number of months.',
        chart: months.length ? { type: 'bars', label: 'Income by month', format: 'money', valueLabel: 'Income', data: months.map(r => ({ label: fmtMonth(r.month, true), long: fmtMonth(r.month), value: r.gross })) } : null
      });
    }
    if (inc.grossPerSession) {
      cards.push({
        id: 'money-per-session', title: 'What you take home per session', value: fmtMoney(inc.netPerSession), sub: 'after card fees, per completed session',
        meaning: `For each session that happened in ${R}, you collected about ${fmtMoney(inc.grossPerSession)} and kept ${fmtMoney(inc.netPerSession)} after card fees.${inc.netPerSession < s.fee * 0.9 ? ` That is less than your $${s.fee} fee, usually because of insurance rates, unpaid balances or payments still on their way.` : ''}`,
        how: `Income in the months covered (${fmtMoney(inc.gross)}, or ${fmtMoney(inc.net)} after card fees) divided by completed sessions in the same months (${fmtNum(inc.showsInMonths)}). It's approximate: money for a session can arrive in a later month.`,
        ideas: ['Compare this with what each insurer pays. If one pays far less, decide whether to keep taking new clients with that plan.', 'If balances are building up, see the Collections tab.'],
        story: { weight: 1, text: `You keep about ${fmtMoney(inc.netPerSession)} per completed session after card fees.` }
      });
    }
    const split = inc.client + inc.insurance;
    if (split > 0) {
      cards.push({
        id: 'money-mix', title: 'Where your money comes from', value: `${fmtPct(1 - inc.insuranceShare)} clients`, sub: `${fmtPct(inc.insuranceShare)} insurance`,
        meaning: `In ${R}, ${fmtMoney(inc.client)} came from clients and ${fmtMoney(inc.insurance)} from insurance. Card fees took ${fmtMoney(inc.cardFees)}${inc.cardFeeShare ? `, ${fmtPct(inc.cardFeeShare, 1)} of client payments` : ''}.`,
        how: 'Client payments, insurance payments and credit card fees from your Income report, for the months in the date range. The Income report is monthly, so whole months are included.',
        chart: { type: 'split', label: 'Client and insurance payments', data: [{ label: 'Clients', value: inc.client }, { label: 'Insurance', value: inc.insurance }] },
        ideas: inc.cardFeeShare && inc.cardFeeShare > 0.025 ? ['Card fees are a real cost. Build them into your fee when you next review it.'] : ['If most of your income comes from one insurer, consider how a rate change there would affect you.']
      });
    }
    const py = m.money.payers;
    if (py && py.rated.length) {
      const r = py.rated.slice().sort((a, b) => b.avgPaid - a.avgPaid);
      const hi = r[0], lo = r[r.length - 1], gap = hi.avgPaid - lo.avgPaid;
      const owed = py.unpaid > 0 ? ` ${fmtMoney(py.unpaid)} from ${plural(py.unpaidSessions, 'session')} hasn't been paid yet${py.list[0] ? `, most of it from ${py.list.slice().sort((a, b) => b.unpaid - a.unpaid)[0].payer}` : ''}.` : '';
      cards.push({
        id: 'money-payers', title: 'What each insurance company pays',
        value: fmtCents(py.avgPaid), sub: 'average insurance payment per session',
        meaning: (r.length >= 2
          ? `${hi.payer} paid the most per session (${fmtCents(hi.avgPaid)} on average) and ${lo.payer} the least (${fmtCents(lo.avgPaid)}), a difference of ${fmtCents(gap)} a session.`
          : `${hi.payer} paid ${fmtCents(hi.avgPaid)} per session on average.`) +
          ` Insurance paid ${fmtMoney(py.paid)} for ${plural(py.paidSessions, 'session')} in ${R}.` + owed,
        how: 'The insurance Paid column of your Appointment status report (turn on "Include insurance"), grouped by each client\'s Primary insurance from your Client details report. The average counts only sessions insurance has paid. Companies with fewer than 5 paid sessions are listed but not compared. The "hasn\'t been paid yet" figure is the insurance Unpaid column.',
        chart: { type: 'hbars', label: 'Average insurance payment per session, by company', format: 'money', valueLabel: 'Average per session', data: r.map(x => ({ label: x.payer, value: x.avgPaid, highlight: r.length >= 2 && x === lo })) },
        ideas: ['Compare each company\'s rate with your full fee. If one pays far less, you can decide whether to keep taking new clients with that plan.', 'Rates can sometimes be negotiated, especially after a year or more in network. Ask the company\'s provider relations team.', 'If one company has a lot waiting to be paid, check that its claims go out with the right codes and member details.'],
        story: r.length >= 2 && gap / hi.avgPaid >= 0.15 ? { weight: gap * lo.paidSessions, text: `${lo.payer} pays about ${fmtMoney(gap)} less per session than ${hi.payer}.` } : null
      });
    }
    if (inc.projection3) {
      cards.push({
        id: 'money-forecast', title: 'If the last 3 months continue', value: fmtMoney(inc.projection3, { estimate: true }), sub: 'over the next 3 months', estimate: true,
        meaning: `If the next 3 months look like the last 3, you can expect about ${fmtMoney(inc.projection3, { estimate: true })} (${fmtMoney(inc.projection3 / 3, { estimate: true })} a month). This is a simple estimate, not a promise.`,
        how: 'The total from your last 3 full months, carried forward. It does not know about vacations, new clients or fee changes.',
        ideas: ['Plan taxes and time off against the monthly figure.']
      });
    }
  } else if (m.has.attendance) {
    cards.push({
      id: 'money-est', title: 'Estimated income from sessions', value: fmtMoney(m.money.estimatedIncome, { estimate: true }), sub: `${plural(m.attendance.counts.show, 'completed session')} in ${R}`, estimate: true,
      meaning: `Your Attendance report shows ${plural(m.attendance.counts.show, 'completed session')} in ${R}. At $${s.fee} each, that is about ${fmtMoney(m.money.estimatedIncome, { estimate: true })}. Add the Income report to see what you actually collected.`,
      how: `Completed sessions times your session fee from Settings ($${s.fee}).`,
      needs: 'income'
    });
  }
  const fees = m.money.fees;
  if (fees) {
    cards.push({
      id: 'money-fees', title: 'Your fees by service', value: fmtCents(fees.avgFee), sub: 'average fee per completed session',
      meaning: `Your completed sessions in ${R} had an average fee of ${fmtCents(fees.avgFee)}.${Math.abs(fees.avgFee - s.fee) > 5 ? ` Settings uses $${s.fee}. Change it to ${fmtMoney(fees.avgFee)} for more accurate estimates.` : ''}`,
      how: 'The Total fee column of your Appointment status report, which lists completed sessions only.',
      table: { head: ['Service code', 'Sessions', 'Average fee'], rows: fees.byService.map(x => [x.code, fmtNum(x.count), fmtCents(x.avg)]) },
      ideas: ['If one service has a much lower fee, check whether it still makes sense to offer it at that price.']
    });
  }
  if (!cards.length) return [{ id: 'money-none', title: 'Money', ...needs('income', 'what you collected each month') }];
  return cards;
}

// ---------------------------------------------------------------- Collections

function collectionsCards(m) {
  const c = m.collections, cards = [];
  if (!c) return [{ id: 'col-none', title: 'Collections', ...needs('outstandingBalances', 'who owes what and what hasn\'t been invoiced') }];
  if (c.clientOwed !== undefined) {
    cards.push({
      id: 'col-owed', title: 'Money clients owe you', value: fmtMoney(c.clientOwed), sub: `${plural(c.owingClients, 'client')} with a balance`,
      meaning: c.owingClients
        ? `${plural(c.owingClients, 'client')} owe you ${fmtMoney(c.clientOwed)} in total.${c.owingClients > 5 && c.topShare ? ` The 5 largest balances add up to ${fmtPct(c.topShare)} of it, so start there.` : ''}${c.credits ? ` Separately, some clients have ${fmtMoney(c.credits)} in credit (paid ahead).` : ''}`
        : 'No client has an unpaid balance. Nicely done.',
      how: 'The Client balance column of your Outstanding balances report, adding up the positive balances. Credits (shown as "CR") are not subtracted. This is a snapshot from the day you exported it, so the date filter does not change it.',
      list: c.top.map(x => ({ name: x.client, value: fmtCents(x.balance) })), listLabel: 'Largest client balances',
      ideas: ['Ask clients to keep a card on file and charge it after each session.', 'Send statements on the same day each month.', 'Set a balance limit (for example two sessions) and talk to clients before they pass it.'],
      story: c.clientOwed > 0 ? { weight: c.clientOwed * 0.8, text: `Clients owe you ${fmtMoney(c.clientOwed)}${c.owingClients > 5 && c.topShare ? `, and ${fmtPct(c.topShare)} of it sits with just 5 clients` : ''}.` } : null
    });
    cards.push({
      id: 'col-unbilled', title: 'Work not yet invoiced', value: fmtMoney(c.unbilled), sub: `for ${plural(c.unbilledClients, 'client')}`,
      meaning: c.unbilled > 0 ? `${fmtMoney(c.unbilled)} of sessions haven't been invoiced yet. Clients can't pay what they haven't been billed for.` : 'Every session in this report has been invoiced.',
      how: 'The Uninvoiced column of your Outstanding balances report.',
      list: c.unbilledList.map(x => ({ name: x.client, value: fmtCents(x.amount) })), listLabel: 'Largest amounts not yet invoiced',
      ideas: ['If you create invoices by hand, look at the automatic invoicing option in your SimplePractice billing settings.', 'Pick one day a week to clear anything not yet invoiced.'],
      story: c.unbilled > 0 ? { weight: c.unbilled * 0.9, text: `${fmtMoney(c.unbilled)} of work hasn't been invoiced yet.` } : null
    });
    if (c.insuranceOwed !== null && c.insuranceOwed > 0) {
      cards.push({
        id: 'col-ins', title: 'Waiting on insurance', value: fmtMoney(c.insuranceOwed), sub: 'insurance balance',
        meaning: `Insurers still owe ${fmtMoney(c.insuranceOwed)} on sessions in this report.`,
        how: 'The Insurance balance column of your Outstanding balances report (turn on "Include Insurance" when you export).',
        ideas: ['Check claims older than 30 days for denials or missing information.', 'Use the Unpaid insurance appointments report in SimplePractice to see each one.']
      });
    }
  }
  if (c.aging) {
    const g = c.aging;
    cards.push({
      id: 'col-aging', title: 'Overdue balances to follow up', value: fmtMoney(g.past60 + g.past61), sub: 'more than 30 days past due',
      meaning: g.pastDue > 0 ? `${fmtMoney(g.pastDue)} is past due: ${fmtMoney(g.past30)} by up to 30 days, ${fmtMoney(g.past60)} by 31 to 60 days and ${fmtMoney(g.past61)} by more than 60 days. Older balances are harder to collect, so follow up on the oldest first.` : 'Nothing is past due.',
      how: 'Your Client invoice aging report groups unpaid client invoices by how long past their due date they are.',
      chart: { type: 'bars', label: 'Unpaid client invoices by how late they are', format: 'money', valueLabel: 'Amount', data: [
        { label: 'Not due', long: 'Not yet due', value: g.current }, { label: '1–30', long: '1 to 30 days late', value: g.past30 },
        { label: '31–60', long: '31 to 60 days late', value: g.past60 }, { label: '61+', long: 'More than 60 days late', value: g.past61, highlight: true }] },
      list: g.chase.map(x => ({ name: x.client, value: `${fmtCents(x.past61 + x.past60)} over 30 days late` })), listLabel: 'Follow up first',
      ideas: ['Call or email the clients on this list this week. A friendly reminder often works.', 'Offer a simple payment plan for large balances.'],
      story: g.past61 > 0 ? { weight: g.past61, text: `${fmtMoney(g.past61)} of client invoices is more than 60 days late.` } : null
    });
  } else {
    cards.push({ id: 'col-aging-none', title: 'Overdue balances to follow up', ...needs('clientAging', 'how long balances have been waiting') });
  }
  return cards;
}

// ---------------------------------------------------------------- Caseload

function caseloadCards(m) {
  const cards = [], s = m.settings, k = m.caseload, cap = m.capacity, R = rangeLabel(m);
  if (!m.has.attendance || !k) return [{ id: 'case-none', title: 'Caseload', ...needs('attendance', 'how full your schedule is and whether new clients stay') }];
  const target = cap.targetWeekly;
  cards.push({
    id: 'case-capacity', title: 'Room in your schedule', estimate: true,
    value: cap.openPerWeek > 0.5 ? `${fmtMoney(cap.openIncomePerMonth, { estimate: true })} a month` : 'Full',
    sub: `${fmtNum(cap.showsPerWeek, 1)} of ${fmtNum(target)} sessions a week`,
    meaning: cap.openPerWeek > 0.5
      ? `You completed ${fmtNum(cap.showsPerWeek, 1)} sessions a week on average in ${R}, against your target of ${fmtNum(target)}${cap.clinicianCount > 1 ? ` (${fmtNum(s.target)} for each of ${cap.clinicianCount} clinicians)` : ''}. Filling the ${fmtNum(cap.openPerWeek, 1)} open slots would bring in about ${fmtMoney(cap.openIncomePerMonth, { estimate: true })} a month.`
      : `You completed ${fmtNum(cap.showsPerWeek, 1)} sessions a week, at or above your target of ${fmtNum(target)}. If you feel stretched, that is the reason.`,
    how: `Completed sessions in the date range divided by the number of weeks, compared with the weekly target in Settings. Open slots × your $${s.fee} fee × 52 weeks ÷ 12 months gives the monthly figure.`,
    chart: { type: 'meter', label: 'Sessions a week compared with your target', value: cap.showsPerWeek, max: Math.max(target, cap.showsPerWeek), target },
    ideas: cap.openPerWeek > 0.5
      ? ['Update your directory profiles (for example Psychology Today) to say you have openings.', 'Let referral sources such as doctors and past colleagues know you have room.', 'Open your online booking for your hardest-to-fill times.']
      : ['Consider a waitlist, raising your fee for new clients, or bringing on another clinician.'],
    story: cap.openPerWeek > 0.5 ? { weight: cap.openIncomePerMonth * 3, text: `Your schedule has room for about ${fmtNum(cap.openPerWeek, 0)} more sessions a week, worth about ${fmtMoney(cap.openIncomePerMonth, { estimate: true })} a month.` } : null
  });
  cards.push({
    id: 'case-dropoff', title: 'New clients who don\'t return', estimate: false,
    value: k.dropoffRate === null ? 'Not enough data' : fmtPct(k.dropoffRate),
    sub: k.dropoffRate === null ? '' : `${fmtNum(k.dropped)} of ${fmtNum(k.dropEligible)} new clients who started 4+ weeks ago`,
    meaning: k.dropoffRate === null
      ? `We need at least 5 new clients who started at least 4 weeks ago to measure this. ${k.dropEligible ? `There ${k.dropEligible === 1 ? 'is' : 'are'} ${fmtNum(k.dropEligible)} so far.` : ''} Try a longer date range.`
      : `${fmtNum(k.dropped)} of ${fmtNum(k.dropEligible)} new clients who started at least 4 weeks ago didn't come back after their first session (${fmtPct(k.dropoffRate)}). Clients who started more recently aren't counted yet. This is approximate.`,
    how: 'A new client is anyone whose first completed session is at least 4 weeks after your file starts (earlier ones may be long-time clients). We count those whose first session was at least 4 weeks ago and check whether they had a second completed session.',
    ideas: ['Book the second session before the first one ends.', 'Send a short welcome email after the first session with how to reschedule and pay.', 'Make sure intake paperwork is short and easy to finish on a phone.'],
    story: k.dropoffRate !== null && k.dropoffRate >= 0.2 ? { weight: k.dropped * s.fee * 3, text: `${fmtPct(k.dropoffRate)} of new clients didn't return after their first session.` } : null
  });
  cards.push({
    id: 'case-retention', title: 'New clients who reach 4 sessions',
    value: k.retentionRate === null ? 'Not enough data' : fmtPct(k.retentionRate),
    sub: k.retentionRate === null ? '' : `${fmtNum(k.retained)} of ${fmtNum(k.retEligible)} within 12 weeks`,
    meaning: k.retentionRate === null
      ? 'We need at least 5 new clients who started at least 12 weeks ago. Try "12 months" or "All".'
      : `${fmtPct(k.retentionRate)} of new clients had at least 4 completed sessions within their first 12 weeks.`,
    how: 'New clients (as above) who started at least 12 weeks before the end of your file, and how many had 4 or more completed sessions in their first 12 weeks. SimplePractice Plus has a similar retention measure; its settings may differ.',
    ideas: ['Set up recurring appointments early, so the next session is always on the calendar.']
  });
  const st = k.stopped;
  cards.push({
    id: 'case-length', title: 'How many sessions clients have before they stop',
    value: st.enough ? `${fmtNum(st.avgSessions, Math.abs(st.avgSessions - Math.round(st.avgSessions)) < 0.05 ? 0 : 1)} sessions` : 'Not enough data',
    sub: st.enough ? `on average, for ${plural(st.count, 'client')} who stopped coming` : '',
    meaning: st.enough
      ? `Clients who stopped coming had ${fmtNum(st.avgSessions, 1)} completed sessions on average, and half had ${fmtNum(st.median, st.median % 1 ? 1 : 0)} or fewer, over about ${fmtNum(st.avgWeeks, 0)} weeks. ${fmtPct(st.earlyShare)} of them stopped within their first 3 sessions. Ending can mean a client finished what they came for, so this shows how long clients stay, not how well therapy went.`
      : `We need at least 5 clients who started and then stopped within your file to measure this. ${st.count ? `There ${st.count === 1 ? 'is' : 'are'} ${fmtNum(st.count)} so far.` : ''} A longer export helps.`,
    how: 'Uses your whole file, whatever the date range. A client counts here when their first completed session is at least 4 weeks after your file starts (so we see the start) and they have had no appointment of any kind in the last 60 days of your file' + (k.usedClientDetails ? ' and no Next appointment in your Client details report' : '') + '. Clients who are still coming are left out, so on a short file this leans toward shorter stays.',
    chart: st.enough ? { type: 'bars', label: 'Completed sessions before stopping', format: 'num', valueLabel: 'Clients', data: st.buckets.map(b => ({ label: b.label, long: `${b.label} session${b.label === '1' ? '' : 's'}`, value: b.count })) } : undefined,
    ideas: ['If many stop within 3 sessions, look at the first few weeks: how quickly the second session gets booked, and how easy it is to reschedule.', 'Send a short note to clients who stop after one or two sessions, so they know they are welcome to book again.', 'Ask new clients at intake how often they hope to come, so recurring times can be set up from the start.'],
    story: st.enough && st.count >= 10 && st.earlyShare >= 0.4 ? { weight: st.early * s.fee * 2, text: `Of the clients who stopped coming, ${fmtPct(st.earlyShare)} stopped within their first 3 sessions.` } : null
  });
  const q = k.quiet;
  cards.push({
    id: 'case-quiet', title: 'Regular clients with nothing booked', estimate: true, value: plural(q.count, 'client'), sub: q.count ? `about ${fmtMoney(q.monthlyValue, { estimate: true })} a month` : '',
    meaning: q.count
      ? `${plural(q.count, 'client')} who came regularly haven't been seen in 3 weeks or more and have nothing booked${k.usedClientDetails ? ' in SimplePractice' : ' in your Attendance report'}. If they return at their usual pace, that is about ${fmtMoney(q.monthlyValue, { estimate: true })} a month.`
      : 'Every regular client has been seen recently or has an appointment booked.',
    how: `Clients with 3 or more completed sessions whose last session was 21 to 90 days before the end of your file, with no later appointment of any kind.${k.usedClientDetails ? ' Clients with a Next appointment in your Client details report, or who are not Active, are left out.' : ' Add the Client details report to leave out clients who already have a next appointment.'} The monthly value uses your practice's average sessions per client per month (${fmtNum(q.sessionsPerClientMonth, 1)}) and your fee.`,
    list: q.clients.slice(0, 8).map(x => ({ name: x.client, value: `last seen ${fmtDate(x.lastSeen)}` })), listLabel: 'Regular clients with nothing booked',
    ideas: ['Send a short scheduling check-in: "I have some openings next week if you\'d like to book."', 'Check whether their recurring appointment series ended without being renewed.'],
    story: q.count >= 2 ? { weight: q.monthlyValue * 2, text: `${plural(q.count, 'regular client')} have nothing booked, worth about ${fmtMoney(q.monthlyValue, { estimate: true })} a month.` } : null
  });
  if (k.activeByMonth.length >= 2) {
    cards.push({
      id: 'case-active', title: 'Active clients', value: fmtNum(k.activeClients), sub: 'seen in the last 30 days',
      meaning: `You saw ${plural(k.activeClients, 'client')} in the last 30 days of your file${k.details ? `. SimplePractice lists ${fmtNum(k.details.active)} as Active` : ''}. ${plural(k.newClients, 'new client')} started in ${R}.`,
      how: 'Different clients with at least one completed session in each month. "Seen in the last 30 days" counts the 30 days up to the latest appointment in your file.',
      chart: { type: 'bars', label: 'Clients seen each month', format: 'num', valueLabel: 'Clients', data: k.activeByMonth.map(r => { const part = r.month === partialMonthOf(m); return { label: fmtMonth(r.month, true), long: fmtMonth(r.month) + (part ? ' (so far)' : ''), value: r.clients, muted: part, note: part ? 'month so far' : undefined }; }) }
    });
  }
  return cards;
}

// ---------------------------------------------------------------- Clinicians

function clinicianCards(m) {
  const rows = m.byClinician;
  if (!rows) return null;
  const practice = m.attendance.missedRate;
  const worst = rows.filter(r => r.scheduled >= 20 && r.missedRate !== null).sort((a, b) => b.missedRate - a.missedRate)[0];
  const cards = [];
  if (worst && practice && worst.missedRate > practice * 1.3) {
    cards.push({
      id: 'clin-missed', title: 'Missed sessions by clinician', value: worst.name, sub: `${fmtPct(worst.missedRate)} missed`, estimate: true,
      meaning: `${worst.name}'s clients missed ${fmtPct(worst.missedRate)} of sessions, compared with ${fmtPct(practice)} for the practice, about ${fmtMoney(worst.lost, { estimate: true })} in ${rangeLabel(m)}. Schedules, reminders and client mix can all play a part.`,
      how: 'No-shows plus late cancels divided by all scheduled sessions, for each clinician.',
      chart: { type: 'hbars', label: 'Share of sessions missed, by clinician', format: 'pct', valueLabel: 'Missed', data: rows.map(r => ({ label: r.name, value: r.missedRate || 0, highlight: r === worst })) },
      ideas: ['Compare reminder settings and cancellation-policy wording across clinicians.', 'Look at which appointment times each clinician offers. Late afternoons and Mondays are often harder to keep.'],
      story: { weight: worst.lost, text: `${worst.name}'s clients miss ${fmtPct(worst.missedRate)} of sessions, against ${fmtPct(practice)} for the practice.` }
    });
  }
  const T = m.settings.target;
  cards.push({
    id: 'clin-table', title: 'Clinicians side by side', value: plural(rows.length, 'clinician'), sub: rangeLabel(m),
    meaning: `Sessions, attendance and caseload for each clinician in ${rangeLabel(m)}. Fill is completed sessions a week against the target of ${T}.`,
    how: 'Each column uses the same definitions as the other tabs, for one clinician at a time. Drop-off and "Reach 4 sessions" need at least 5 eligible new clients per clinician; "Sessions before stopping" needs at least 5 clients who stopped.',
    table: { head: ['Clinician', 'Sessions a week', 'Fill', 'Missed', 'Lost (estimate)', 'Active clients', 'New client drop-off', 'Reach 4 sessions', 'Sessions before stopping'].concat(rows.some(r => r.clientOwed !== null) ? ['Clients owe'] : []),
      rows: rows.map(r => [r.name, fmtNum(r.showsPerWeek, 1), fmtPct(r.fillRate), fmtPct(r.missedRate), fmtMoney(r.lost, { estimate: true }), fmtNum(r.activeClients), r.dropoffRate === null ? 'Not enough data' : fmtPct(r.dropoffRate), r.retentionRate === null ? 'Not enough data' : fmtPct(r.retentionRate), r.stopped.enough ? fmtNum(r.stopped.avgSessions, 1) : 'Not enough data'].concat(rows.some(x => x.clientOwed !== null) ? [r.clientOwed === null ? '–' : fmtMoney(r.clientOwed)] : [])) },
    chart: { type: 'hbars', label: 'Completed sessions a week, by clinician', format: 'num1', valueLabel: 'Sessions a week', data: rows.map(r => ({ label: r.name, value: r.showsPerWeek })) },
    ideas: ['Share what works between clinicians: the one with the lowest missed rate may have a reminder or policy habit worth copying.']
  });
  const rr = rows.filter(r => r.retentionRate !== null);
  if (rr.length >= 2) {
    const srt = rr.slice().sort((a, b) => b.retentionRate - a.retentionRate);
    const hi = srt[0], lo = srt[srt.length - 1];
    const short = rows.filter(r => r.retentionRate === null).map(r => r.name);
    cards.push({
      id: 'clin-retention', title: 'New clients who stay, by clinician',
      value: `${fmtPct(lo.retentionRate)} to ${fmtPct(hi.retentionRate)}`, sub: 'of new clients reach 4 sessions',
      meaning: `Between ${fmtPct(lo.retentionRate)} and ${fmtPct(hi.retentionRate)} of each clinician's new clients reached 4 sessions in their first 12 weeks. Clinicians see different kinds of clients, and some clients need only a few sessions, so treat a gap as a question to talk through, not a score.${short.length ? ` ${short.join(', ')} ${short.length === 1 ? 'has' : 'have'} too few new clients to measure yet.` : ''}`,
      how: 'For each clinician: new clients (first completed session at least 4 weeks after your file starts) who started at least 12 weeks before the end of the file, and the share with 4 or more completed sessions with that clinician in their first 12 weeks. Needs at least 5 such clients per clinician. Only clients who started in the date range count, so "12 months" or "All" gives the steadiest numbers.',
      chart: { type: 'hbars', label: 'New clients reaching 4 sessions, by clinician', format: 'pct', valueLabel: 'Reach 4 sessions', data: rr.map(r => ({ label: r.name, value: r.retentionRate })) },
      ideas: ['Compare how each clinician books the second and third sessions. Booking ahead and recurring times make a big difference.', 'Check whether new clients are being matched to the clinician whose specialty fits what they asked for.']
    });
  }
  const low = rows.filter(r => r.fillRate !== null && r.fillRate < 0.75);
  if (low.length) {
    const open = low.reduce((t, r) => t + Math.max(T - r.showsPerWeek, 0), 0);
    cards.push({
      id: 'clin-fill', title: 'Clinicians with room to grow', value: plural(low.length, 'clinician'), sub: 'under 75% of the weekly target', estimate: true,
      meaning: `${low.map(r => r.name).join(', ')} ${low.length === 1 ? 'is' : 'are'} under 75% of the ${T}-session weekly target, with about ${fmtNum(open, 0)} open slots a week between them (about ${fmtMoney(open * m.settings.fee * 52 / 12, { estimate: true })} a month).`,
      how: 'Completed sessions a week for each clinician compared with the target in Settings.',
      ideas: ['Send new inquiries to clinicians with the most room first.', 'Feature these clinicians on your website and directory listings.'],
      story: { weight: open * m.settings.fee * 52 / 12 * 2, text: `${plural(low.length, 'clinician')} ${low.length === 1 ? 'has' : 'have'} room for about ${fmtNum(open, 0)} more sessions a week.` }
    });
  }
  return cards;
}

// ---------------------------------------------------------------- Who you serve

const SMALL_NOTE = 'too few clients to read a trend from';

function breakdownCard(id, title, g, R, extra) {
  const known = g.rows.filter(r => r.label !== 'Not recorded' && !r.other);
  const top = known.slice().sort((a, b) => b.count - a.count)[0];
  const small = g.rows.filter(r => r.small && r.count > 0).length;
  return {
    id, title, people: true,
    value: top ? top.label : 'Not recorded', sub: top ? `${fmtNum(top.count)} of ${plural(g.total, 'client')} (${fmtPct(top.share)})` : '',
    meaning: [top ? extra.lead(top) : '', small ? 'Groups with fewer than 5 clients are marked, because that is too few to read a trend from. Treat them as a snapshot.' : ''].filter(Boolean).join(' '),
    how: extra.how,
    chart: { type: 'hbars', label: `${title}, clients served in ${R}`, format: 'num', valueLabel: 'Clients', data: g.rows.map(r => ({ label: r.label, value: r.count, small: r.small, note: r.small ? SMALL_NOTE : undefined })) },
    pdf: g.rows.map(r => ({ label: r.label, text: r.pdfHidden ? (r.small ? 'fewer than 5' : 'not shown') : `${fmtNum(r.count)} (${fmtPct(r.share)})` })),
    ideas: extra.ideas
  };
}

function peopleCards(m) {
  const p = m.people, R = rangeLabel(m);
  if (!m.has.attendance || !p) return [{ id: 'people-none', title: 'Who you serve', ...needs('attendance', 'how many clients you served') }];
  const cards = [];
  const last = p.byQuarter[p.byQuarter.length - 1];
  cards.push({
    id: 'people-served', title: 'Clients served', people: true,
    value: plural(p.served, 'client'), sub: `served in ${R}`,
    meaning: `${plural(p.served, 'different client')} had at least one completed session in ${R}${p.newClients !== null ? `, and ${fmtNum(p.newClients)} of them ${p.newClients === 1 ? 'was' : 'were'} new to your practice` : ''}. Grant and annual reports often ask for this number.`,
    how: 'Different clients with at least one completed (Show) session in the date range, from your Attendance report. New clients are those whose first completed session is at least 4 weeks after your file starts. Quarters are calendar quarters; a quarter only partly inside the date range is marked "part".',
    chart: p.byQuarter.length >= 2 ? { type: 'bars', label: 'Clients served each quarter', format: 'num', valueLabel: 'Clients', data: p.byQuarter.map(q => ({ label: q.quarter + (q.partial ? ' (part)' : ''), long: q.quarter + (q.partial ? ' (part of the quarter)' : ''), value: q.clients, muted: q.partial })) } : undefined,
    pdf: p.byQuarter.length >= 2 ? p.byQuarter.map(q => ({ label: q.quarter + (q.partial ? ' (part)' : ''), text: fmtNum(q.clients) })) : null
  });
  const d = p.demographics;
  if (!d) {
    cards.push({ id: 'people-demo-none', title: 'Age and other client mix', empty: 'Add the Client demographics report to see the age mix and other groups among the clients you served, as counts only. It is on SimplePractice Essential and Plus.', needs: 'clientDemographics' });
    return cards;
  }
  const howBase = 'Counts of the clients served in the date range, from your Client demographics report, matched by client name. Clients missing from that report, or with the field blank, are counted as "Not recorded". Counts only; no client is listed.';
  if (d.has.age) cards.push(breakdownCard('people-age', 'Age mix', d.age, R, {
    lead: t => `The largest age group among clients you served is ${t.label}: ${fmtNum(t.count)} of ${plural(d.age.total, 'client')}.`,
    how: howBase + ' Age is worked out from Date of birth as of your latest appointment, or taken from the Age column when there is no date of birth.',
    ideas: ['If most clients come from one age group, your website and directory profile can speak to them directly.', 'If you want to see more of a group you rarely see, think about where they look for help, such as schools, employers or family doctors.']
  }));
  if (d.has.gender) cards.push(breakdownCard('people-gender', d.genderSource === 'gender' ? 'Gender identity' : 'Sex', d.gender, R, {
    lead: t => `${fmtPct(t.share)} of clients you served are listed as ${t.label}.`,
    how: howBase + (d.genderSource === 'gender' ? ' Uses the Gender identity column as clients or you entered it.' : ' Your report has no Gender identity column, so this uses the Sex column.'),
    ideas: []
  }));
  if (d.has.race) cards.push(breakdownCard('people-race', 'Race and ethnicity', d.race, R, {
    lead: t => `${fmtPct(t.share)} of clients you served are listed as ${t.label}.`,
    how: howBase + ' Uses the Race column exactly as it was entered.',
    ideas: []
  }));
  if (d.has.language) cards.push(breakdownCard('people-language', 'Preferred language', d.language, R, {
    lead: t => `${fmtPct(t.share)} of clients you served prefer ${t.label}.`,
    how: howBase + ' Uses the Preferred language column.',
    ideas: ['If you offer sessions in more than one language, say so on your website and directory listings.']
  }));
  if (d.has.city) cards.push(breakdownCard('people-city', 'Where clients live', d.city, R, {
    lead: t => `The most common city is ${t.label}, with ${fmtNum(t.count)} of ${plural(d.city.total, 'client')}.`,
    how: howBase + ' Uses the City column only; street addresses and ZIP codes are never read. Past 8 cities, the rest are grouped as "Other cities".',
    ideas: ['If clients cluster in a few places, local listings, doctors and schools there are good places to be known.']
  }));
  const missing = ['age', 'gender', 'race', 'language', 'city'].filter(k => !d.has[k]);
  if (missing.length) {
    const names = { age: 'age or date of birth', gender: 'gender or sex', race: 'race', language: 'preferred language', city: 'city' };
    cards.push({ id: 'people-missing', title: 'Not in your report', empty: `Your Client demographics report has no ${missing.map(k => names[k]).join(', ')} column${missing.length === 1 ? '' : 's'}, or ${missing.length === 1 ? 'it is' : 'they are'} blank, so we don't show ${missing.length === 1 ? 'that breakdown' : 'those breakdowns'}. We never guess these.` });
  }
  return cards;
}

// ---------------------------------------------------------------- Everything

export const TABS = [
  { id: 'overview', name: 'Overview' },
  { id: 'money', name: 'Money' },
  { id: 'attendance', name: 'Attendance' },
  { id: 'collections', name: 'Collections' },
  { id: 'caseload', name: 'Caseload' },
  { id: 'people', name: 'Who you serve' },
  { id: 'clinicians', name: 'Clinicians' }
];

function story(cards, n = 3) {
  return cards.filter(c => c.story).sort((a, b) => b.story.weight - a.story.weight).slice(0, n).map(c => ({ text: c.story.text, card: c.id }));
}

function pickSpread(sorted, n) {
  const out = [], seen = new Set();
  for (const c of sorted) if (out.length < n && !seen.has(c.tab)) { out.push(c); seen.add(c.tab); }
  for (const c of sorted) if (out.length < n && !out.includes(c)) out.push(c);
  return out.sort((a, b) => b.story.weight - a.story.weight);
}

export function buildDashboards(m) {
  const dash = {
    money: { cards: moneyCards(m) },
    attendance: { cards: attendanceCards(m) },
    collections: { cards: collectionsCards(m) },
    caseload: { cards: caseloadCards(m) },
    people: { cards: peopleCards(m) }
  };
  const cl = clinicianCards(m);
  if (cl && !m.clinician) dash.clinicians = { cards: cl };
  for (const d of Object.values(dash)) d.story = story(d.cards);
  const all = Object.entries(dash).flatMap(([tab, d]) => d.cards.filter(c => c.story).map(c => ({ ...c, tab })));
  dash.overview = {
    // The overview takes the strongest finding from each dashboard first, so one area can't crowd out the rest.
    story: pickSpread(all.sort((a, b) => b.story.weight - a.story.weight), 3).map(c => ({ text: c.story.text, card: c.id, tab: c.tab })),
    tiles: Object.entries(dash).filter(([t]) => t !== 'overview').map(([tab, d]) => {
      const top = d.cards.filter(c => c.story).sort((a, b) => b.story.weight - a.story.weight)[0] || d.cards.find(c => !c.empty) || d.cards[0];
      return { tab, card: top };
    })
  };
  return dash;
}
