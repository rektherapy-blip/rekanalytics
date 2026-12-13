// Practice Insights: turning raw spreadsheet cells into clean values.
// Plain JavaScript with no page code, so it runs the same in the browser and in Node tests.

const MONTHS = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9,
  oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
};

const EMPTY = new Set(['', '--', '—', '–', '-', 'n/a', 'na', 'none', 'null']);

export function isBlank(v) {
  if (v === null || v === undefined) return true;
  if (typeof v === 'number') return !Number.isFinite(v);
  return EMPTY.has(String(v).trim().toLowerCase());
}

export function cleanText(v) {
  if (v === null || v === undefined) return '';
  return String(v).replace(/﻿/g, '').replace(/\s+/g, ' ').trim();
}

// Money: "$1,250.00", "1250", "($50.00)", "-$50", "$50.00 CR", numbers from Excel.
// Returns a number, or null when the cell holds no amount.
export function parseMoney(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (isBlank(v)) return null;
  let s = String(v).trim();
  let negative = false;
  if (/\bCR\b\.?$/i.test(s)) { negative = true; s = s.replace(/\bCR\b\.?$/i, ''); }
  if (/^\(.*\)$/.test(s)) { negative = true; s = s.slice(1, -1); }
  s = s.replace(/USD/i, '').replace(/[$\s,]/g, '');
  if (s.startsWith('-')) { negative = !negative; s = s.slice(1); }
  if (s.startsWith('+')) s = s.slice(1);
  if (!/^\d*\.?\d+$/.test(s)) return null;
  const n = parseFloat(s);
  return negative ? -n : n;
}

function pad(n) { return String(n).padStart(2, '0'); }

function validYMD(y, m, d) {
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1) return false;
  const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return d <= dim;
}

function ymd(y, m, d) { return validYMD(y, m, d) ? `${y}-${pad(m)}-${pad(d)}` : null; }

// Excel stores dates as days since 1899-12-30.
export function excelSerialToISO(n) {
  if (!(n > 20000 && n < 80000)) return null;
  const ms = Math.round((Math.floor(n) - 25569) * 86400000);
  const dt = new Date(ms);
  return ymd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

// Dates: returns { date: 'YYYY-MM-DD', time: minutes after midnight or null } or null.
// US month-first order is assumed for slashed dates, as SimplePractice is a US product.
export function parseDateTime(v) {
  if (v instanceof Date && !isNaN(v)) {
    return { date: ymd(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate()), time: null };
  }
  if (typeof v === 'number') {
    const date = excelSerialToISO(v);
    if (!date) return null;
    const frac = v - Math.floor(v);
    return { date, time: frac > 0 ? Math.round(frac * 1440) : null };
  }
  if (isBlank(v)) return null;
  let s = cleanText(v);
  let time = null;
  // Pull a time off the end: "10:00 AM", "14:30", "10am", "T09:00:00"
  const tm = s.match(/(?:^|[\sT,@]+)(\d{1,2})(?::(\d{2}))?(?::\d{2}(?:\.\d+)?)?\s*([AaPp]\.?[Mm]\.?)?\s*(?:[A-Z]{2,4}|Z|[+-]\d{2}:?\d{2})?$/);
  if (tm && (tm[2] !== undefined || tm[3])) {
    let h = parseInt(tm[1], 10);
    const mi = tm[2] ? parseInt(tm[2], 10) : 0;
    const ap = tm[3] ? tm[3].toLowerCase()[0] : null;
    if (ap === 'p' && h < 12) h += 12;
    if (ap === 'a' && h === 12) h = 0;
    if (h < 24 && mi < 60) {
      time = h * 60 + mi;
      s = s.slice(0, tm.index).trim().replace(/[,@T]$/, '').trim();
    }
  }
  let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) {
    const date = ymd(+m[1], +m[2], +m[3]);
    return date ? { date, time } : null;
  }
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/))) {
    let y = +m[3]; if (y < 100) y += 2000;
    let mo = +m[1], d = +m[2];
    if (mo > 12 && d <= 12) { const t = mo; mo = d; d = t; } // clearly day-first
    const date = ymd(y, mo, d);
    return date ? { date, time } : null;
  }
  // "Jan 5, 2026", "January 5 2026", "Mon, Jan 5, 2026", "5 Jan 2026"
  const words = s.toLowerCase().replace(/,/g, ' ').replace(/\./g, ' ').split(/\s+/).filter(Boolean)
    .filter(w => !/^(mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)(day)?$/.test(w));
  let mo = null, d = null, y = null;
  for (const w of words) {
    if (MONTHS[w] && mo === null) mo = MONTHS[w];
    else if (/^\d{4}$/.test(w)) y = +w;
    else if (/^\d{1,2}(st|nd|rd|th)?$/.test(w) && d === null) d = parseInt(w, 10);
    else return null;
  }
  if (mo && d && y) { const date = ymd(y, mo, d); return date ? { date, time } : null; }
  return null;
}

export function parseDate(v) { const r = parseDateTime(v); return r ? r.date : null; }

// Months for the Income report: "January 2026", "Jan 2026", "01/2026", "2026-01", or a full date.
export function parseMonth(v) {
  if (typeof v === 'number') { const d = excelSerialToISO(v); return d ? d.slice(0, 7) : null; }
  if (isBlank(v)) return null;
  const s = cleanText(v).toLowerCase().replace(/,/g, ' ');
  let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})$/))) return +m[2] >= 1 && +m[2] <= 12 ? `${m[1]}-${pad(+m[2])}` : null;
  if ((m = s.match(/^(\d{1,2})[/-](\d{4})$/))) return +m[1] >= 1 && +m[1] <= 12 ? `${m[2]}-${pad(+m[1])}` : null;
  if ((m = s.match(/^([a-z]+)\.?\s+(\d{4})$/)) && MONTHS[m[1]]) return `${m[2]}-${pad(MONTHS[m[1]])}`;
  const d = parseDate(v);
  return d ? d.slice(0, 7) : null;
}

// Appointment statuses, matched loosely. Returns one of
// 'show', 'noshow', 'late', 'canceled', 'clinician', or null.
export function parseStatus(v) {
  if (isBlank(v)) return null;
  const s = cleanText(v).toLowerCase().replace(/[-_]/g, ' ').replace(/cancelled/g, 'canceled').replace(/\s+/g, ' ');
  if (s === 'show' || s === 'showed' || s === 'attended' || s === 'completed' || s === 'arrived') return 'show';
  if (s === 'no show' || s === 'noshow' || s === 'no showed' || s === 'did not show' || s === 'dns') return 'noshow';
  if (/^late cancel(ed|lation)?$/.test(s)) return 'late';
  if (/^(clinician|provider|therapist|practitioner) cancel(ed|lation)?$/.test(s)) return 'clinician';
  if (/^cancel(ed|lation)?$/.test(s) || s === 'client canceled') return 'canceled';
  return null;
}

// Client status from the Client details report.
export function parseClientStatus(v) {
  const s = cleanText(v).toLowerCase();
  if (['active', 'inactive', 'prospective', 'archived'].includes(s)) return s;
  return null;
}

// Header text, simplified for matching: lower case, no punctuation, single spaces.
export function normHeader(h) {
  return cleanText(h).toLowerCase().replace(/[.:#*()"'’?]/g, '').replace(/[-_/]/g, ' ').replace(/\s+/g, ' ').trim();
}

// ---------- Date arithmetic on 'YYYY-MM-DD' strings (always UTC, so time zones never shift a day) ----------
export function isoToDays(iso) { const [y, m, d] = iso.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); }
export function daysToISO(n) { const dt = new Date(n * 86400000); return ymd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()); }
export function weekday(iso) { return (new Date(isoToDays(iso) * 86400000).getUTCDay() + 6) % 7; } // 0 = Monday
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
