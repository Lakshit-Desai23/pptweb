// Reading Excel: any column names; finds the header row by itself.
import * as XLSX from 'xlsx';

export async function readWorkbook(file) {
  const buf = await file.arrayBuffer();
  return XLSX.read(buf, { type: 'array', cellDates: true });
}

const pad = (n) => String(n).padStart(2, '0');

export function fmt(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) {
    if (isNaN(v)) return '';
    const d = new Date(v.getTime() + 60000); // SheetJS date rounding
    return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
  }
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(+v.toFixed(6));
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  return String(v).replace(/\s+/g, ' ').trim();
}

export function loadTable(wb, sheetName) {
  const ws = wb.Sheets[sheetName || wb.SheetNames[0]];
  if (!ws || !ws['!ref']) return { headers: [], records: [] };
  const range = XLSX.utils.decode_range(ws['!ref']);
  const rows = [];
  for (let r = range.s.r; r <= range.e.r; r++) {
    const row = [];
    for (let c = range.s.c; c <= range.e.c; c++) {
      const cell = ws[XLSX.utils.encode_cell({ r, c })];
      let v = cell ? cell.v : null;
      const link = cell && cell.l && cell.l.Target;
      if (link && /^https?:/i.test(link)) v = link;
      row.push(fmt(v));
    }
    rows.push(row);
  }
  let head = rows.slice(0, 20).findIndex((r) => r.filter(Boolean).length >= 2);
  if (head < 0) head = 0;
  const cols = [];
  const seen = {};
  (rows[head] || []).forEach((h, i) => {
    if (!h) return;
    seen[h] = (seen[h] || 0) + 1;
    cols.push([i, seen[h] === 1 ? h : `${h} (${seen[h]})`]);
  });
  const headers = cols.map((c) => c[1]);
  const records = [];
  for (const r of rows.slice(head + 1)) {
    const rec = {};
    let any = false;
    for (const [i, h] of cols) {
      rec[h] = r[i] || '';
      if (rec[h]) any = true;
    }
    if (any) records.push(rec);
  }
  return { headers, records };
}

// Words for recognising columns (English + Gujarati + Hindi)
const GUESS = {
  name: [['player name', 'full name', 'ખેલાડીનું નામ', 'ખેલાડી નું નામ', 'खिलाड़ी का नाम', 'name', 'નામ', 'नाम'],
    ['school', 'શાળા', 'team', 'ટીમ', 'shirt', 'ટિશર્ટ', 'ટીશર્ટ', 'jersey', 'village', 'father', 'પિતા', 'file']],
  photo: [['photo', 'ફોટો', 'फोटो', 'image', 'pic'], []],
  category: [['category', 'role', 'બેટ્સમેન', 'બોલર', 'રાઉન્ડર', 'type', 'પ્રકાર'], []],
  id: [['player id', 'sr', 'no', 'id', 'ક્રમ', 'નંબર'], ['mobile', 'મોબાઇલ', 'phone', 'ટિશર્ટ', 'ટીશર્ટ', 'jersey', 'shirt']],
};
const SKIP = ['timestamp', 'mobile', 'મોબાઇલ', 'મોબાઈલ', 'phone', 'फोन', 'consent', 'email', 'ઈમેલ', 'photo', 'ફોટો', 'સંમતિ'];

export function guess(headers, records) {
  const low = Object.fromEntries(headers.map((h) => [h, h.toLowerCase()]));
  const used = new Set();
  const pick = {};
  for (const slot of ['photo', 'name', 'category', 'id']) {
    const [words, bad] = GUESS[slot];
    let choice = null;
    outer: for (const w of words) {
      for (const h of headers) {
        if (used.has(h) || bad.some((b) => low[h].includes(b))) continue;
        const hit = slot === 'id' && w.length <= 3 ? low[h] === w : low[h].includes(w);
        if (hit) { choice = h; break outer; }
      }
    }
    if (slot === 'photo' && !choice && records.length) {
      choice = headers.find((h) => records.filter((r) => /^https?:/.test(r[h])).length > records.length / 2) || null;
    }
    if (choice) { used.add(choice); pick[slot] = choice; }
  }
  pick.details = headers.filter((h) => !used.has(h) && !SKIP.some((s) => low[h].includes(s))).slice(0, 6);
  return pick;
}
