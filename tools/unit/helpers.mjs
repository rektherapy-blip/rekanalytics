// Shared helpers for the Node tests. Loads the tool's own modules from the site folder.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Papa from 'papaparse';

globalThis.Papa = Papa;
const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..', '..');
export const TD = path.join(ROOT, 'test-data');
const lib = path.join(ROOT, 'practice-insights', 'assets', 'lib');
export const files = await import(path.join(lib, 'files.js'));
export const reports = await import(path.join(lib, 'reports.js'));
export const metrics = await import(path.join(lib, 'metrics.js'));
export const values = await import(path.join(lib, 'values.js'));

export async function read(file) {
  const buf = fs.readFileSync(file);
  return files.readFile(path.basename(file), buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}

// Reads every report file of one format in a scenario folder into the tool's data shape.
export async function loadScenario(name, ext = 'csv') {
  const folder = path.join(TD, name);
  const data = {};
  const found = [];
  for (const f of fs.readdirSync(folder).filter(f => f.endsWith('.' + ext)).sort()) {
    const file = await read(path.join(folder, f));
    if (!file.det.type) throw new Error(`${name}/${f} was not recognized`);
    if (file.det.missing.length) throw new Error(`${name}/${f} is missing ${file.det.missing.join(', ')}`);
    const out = files.buildRecords(file);
    data[file.det.type] = out.records;
    found.push({ file: f, type: file.det.type, skipped: out.skipped });
  }
  return { data, found };
}

export function answerKey(name) {
  return JSON.parse(fs.readFileSync(path.join(TD, name, 'answer-key.json'), 'utf8'));
}

export function close(actual, expected, label, tol = 1e-4) {
  if (expected === null || expected === undefined) {
    if (actual !== null && actual !== undefined) throw new Error(`${label}: expected nothing, got ${actual}`);
    return;
  }
  if (typeof expected === 'string') { if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`); return; }
  if (typeof actual !== 'number' || Math.abs(actual - expected) > tol + 1e-9 * Math.abs(expected)) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`);
  }
}
