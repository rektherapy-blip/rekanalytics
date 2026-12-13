// Practice Insights: every calculation behind the dashboards.
// Pure functions: data in, numbers out. No page code, no network, no storage.
// Each definition is written out in plain words in research/../DECISIONS.md and on each insight card.

import { isoToDays, daysToISO, weekday } from './values.js';

export const DEFAULT_SETTINGS = { fee: 150, target: 25, lateFee: 75 };
export const RANGES = { '30': 30, '90': 90, '365': 365, all: null };

const MISSED = s => s === 'noshow' || s === 'late';
const sum = (arr, f) => arr.reduce((t, x) => t + f(x), 0);
const monthOf = iso => iso.slice(0, 7);
const div = (a, b) => (b ? a / b : null);

function daysInMonth(ym) { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
export function addMonths(ym, n) { const [y, m] = ym.split('-').map(Number); const t = y * 12 + (m - 1) + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`; }

export function clinicianList(data) {
  const set = new Set();
  for (const r of data.attendance || []) if (r.clinician) set.add(r.clinician);
  return [...set].sort((a, b) => a.localeCompare(b));
}

function byClinician(records, clinician) {
  if (!clinician) return records || [];
  return (records || []).filter(r => r.clinician === clinician);
}

function countStatuses(appts) {
  const c = { show: 0, noshow: 0, late: 0, canceled: 0, clinician: 0, total: appts.length };
  for (const a of appts) c[a.status]++;
  return c;
}

function rates(c) {
  return {
    noShowRate: div(c.noshow, c.total), lateRate: div(c.late, c.total), canceledRate: div(c.canceled, c.total),
    clinicianRate: div(c.clinician, c.total), missedRate: div(c.noshow + c.late, c.total),
    overallRate: div(c.noshow + c.late + c.canceled + c.clinician, c.total), showRate: div(c.show, c.total)
  };
}

// First-session drop-off and early retention for one set of appointments.
function caseloadFlow(att, dataStart, anchor, effStart) {
  const showsBy = new Map();
  for (const a of att) if (a.status === 'show') {
    if (!showsBy.has(a.client)) showsBy.set(a.client, []);
    showsBy.get(a.client).push(isoToDays(a.date));
  }
  const ds = isoToDays(dataStart), an = isoToDays(anchor), es = isoToDays(effStart);
  let dropEligible = 0, dropped = 0, retEligible = 0, retained = 0, newClients = 0;
  for (const days of showsBy.values()) {
    days.sort((a, b) => a - b);
    const first = days[0];
    if (first >= ds + 28 && first >= es) newClients++;
    if (first >= ds + 28 && first >= es && first <= an - 28) {
      dropEligible++;
      if (days.length === 1) dropped++;
    }
    if (first >= ds + 28 && first >= es && first <= an - 84) {
      retEligible++;
      if (days.filter(d => d <= first + 83).length >= 4) retained++;
    }
  }
  return {
    newClients, dropEligible, dropped, dropoffRate: dropEligible >= 5 ? dropped / dropEligible : null,
    retEligible, retained, retentionRate: retEligible >= 5 ? retained / retEligible : null
  };
}

function activeClients(att, anchor, days = 30) {
  const an = isoToDays(anchor);
  const set = new Set();
  for (const a of att) if (a.status === 'show') { const d = isoToDays(a.date); if (d > an - days && d <= an) set.add(a.client); }
  return set;
}

export function computeAll(data, opts = {}) {
  const s = { ...DEFAULT_SETTINGS, ...(opts.settings || {}) };
  const rangeKey = opts.range || '90';
  const clinician = opts.clinician || null;
  const F = Math.max(0, Number(s.fee) || 0), L = Math.max(0, Number(s.lateFee) || 0), T = Math.max(0, Number(s.target) || 0);
  const netMissedFee = Math.max(F - L, 0);
  const out = { settings: { fee: F, lateFee: L, target: T }, range: rangeKey, clinician, has: {} };
  for (const k of ['attendance', 'appointmentStatus', 'outstandingBalances', 'clientAging', 'income', 'clientDetails']) out.has[k] = !!(data[k] && data[k].length);

  const allAtt = data.attendance || [];
  const att = byClinician(allAtt, clinician);
  const clinicians = clinicianList(data);
  out.clinicians = clinicians;

  // ---------- The date window ----------
  let anchor = null, dataStart = null;
  for (const a of allAtt) { if (!anchor || a.date > anchor) anchor = a.date; if (!dataStart || a.date < dataStart) dataStart = a.date; }
  const rangeDays = RANGES[rangeKey];
  let effStart = null, days = 0;
  if (anchor) {
    const rs = rangeDays ? daysToISO(isoToDays(anchor) - rangeDays + 1) : dataStart;
    effStart = rs > dataStart ? rs : dataStart;
    days = isoToDays(anchor) - isoToDays(effStart) + 1;
  }
  out.window = { anchor, dataStart, start: effStart, days, weeks: days / 7, dataDays: anchor ? isoToDays(anchor) - isoToDays(dataStart) + 1 : 0 };
  const inRange = a => anchor && a.date >= effStart && a.date <= anchor;
  const A = att.filter(inRange);

  // ---------- Attendance ----------
  const c = countStatuses(A);
  out.attendance = { counts: c, ...rates(c) };
  const missed = c.noshow + c.late;
  out.attendance.missed = missed;
  out.attendance.lostIncome = missed * netMissedFee;
  out.attendance.missedValue = missed * F;
  out.attendance.feesCharged = missed * Math.min(L, F);
  out.attendance.clinicianCanceledValue = c.clinician * F;

  const wd = Array.from({ length: 7 }, () => ({ scheduled: 0, missed: 0 }));
  for (const a of A) { const w = wd[weekday(a.date)]; w.scheduled++; if (MISSED(a.status)) w.missed++; }
  wd.forEach(w => { w.rate = div(w.missed, w.scheduled); w.lost = w.missed * netMissedFee; });
  let top = -1;
  wd.forEach((w, i) => { if (w.missed > 0 && (top < 0 || w.missed > wd[top].missed)) top = i; });
  out.attendance.byWeekday = wd;
  out.attendance.topDay = top < 0 ? null : { day: top, missed: wd[top].missed, share: div(wd[top].missed, missed), lost: wd[top].lost, rate: wd[top].rate };

  const timed = A.filter(a => a.time !== null && a.time !== undefined);
  out.attendance.hasTimes = timed.length > 0 && timed.length >= A.length * 0.5;
  if (out.attendance.hasTimes) {
    const part = t => (t < 720 ? 0 : t < 1020 ? 1 : 2);
    const combos = new Map();
    const parts = [0, 1, 2].map(() => ({ scheduled: 0, missed: 0 }));
    for (const a of timed) {
      const p = part(a.time);
      parts[p].scheduled++; if (MISSED(a.status)) parts[p].missed++;
      const k = weekday(a.date) * 3 + p;
      if (!combos.has(k)) combos.set(k, { day: weekday(a.date), part: p, scheduled: 0, missed: 0 });
      const cb = combos.get(k); cb.scheduled++; if (MISSED(a.status)) cb.missed++;
    }
    parts.forEach(p => { p.rate = div(p.missed, p.scheduled); });
    out.attendance.byPart = parts;
    let best = null;
    for (const cb of [...combos.values()].sort((a, b) => a.day * 3 + a.part - (b.day * 3 + b.part))) if (cb.missed > 0 && (!best || cb.missed > best.missed)) best = cb;
    out.attendance.topSlot = best ? { ...best, share: div(best.missed, missed), lost: best.missed * netMissedFee, rate: div(best.missed, best.scheduled) } : null;
  }

  // Repeat no-shows: last 90 days before the latest date, whatever the date filter.
  if (anchor) {
    const from = daysToISO(isoToDays(anchor) - 89);
    const per = new Map();
    for (const a of att) if (a.date >= from && a.date <= anchor && MISSED(a.status)) per.set(a.client, (per.get(a.client) || 0) + 1);
    const list = [...per.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([client, n]) => ({ client, missed: n, lost: n * netMissedFee }));
    out.attendance.repeat = { clients: list, count: list.length, missed: sum(list, x => x.missed), lost: sum(list, x => x.lost) };
    out.attendance.repeat.share = div(out.attendance.repeat.missed, per.size ? sum([...per.values()], n => n) : 0);
  }

  const months = new Map();
  for (const a of A) { const m = monthOf(a.date); if (!months.has(m)) months.set(m, { month: m, show: 0, noshow: 0, late: 0, canceled: 0, clinician: 0, total: 0 }); const r = months.get(m); r[a.status]++; r.total++; }
  out.attendance.byMonth = [...months.values()].sort((a, b) => a.month.localeCompare(b.month)).map(r => ({ ...r, missedRate: div(r.noshow + r.late, r.total) }));

  // ---------- Capacity ----------
  const clinCount = clinician ? 1 : Math.max(1, new Set(A.map(a => a.clinician).filter(Boolean)).size);
  const weeks = days / 7;
  const showsPerWeek = weeks ? c.show / weeks : 0;
  const targetWeekly = T * clinCount;
  const openPerWeek = Math.max(targetWeekly - showsPerWeek, 0);
  out.capacity = {
    clinicianCount: clinCount, showsPerWeek, targetWeekly, openPerWeek, fillRate: div(showsPerWeek, targetWeekly),
    openIncomePerWeek: openPerWeek * F, openIncomePerMonth: openPerWeek * F * 52 / 12
  };

  // ---------- Caseload ----------
  if (anchor) {
    const flow = caseloadFlow(att, dataStart, anchor, effStart);
    const active = activeClients(att, anchor, 30);
    // Regular clients who have gone quiet: 3+ sessions, last seen 21 to 90 days ago, nothing booked since.
    const lastAny = new Map(), lastShow = new Map(), showCount = new Map();
    for (const a of att) {
      if (!lastAny.has(a.client) || a.date > lastAny.get(a.client)) lastAny.set(a.client, a.date);
      if (a.status === 'show') {
        showCount.set(a.client, (showCount.get(a.client) || 0) + 1);
        if (!lastShow.has(a.client) || a.date > lastShow.get(a.client)) lastShow.set(a.client, a.date);
      }
    }
    const details = new Map((byClinician(data.clientDetails, clinician)).map(d => [d.client, d]));
    const an = isoToDays(anchor);
    const quiet = [];
    for (const [client, last] of lastShow) {
      const gap = an - isoToDays(last);
      if ((showCount.get(client) || 0) >= 3 && gap >= 21 && gap <= 90 && lastAny.get(client) <= last) {
        const d = details.get(client);
        if (d && (d.status !== 'active' || (d.hasNextColumn && d.nextAppt))) continue;
        quiet.push({ client, lastSeen: last, daysSince: gap, sessions: showCount.get(client) });
      }
    }
    quiet.sort((a, b) => a.daysSince - b.daysSince || a.client.localeCompare(b.client));
    const recentFrom = daysToISO(an - 89);
    const recentShows = att.filter(a => a.status === 'show' && a.date >= recentFrom && a.date <= anchor);
    const recentClients = new Set(recentShows.map(a => a.client)).size;
    const perClientMonth = recentClients ? recentShows.length / recentClients / 3 : 0;
    const activeByMonth = new Map();
    for (const a of A) if (a.status === 'show') { const m = monthOf(a.date); if (!activeByMonth.has(m)) activeByMonth.set(m, new Set()); activeByMonth.get(m).add(a.client); }
    out.caseload = {
      ...flow, activeClients: active.size,
      activeByMonth: [...activeByMonth.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([month, set]) => ({ month, clients: set.size })),
      quiet: { clients: quiet, count: quiet.length, sessionsPerClientMonth: perClientMonth, monthlyValue: quiet.length * perClientMonth * F },
      usedClientDetails: details.size > 0
    };
    if (data.clientDetails && data.clientDetails.length) {
      const cd = byClinician(data.clientDetails, clinician);
      const activeNoNext = cd.filter(d => d.status === 'active' && d.hasNextColumn && !d.nextAppt);
      out.caseload.details = {
        active: cd.filter(d => d.status === 'active').length,
        activeNoNext: activeNoNext.length,
        hasNextColumn: cd.some(d => d.hasNextColumn)
      };
    }
  }

  // ---------- Money ----------
  out.money = {};
  const inc = (data.income || []).slice().sort((a, b) => a.month.localeCompare(b.month));
  if (inc.length) {
    const lastMonth = inc[inc.length - 1].month;
    // A month is partial when the attendance data stops well before its end (the export was mid-month).
    let partial = null;
    if (anchor && monthOf(anchor) === lastMonth && Number(anchor.slice(8, 10)) < daysInMonth(lastMonth) - 2) partial = lastMonth;
    const endMonth = anchor ? monthOf(anchor) : lastMonth;
    const startMonth = rangeDays ? (anchor ? monthOf(effStart) : addMonths(lastMonth, -(rangeDays === 30 ? 0 : rangeDays === 90 ? 2 : 11))) : inc[0].month;
    const rows = inc.filter(r => r.month >= startMonth && r.month <= endMonth);
    const complete = inc.filter(r => r.month !== partial);
    const last3 = complete.slice(-3), prev3 = complete.slice(-6, -3);
    const g = r => r.gross;
    out.money.income = {
      months: rows, monthCount: rows.length,
      gross: sum(rows, g), client: sum(rows, r => r.clientPayments), insurance: sum(rows, r => r.insurancePayments),
      cardFees: sum(rows, r => r.cardFees), net: sum(rows, r => r.net), partialMonth: partial,
      avgMonthly: div(sum(rows, g), rows.length),
      last3: last3.length === 3 ? sum(last3, g) : null, prev3: prev3.length === 3 ? sum(prev3, g) : null,
      projection3: last3.length === 3 ? sum(last3, g) / 3 * 3 : null
    };
    const mi = out.money.income;
    mi.insuranceShare = div(mi.insurance, mi.client + mi.insurance);
    mi.cardFeeShare = div(mi.cardFees, mi.client);
    mi.trend = mi.last3 !== null && mi.prev3 ? (mi.last3 - mi.prev3) / mi.prev3 : null;
    if (anchor && !clinician) {
      const monthsSet = new Set(rows.map(r => r.month));
      const shows = allAtt.filter(a => a.status === 'show' && monthsSet.has(monthOf(a.date))).length;
      mi.showsInMonths = shows;
      mi.grossPerSession = div(mi.gross, shows);
      mi.netPerSession = div(mi.net, shows);
    }
  }
  const apptFees = byClinician(data.appointmentStatus, clinician).filter(r => !anchor || inRange(r));
  if (apptFees.length) {
    const bySvc = new Map();
    for (const r of apptFees) { const k = r.serviceCode || 'Not listed'; if (!bySvc.has(k)) bySvc.set(k, { code: k, count: 0, total: 0 }); const x = bySvc.get(k); x.count++; x.total += r.fee; }
    out.money.fees = {
      count: apptFees.length, avgFee: sum(apptFees, r => r.fee) / apptFees.length,
      insuranceShare: apptFees.filter(r => r.insurance).length / apptFees.length,
      byService: [...bySvc.values()].map(x => ({ ...x, avg: x.total / x.count })).sort((a, b) => b.count - a.count || a.code.localeCompare(b.code))
    };
  }
  out.money.estimatedIncome = c.show * F;

  // ---------- Collections (a snapshot as of the export, not filtered by date) ----------
  const bal = byClinician(data.outstandingBalances, clinician);
  if (bal.length) {
    const owing = bal.filter(b => b.clientBalance > 0).sort((a, b) => b.clientBalance - a.clientBalance || a.client.localeCompare(b.client));
    const unb = bal.filter(b => b.uninvoiced > 0);
    const owed = sum(owing, b => b.clientBalance);
    const hasIns = bal.some(b => b.insuranceBalance !== null);
    out.collections = {
      clientOwed: owed, owingClients: owing.length, top: owing.slice(0, 5).map(b => ({ client: b.client, balance: b.clientBalance })),
      topShare: div(sum(owing.slice(0, 5), b => b.clientBalance), owed),
      unbilled: sum(unb, b => b.uninvoiced), unbilledClients: unb.length,
      unbilledList: unb.sort((a, b) => b.uninvoiced - a.uninvoiced || a.client.localeCompare(b.client)).slice(0, 5).map(b => ({ client: b.client, amount: b.uninvoiced })),
      credits: sum(bal.filter(b => b.clientBalance < 0), b => -b.clientBalance),
      insuranceOwed: hasIns ? sum(bal, b => Math.max(b.insuranceBalance || 0, 0)) : null,
      clientsListed: bal.length
    };
  }
  const aging = byClinician(data.clientAging, clinician);
  if (aging.length) {
    out.collections = out.collections || {};
    const chase = aging.filter(a => a.past61 > 0 || a.past60 > 0).sort((a, b) => b.past61 - a.past61 || b.past60 - a.past60 || b.total - a.total || a.client.localeCompare(b.client));
    out.collections.aging = {
      current: sum(aging, a => a.current), past30: sum(aging, a => a.past30), past60: sum(aging, a => a.past60), past61: sum(aging, a => a.past61),
      total: sum(aging, a => a.total), chase: chase.slice(0, 8).map(a => ({ client: a.client, past60: a.past60, past61: a.past61, total: a.total })), chaseCount: chase.length
    };
    const ag = out.collections.aging;
    ag.pastDue = ag.past30 + ag.past60 + ag.past61;
  }

  // ---------- Clinicians (group practices) ----------
  if (clinicians.length >= 2 && anchor) {
    out.byClinician = clinicians.map(name => {
      const ca = allAtt.filter(a => a.clinician === name);
      const cr = ca.filter(inRange);
      const cc = countStatuses(cr);
      const flow = caseloadFlow(ca, dataStart, anchor, effStart);
      const cb = (data.outstandingBalances || []).filter(b => b.clinician === name);
      return {
        name, scheduled: cc.total, shows: cc.show, showsPerWeek: weeks ? cc.show / weeks : 0,
        missed: cc.noshow + cc.late, missedRate: div(cc.noshow + cc.late, cc.total), clinicianCanceled: cc.clinician,
        lost: (cc.noshow + cc.late) * netMissedFee, activeClients: activeClients(ca, anchor, 30).size,
        dropoffRate: flow.dropoffRate, retentionRate: flow.retentionRate,
        fillRate: div(weeks ? cc.show / weeks : 0, T),
        clientOwed: cb.length ? sum(cb, b => Math.max(b.clientBalance, 0)) : null
      };
    }).sort((a, b) => b.shows - a.shows || a.name.localeCompare(b.name));
  }
  return out;
}
