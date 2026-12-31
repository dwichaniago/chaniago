// Password untuk seluruh situs dan API. Aktif hanya bila DASHBOARD_PASSWORD diisi di Vercel.
export default function middleware(request) {
  const password = process.env.DASHBOARD_PASSWORD;
  if (!password) return;
  const [scheme, value] = (request.headers.get('authorization') || '').split(' ');
  if (scheme === 'Basic' && value) {
    try {
      const text = new TextDecoder().decode(Uint8Array.from(atob(value), c => c.charCodeAt(0)));
      if (text.slice(text.indexOf(':') + 1) === password) return;
    } catch { /* header tidak valid */ }
  }
  return new Response('Perlu password', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Dashboard Complaint", charset="UTF-8"', 'Cache-Control': 'no-store' } });
}
