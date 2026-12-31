import { applyFilters, errorResponse, json, loadComplaints } from './_lib/complaints.js';

export async function GET(request) {
  try {
    const params = new URL(request.url).searchParams;
    const { complaints, skipped, diambil } = await loadComplaints();
    const data = applyFilters(complaints, params);
    return json({ total: data.length, baris_dilewati: skipped, diambil, data });
  } catch (error) {
    return errorResponse(error);
  }
}
