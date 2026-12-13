// Practice Insights: reading a dropped file into rows, entirely in memory.
// Nothing here sends, saves or caches anything.

import { readXlsx, looksLikeZip } from './xlsx.js';
import { isBlank } from './values.js';
import { detectReport, extractRecords, mappingFor, REPORTS } from './reports.js';

export class FriendlyError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const IMAGE_SIGS = [
  [0x89, 0x50, 0x4e, 0x47], // PNG
  [0xff, 0xd8, 0xff], // JPEG
  [0x47, 0x49, 0x46, 0x38], // GIF
  [0x25, 0x50, 0x44, 0x46], // PDF
  [0x52, 0x49, 0x46, 0x46] // WEBP/RIFF
];

function startsWith(bytes, sig) { return sig.every((b, i) => bytes[i] === b); }

function csvRows(text) {
  const Papa = globalThis.Papa;
  if (!Papa) throw new Error('CSV reader missing');
  const res = Papa.parse(text.replace(/^﻿/, ''), { skipEmptyLines: false, dynamicTyping: false });
  return res.data;
}

// Turns file bytes into an array of rows. `name` is used only to pick a reader.
export async function bytesToRows(name, arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  if (bytes.length === 0) throw new FriendlyError('empty', 'This file is empty. Try exporting the report again.');
  if (IMAGE_SIGS.some(s => startsWith(bytes, s))) {
    throw new FriendlyError('not-spreadsheet', 'This file is a picture or PDF, not a spreadsheet. In SimplePractice, use Download CSV or Download XLSX.');
  }
  if (looksLikeZip(bytes)) {
    try { return await readXlsx(arrayBuffer); } catch (e) {
      throw new FriendlyError('bad-excel', 'We could not open this Excel file. Try the CSV download of the same report instead.');
    }
  }
  if (/\.xls$/i.test(name) && bytes[0] === 0xd0 && bytes[1] === 0xcf) {
    throw new FriendlyError('old-excel', 'This is an older Excel format (.xls). Please use Download XLSX or Download CSV in SimplePractice.');
  }
  const sample = bytes.subarray(0, Math.min(bytes.length, 4096));
  let zeros = 0;
  for (const b of sample) if (b === 0) zeros++;
  if (zeros > 2) throw new FriendlyError('not-spreadsheet', 'This file is not a spreadsheet we can read. In SimplePractice, use Download CSV or Download XLSX.');
  const text = new TextDecoder('utf-8').decode(bytes);
  const rows = csvRows(text);
  if (!rows.some(r => r.some(c => String(c).trim() !== ''))) throw new FriendlyError('empty', 'This file is empty. Try exporting the report again.');
  return rows;
}

// Reads one file and works out which report it is.
// Returns { name, rows, det } where det.type is null when we could not tell.
export async function readFile(name, arrayBuffer) {
  const rows = await bytesToRows(name, arrayBuffer);
  const det = detectReport(rows);
  if (det.type === null) {
    if (det.reason === 'no-headers') throw new FriendlyError('no-headers', 'We could not find column names in this file. It may be empty or not a SimplePractice report.');
    return { name, rows, det };
  }
  return { name, rows, det };
}

// Builds clean records from a file whose columns are all matched.
export function buildRecords(file) {
  if (!file.det.type || file.det.missing.length) throw new Error('columns not matched');
  if (!file.rows.slice(file.det.headerIdx + 1).some(r => (r || []).some(v => !isBlank(v)))) throw new FriendlyError('no-rows', `This ${REPORTS[file.det.type].name} report has column names but no rows. Check the date range and filters, then export again.`);
  const out = extractRecords(file.rows, file.det);
  if (!out.records.length) throw new FriendlyError('no-rows', `We found the ${REPORTS[file.det.type].name} report, but none of its rows could be read. Check the date range, then export again.`);
  return out;
}

export { mappingFor };
