const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/test') {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'});
    res.end(html.replace('</body></html>', '<script src="/tests/browser-suite.js"></script></body></html>'));
    return;
  }
  const allowed = new Map([
    ['/tests/browser-suite.js', ['tests/browser-suite.js', 'text/javascript']],
    ['/ai-general.js', ['ai-general.js', 'text/javascript']],
    ['/ai-worker.js', ['ai-worker.js', 'text/javascript']],
    ['/vendor/transformers/transformers.min.js', ['vendor/transformers/transformers.min.js', 'text/javascript']],
    ['/vendor/transformers/ort-wasm-simd-threaded.jsep.mjs', ['vendor/transformers/ort-wasm-simd-threaded.jsep.mjs', 'text/javascript']],
    ['/vendor/transformers/ort-wasm-simd-threaded.jsep.wasm', ['vendor/transformers/ort-wasm-simd-threaded.jsep.wasm', 'application/wasm']],
    ['/tests/fixtures/astronaut.png', ['tests/fixtures/astronaut.png', 'image/png']],
    ['/', ['index.html', 'text/html; charset=utf-8']]
  ]);
  const entry = allowed.get(url.pathname);
  if (!entry) { res.writeHead(404).end(); return; }
  res.writeHead(200, {'Content-Type': entry[1]});
  fs.createReadStream(path.join(root, entry[0])).pipe(res);
});
if (require.main === module) server.listen(Number(process.env.PORT || 4173), '127.0.0.1');
module.exports = server;
