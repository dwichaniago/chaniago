const DEFAULT_SHEET_ID = '1KCo45iCVUoKDUyzQHRKGG9bPo8j9v58itBFnbFI8xGg';
const CACHE_MS = 60_000;

// Kolom K (nama_customer) sengaja tidak diminta. Urutan kolom di spreadsheet jangan diubah.
const QUERY = 'select A,B,C,D,F,G,H,I,L,M,N';

const COLUMNS = {
  date_key: 'tanggal',
  hub_name: 'hub',
  no_invoice: 'invoice',
  tipe_complaint: 'tipe',
  brand_name: 'brand',
  product_type_name: 'produk',
  nama_sku: 'sku',
  detail_cases_and_cs_action_item: 'detail',
  picker_name: 'picker',
  driver_name: 'driver',
  alasan_complaint: 'alasan',
};

export const GROUPS = ['tipe', 'alasan', 'tanggal', 'hub', 'produk', 'brand', 'sku', 'picker', 'driver'];
const EXACT_FILTERS = ['tipe', 'produk', 'brand', 'picker', 'driver'];

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sheetUrl() {
  const id = (process.env.SHEET_ID || DEFAULT_SHEET_ID).trim();
  const gid = (process.env.SHEET_GID || '').trim();
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(id)) throw new HttpError(500, 'SHEET_ID tidak valid');
  if (gid && !/^\d{1,12}$/.test(gid)) throw new HttpError(500, 'SHEET_GID harus berupa angka');
  const params = new URLSearchParams({ headers: '1', tqx: 'out:json', tq: QUERY });
  if (gid) params.set('gid', gid);
  return `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?${params}`;
}

const pad = n => String(n).padStart(2, '0');

function isoDate(value) {
  const v = String(value ?? '').trim();
  let m;
  if ((m = v.match(/^Date\((\d+),(\d+),(\d+)/))) return `${m[1]}-${pad(+m[2] + 1)}-${pad(m[3])}`;
  if ((m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  if ((m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return `${m[3]}-${pad(m[1])}-${pad(m[2])}`;
  return '';
}

const clean = v => String(v ?? '').replace(/\u00c2?\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

function normalize(labels, rows) {
  const missing = Object.keys(COLUMNS).filter(k => !labels.includes(k));
  if (missing.length) throw new HttpError(502, `Kolom tidak ditemukan di spreadsheet: ${missing.join(', ')}`);

  const complaints = [];
  const cases = new Map();
  let skipped = 0;

  for (const row of rows) {
    const item = {};
    labels.forEach((label, i) => {
      if (COLUMNS[label]) item[COLUMNS[label]] = clean(row[i]);
    });
    if (!Object.values(item).some(Boolean)) continue;
    item.tanggal = isoDate(item.tanggal);
    if (!item.tanggal) {
      skipped++;
      continue;
    }
    item.invoice = item.invoice.replace(/[ -]+$/, '');
    item.kasus_utama = false;
    complaints.push(item);

    const key = `${item.invoice}|${item.sku}`;
    if (!cases.has(key)) cases.set(key, []);
    cases.get(key).push(item);
  }

  // Tiket pertama per invoice + SKU menjadi kasus utama; tiket lanjutan kalah bila tanggalnya sama.
  const rank = c => c.tanggal + (/lanjutan|ticket|closing/i.test(c.detail) ? 1 : 0);
  for (const list of cases.values()) {
    list.reduce((a, b) => (rank(b) < rank(a) ? b : a)).kasus_utama = true;
  }

  return { complaints, skipped };
}

let cache = null;
let pending = null;

async function fetchSheet() {
  const res = await fetch(sheetUrl(), { signal: AbortSignal.timeout(20_000), redirect: 'follow' });
  const text = await res.text();
  const start = text.indexOf('setResponse(');
  if (!res.ok || start === -1) {
    throw new HttpError(502, 'Spreadsheet tidak bisa dibaca. Pastikan aksesnya "Siapa saja yang memiliki link" (Viewer).');
  }
  const json = JSON.parse(text.slice(start + 'setResponse('.length, text.lastIndexOf(')')));
  if (json.status === 'error') {
    throw new HttpError(502, json.errors?.[0]?.detailed_message || 'Spreadsheet menolak permintaan');
  }
  const labels = json.table.cols.map(c => String(c.label || '').trim());
  const rows = json.table.rows.map(r => (r.c || []).map(c => (c ? c.v ?? c.f ?? '' : '')));
  return { ...normalize(labels, rows), diambil: new Date().toISOString() };
}

export async function loadComplaints() {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data;
  pending ??= fetchSheet()
    .then(data => {
      cache = { at: Date.now(), data };
      return data;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

function param(params, name, max = 200) {
  const v = (params.get(name) || '').trim();
  if (v.length > max) throw new HttpError(400, `Parameter ${name} terlalu panjang`);
  return v;
}

export function applyFilters(complaints, params) {
  const hub = param(params, 'hub').toLowerCase();
  const from = param(params, 'from', 10);
  const to = param(params, 'to', 10);
  for (const [name, v] of [['from', from], ['to', to]]) {
    if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new HttpError(400, `Parameter ${name} harus berformat YYYY-MM-DD`);
  }
  const unik = param(params, 'unik', 5);
  if (unik && !['0', '1', 'true', 'false'].includes(unik)) throw new HttpError(400, 'Parameter unik harus 1 atau 0');
  const onlyUnique = unik === '1' || unik === 'true';
  const exact = EXACT_FILTERS.map(k => [k, param(params, k)]).filter(([, v]) => v);

  return complaints.filter(
    c =>
      (!hub || c.hub.toLowerCase().includes(hub)) &&
      (!from || c.tanggal >= from) &&
      (!to || c.tanggal <= to) &&
      (!onlyUnique || c.kasus_utama) &&
      exact.every(([k, v]) => c[k] === v),
  );
}

export function json(body, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': status === 200 ? 'private, max-age=60' : 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export function errorResponse(error) {
  const status = error instanceof HttpError ? error.status : 502;
  const message = error instanceof HttpError ? error.message : 'Gagal mengambil data spreadsheet';
  if (!(error instanceof HttpError)) console.error('[complaints]', error);
  return json({ error: message }, status);
}
