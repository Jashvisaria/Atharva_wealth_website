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
  const request = h => fetch(`${url}/rest/v1/${path}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  let r = await request(headers);
  // Same fallback as Storage: some projects reject an sb_ key sent as `apikey` only. A 401/403 means nothing
  // was written, so repeating a POST/PATCH/DELETE is safe. If the retry is also refused, report the first
  // answer (the Bearer attempt tends to fail with a less useful "Invalid JWT").
  if (key.startsWith('sb_') && [401, 403].includes(r.status)) {
    const retry = await request({ ...headers, Authorization: `Bearer ${key}` });
    if (![401, 403].includes(retry.status)) r = retry;
  }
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

// Storage can be stricter than PostgREST about non-JWT keys. SUPABASE_STORAGE_KEY (optional) lets you point
// Storage at a legacy service_role JWT while everything else keeps using an sb_secret_ key.
// For sb_ keys we try `apikey` only first (as documented), then `apikey` + Bearer, and report both outcomes.
export async function uploadPublicImage(filename, buffer, contentType) {
  const { url, key: mainKey } = cfg();
  const key = unquote(process.env.SUPABASE_STORAGE_KEY) || mainKey;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'blog-images';
  const modes = key.startsWith('sb_')
    ? [['apikey-only', { apikey: key }], ['apikey+bearer', { apikey: key, Authorization: `Bearer ${key}` }]]
    : [['apikey+bearer', authHeaders(key)]];
  const attempts = [];
  let last = null;
  for (const [mode, auth] of modes) {
    const r = await fetch(`${url}/storage/v1/object/${bucket}/${filename}`, {
      method: 'POST',
      headers: { ...auth, 'Content-Type': contentType, 'x-upsert': 'false' },
      body: buffer,
    });
    if (r.ok) return `${url}/storage/v1/object/public/${bucket}/${filename}`;
    const text = await r.text().catch(() => '');
    let data = null;
    try { data = JSON.parse(text); } catch { data = { message: text.slice(0, 200) }; }
    attempts.push(`${mode}: HTTP ${r.status} ${(data && (data.message || data.error)) || ''}`.trim());
    last = { r, data };
    if (![400, 401, 403].includes(r.status)) break; // only auth-shaped failures are worth retrying
  }
  const e = new Error(`Storage upload to bucket "${bucket}" failed. ${attempts.join(' ; ')}`);
  e.status = 502;
  e.upstreamStatus = last.r.status;
  e.detail = last.data;
  throw e;
}
