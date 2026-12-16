// Minimal Supabase REST/Storage client using the service-role key. Server-side only.
function cfg() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !key) {
    const e = new Error('Supabase is not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).');
    e.status = 503;
    throw e;
  }
  return { url, key };
}

export function supabaseConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function sb(path, { method = 'GET', body, prefer } = {}) {
  const { url, key } = cfg();
  const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  if (prefer) headers.Prefer = prefer;
  const r = await fetch(`${url}/rest/v1/${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!r.ok) {
    const e = new Error((data && data.message) || `Supabase error ${r.status}`);
    e.status = r.status === 409 ? 409 : 502;
    e.detail = data;
    throw e;
  }
  return data;
}

export async function uploadPublicImage(filename, buffer, contentType) {
  const { url, key } = cfg();
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'blog-images';
  const r = await fetch(`${url}/storage/v1/object/${bucket}/${filename}`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': contentType, 'x-upsert': 'false' },
    body: buffer,
  });
  if (!r.ok) {
    const e = new Error('Image upload failed');
    e.status = 502;
    throw e;
  }
  return `${url}/storage/v1/object/public/${bucket}/${filename}`;
}
