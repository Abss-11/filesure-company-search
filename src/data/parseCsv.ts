import type { Company } from '../types.ts';

const HEADERS = [
  'company_number', 'name', 'old_name', 'state',
  'incorporated', 'status', 'paid_up_capital_inr',
] as const;

/** Splits CSV text into rows of cells. Handles quoted cells and CRLF. */
function toRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell !== '' || row.length > 0) { row.push(cell); rows.push(row); }
  return rows;
}

export function parseCompanies(text: string): Company[] {
  const [header = [], ...rows] = toRows(text);
  if (header.join(',') !== HEADERS.join(',')) {
    throw new Error(`Unexpected CSV header: ${header.join(',')}`);
  }
  return rows.map((r, i) => {
    const capital = Number(r[6]);
    if (r.length !== HEADERS.length || !r[6] || !Number.isFinite(capital)) {
      throw new Error(`Bad CSV row ${i + 2}`);
    }
    const [company_number, name, old_name, state, incorporated, status] =
      r as [string, string, string, string, string, string];
    return { company_number, name, old_name, state, incorporated, status, paid_up_capital_inr: capital };
  });
}
