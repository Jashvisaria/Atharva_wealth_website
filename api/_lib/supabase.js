// Minimal Supabase REST/Storage client using the service-role key. Server-side only.
// Env values are often pasted with quotes/newlines or a "/rest/v1" suffix; normalise them.
const unquote = v => String(v || '').trim().replace(/^["']|["']$/g, '').trim();

function cfg() {
  const url = unquote(process.env.SUPABASE_URL).replace(/\/(rest|storage)\/v1.*$/, '').replace(/\/+$/, '');
  const key = unquote(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) {
    const e = new Error('Supabase is not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).');
    e.status = 503;
    throw e;
  }
  return { url, key };
}

// Legacy service_role keys are JWTs (eyJ...) and are sent as both `apikey` and `Authorization: Bearer`.
// New secret keys (sb_secret_...) are NOT JWTs: PostgREST/Storage reject them as a Bearer token
// ("Invalid JWT"), so they must go in `apikey` only; the Supabase gateway issues the internal JWT itself.
export function authHeaders(key) {
  return key.startsWith('sb_') ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
}

export function supabaseConfigured() {
  return Boolean(unquote(process.env.SUPABASE_URL) && unquote(process.env.SUPABASE_SERVICE_ROLE_KEY));
}

export async function sb(path, { method = 'GET', body, prefer } = {}) {
  const { url, key } = cfg();
  const headers = { ...authHeaders(key), 'Content-Type': 'application/json' };
  if (prefer) headers.Prefer = prefer;
  const r = await fetch(`${url}/rest/v1/${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!r.ok) {
    const e = new Error((data && data.message) || `Supabase error ${r.status}`);
    e.status = r.status === 409 ? 409 : 502;
    e.upstreamStatus = r.status;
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
    headers: { ...authHeaders(key), 'Content-Type': contentType, 'x-upsert': 'false' },
    body: buffer,
  });
  if (!r.ok) {
    const text = await r.text().catch(() => '');
    let data = null;
    try { data = JSON.parse(text); } catch { data = { message: text.slice(0, 200) }; }
    const e = new Error(`Storage upload to bucket "${bucket}" failed (${r.status}): ${(data && (data.message || data.error)) || 'no detail'}`);
    e.status = 502;
    e.upstreamStatus = r.status;
    e.detail = data;
    throw e;
  }
  return `${url}/storage/v1/object/public/${bucket}/${filename}`;
}
