export function send(res, status, body, headers = {}) {
  res.statusCode = status;
  const isJson = typeof body !== 'string';
  res.setHeader('Content-Type', isJson ? 'application/json; charset=utf-8' : (headers['Content-Type'] || 'text/html; charset=utf-8'));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [k, v] of Object.entries(headers)) if (k !== 'Content-Type') res.setHeader(k, v);
  res.end(isJson ? JSON.stringify(body) : body);
}

export function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed.join(', '));
  send(res, 405, { error: 'Method not allowed' });
}

export function body(req) {
  const b = req.body;
  if (b && typeof b === 'object') return b;
  if (typeof b === 'string') {
    try { return JSON.parse(b); } catch { return {}; }
  }
  return {};
}

export function clientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '');
  return fwd.split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
}

// Best-effort per-instance rate limit (serverless instances are short lived, so this only blunts bursts).
const buckets = new Map();
export function rateLimited(key, max, windowMs) {
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter(t => now - t < windowMs);
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) buckets.clear();
  return hits.length > max;
}
