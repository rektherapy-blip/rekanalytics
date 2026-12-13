// Practice Insights: a small reader for Excel (.xlsx) files.
// An .xlsx file is a zip archive of XML files. We read the first worksheet's cells and nothing else:
// no formulas are run, no macros, no external links, no images.
// Uses the browser's built-in DecompressionStream, so no outside library is needed.

const td = new TextDecoder('utf-8');

function u16(b, o) { return b[o] | (b[o + 1] << 8); }
function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }

export function looksLikeZip(bytes) { return bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04; }

function listEntries(b) {
  // Find the end-of-central-directory record.
  let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) {
    if (b[i] === 0x50 && b[i + 1] === 0x4b && b[i + 2] === 0x05 && b[i + 3] === 0x06) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('not-zip');
  const count = u16(b, eocd + 10);
  let p = u32(b, eocd + 16);
  const entries = new Map();
  for (let i = 0; i < count; i++) {
    if (u32(b, p) !== 0x02014b50) throw new Error('bad-zip');
    const method = u16(b, p + 10);
    const csize = u32(b, p + 20);
    const nlen = u16(b, p + 28), elen = u16(b, p + 30), clen = u16(b, p + 32);
    const local = u32(b, p + 42);
    const name = td.decode(b.subarray(p + 46, p + 46 + nlen));
    entries.set(name, { method, csize, local });
    p += 46 + nlen + elen + clen;
  }
  return entries;
}

async function inflateRaw(data) {
  const ds = new DecompressionStream('deflate-raw');
  const stream = new Blob([data]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function readEntry(b, entries, name) {
  const e = entries.get(name);
  if (!e) return null;
  const p = e.local;
  if (u32(b, p) !== 0x04034b50) throw new Error('bad-zip');
  const start = p + 30 + u16(b, p + 26) + u16(b, p + 28);
  const raw = b.subarray(start, start + e.csize);
  if (e.method === 0) return td.decode(raw);
  if (e.method === 8) return td.decode(await inflateRaw(raw));
  throw new Error('unsupported-zip');
}

function decodeXml(s) {
  return s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-fA-F]+);/g, (m, e) => {
    if (e === 'lt') return '<'; if (e === 'gt') return '>'; if (e === 'amp') return '&';
    if (e === 'quot') return '"'; if (e === 'apos') return "'";
    return String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  });
}

function textOf(xml) {
  // Join every <t> run, as rich text splits a string into several runs.
  let out = '';
  const re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t(?:\s[^>]*)?\/>/g;
  let m;
  while ((m = re.exec(xml))) out += m[1] ? decodeXml(m[1]) : '';
  return out;
}

function colIndex(ref) {
  let n = 0;
  for (const ch of ref) { const c = ch.charCodeAt(0); if (c < 65 || c > 90) break; n = n * 26 + (c - 64); }
  return n - 1;
}

// Returns the first worksheet as an array of rows, each an array of cell values
// (strings, numbers or booleans). Dates stay as Excel serial numbers; the column
// meaning decides later whether a number is a date.
export async function readXlsx(arrayBuffer) {
  const b = new Uint8Array(arrayBuffer);
  if (!looksLikeZip(b)) throw new Error('not-zip');
  const entries = listEntries(b);
  if (!entries.has('xl/workbook.xml')) throw new Error('not-xlsx');

  // Find the first sheet's file through the workbook relationships.
  let sheetPath = 'xl/worksheets/sheet1.xml';
  const wb = await readEntry(b, entries, 'xl/workbook.xml');
  const rels = await readEntry(b, entries, 'xl/_rels/workbook.xml.rels');
  const first = wb && wb.match(/<sheet\b[^>]*\br:id="([^"]+)"/);
  if (first && rels) {
    const rel = rels.match(new RegExp(`<Relationship\\b[^>]*\\bId="${first[1]}"[^>]*>`));
    const target = rel && rel[0].match(/Target="([^"]+)"/);
    if (target) sheetPath = target[1].startsWith('/') ? target[1].slice(1) : 'xl/' + target[1].replace(/^\.\//, '');
  }
  const sheet = await readEntry(b, entries, sheetPath);
  if (!sheet) throw new Error('not-xlsx');

  const shared = [];
  const sst = await readEntry(b, entries, 'xl/sharedStrings.xml');
  if (sst) {
    const re = /<si>([\s\S]*?)<\/si>|<si\/>/g;
    let m;
    while ((m = re.exec(sst))) shared.push(m[1] ? textOf(m[1]) : '');
  }

  const rows = [];
  const rowRe = /<row\b([^>]*)>([\s\S]*?)<\/row>|<row\b([^>]*)\/>/g;
  const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
  let rm;
  let nextRow = 0;
  while ((rm = rowRe.exec(sheet))) {
    const attrs = rm[1] || rm[3] || '';
    const rAttr = attrs.match(/\br="(\d+)"/);
    const rIdx = rAttr ? parseInt(rAttr[1], 10) - 1 : nextRow;
    nextRow = rIdx + 1;
    const row = [];
    let cm;
    let nextCol = 0;
    const body = rm[2] || '';
    cellRe.lastIndex = 0;
    while ((cm = cellRe.exec(body))) {
      const ca = cm[1];
      const ref = ca.match(/\br="([A-Z]+)\d+"/);
      const ci = ref ? colIndex(ref[1]) : nextCol;
      nextCol = ci + 1;
      const type = (ca.match(/\bt="(\w+)"/) || [])[1] || 'n';
      const inner = cm[2] || '';
      const vm = inner.match(/<v>([\s\S]*?)<\/v>/);
      let val = '';
      if (type === 's') val = vm ? (shared[parseInt(vm[1], 10)] ?? '') : '';
      else if (type === 'inlineStr') val = textOf(inner);
      else if (type === 'str') val = vm ? decodeXml(vm[1]) : '';
      else if (type === 'b') val = vm ? vm[1] === '1' : '';
      else if (type === 'e') val = '';
      else if (vm) { const n = parseFloat(vm[1]); val = Number.isFinite(n) ? n : decodeXml(vm[1]); }
      row[ci] = val;
    }
    for (let i = 0; i < row.length; i++) if (row[i] === undefined) row[i] = '';
    rows[rIdx] = row;
  }
  for (let i = 0; i < rows.length; i++) if (!rows[i]) rows[i] = [];
  return rows;
}
