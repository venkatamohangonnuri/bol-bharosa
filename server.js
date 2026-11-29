// Bol-Bharosa server: serves the app and proxies AI calls to Gemini so the API key never reaches the browser.
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 3000;
const KEY = process.env.GEMINI_API_KEY || '';
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const hits = new Map();
const limited = ip => { const n = Date.now(), a = (hits.get(ip) || []).filter(t => n - t < 60000); a.push(n); hits.set(ip, a); return a.length > 30; };
const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };

http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  if (req.method === 'GET' && url === '/api/health') return send(res, 200, { ai: !!KEY });

  if (req.method === 'POST' && url === '/api/ai') {
    if (!KEY) return send(res, 503, { error: 'no_key' });
    if (limited(req.socket.remoteAddress)) return send(res, 429, { error: 'slow_down' });
    let body = '', size = 0;
    for await (const c of req) { size += c.length; if (size > 4e6) return send(res, 413, { error: 'too_large' }); body += c; }
    let d; try { d = JSON.parse(body); } catch (e) { return send(res, 400, { error: 'bad_json' }); }
    const { prompt, image, mime, json } = d;
    if (typeof prompt !== 'string' || !prompt || prompt.length > 6000) return send(res, 400, { error: 'bad_prompt' });
    const parts = [{ text: prompt }];
    if (image && typeof image === 'string') parts.push({ inline_data: { mime_type: mime === 'image/png' ? 'image/png' : 'image/jpeg', data: image } });
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
        body: JSON.stringify({ contents: [{ parts }], generationConfig: json ? { responseMimeType: 'application/json' } : {} })
      });
      const j = await r.json();
      if (!r.ok) return send(res, 502, { error: 'upstream' });
      const ps = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
      return send(res, 200, { text: ps.map(p => p.text || '').join('') });
    } catch (e) { return send(res, 502, { error: 'upstream' }); }
  }

  if (req.method !== 'GET') { res.writeHead(405); return res.end(); }
  const f = path.normalize(path.join(PUB, url === '/' ? 'index.html' : url));
  if (!f.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (e, b) => {
    if (e) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(b);
  });
}).listen(PORT, '0.0.0.0', () => console.log(`Bol-Bharosa running on http://localhost:${PORT} (AI ${KEY ? 'on' : 'off: rule-based mode'})`));
