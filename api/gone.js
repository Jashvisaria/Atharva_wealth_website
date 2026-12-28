// Retired URLs: vercel.json rewrites them here so they answer 410 Gone instead of redirecting.
export default function handler(req, res) {
  res.statusCode = 410;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end('410 Gone');
}
