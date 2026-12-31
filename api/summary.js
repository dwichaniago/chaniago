import { GROUPS, HttpError, applyFilters, errorResponse, json, loadComplaints } from './_lib/complaints.js';

const EMPTY = '(Tidak tercatat)';

export async function GET(request) {
  try {
    const params = new URL(request.url).searchParams;
    const group = (params.get('group') || 'tipe').trim();
    if (!GROUPS.includes(group)) throw new HttpError(400, `Parameter group harus salah satu dari: ${GROUPS.join(', ')}`);

    const { complaints, diambil } = await loadComplaints();
    const data = applyFilters(complaints, params);

    const hubs = [...new Set(data.map(c => c.hub || EMPTY))].sort((a, b) => b.localeCompare(a, 'id'));
    const perHub = Object.fromEntries(hubs.map(h => [h, 0]));
    const groups = new Map();

    for (const c of data) {
      const hub = c.hub || EMPTY;
      const key = c[group] || EMPTY;
      perHub[hub]++;
      if (!groups.has(key)) groups.set(key, { nama: key, total: 0, per_hub: Object.fromEntries(hubs.map(h => [h, 0])) });
      const g = groups.get(key);
      g.total++;
      g.per_hub[hub]++;
    }

    const rows = [...groups.values()].sort((a, b) =>
      group === 'tanggal' ? a.nama.localeCompare(b.nama) : b.total - a.total || a.nama.localeCompare(b.nama, 'id'),
    );
    for (const r of rows) r.persen = data.length ? Math.round((r.total / data.length) * 1000) / 10 : 0;

    return json({ group, total: data.length, per_hub: perHub, diambil, data: rows });
  } catch (error) {
    return errorResponse(error);
  }
}
