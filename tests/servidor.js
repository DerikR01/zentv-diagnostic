/* Servidor so para testes no computador. A pagina hospedada nao precisa dele. Uso: node servidor.js [porta] */
var http = require('http'), fs = require('fs'), path = require('path'), raiz = path.join(__dirname, '..');
var TIPOS = { html: 'text/html', js: 'application/javascript', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', mp4: 'video/mp4', ts: 'video/mp2t', m3u8: 'application/vnd.apple.mpegurl', mp3: 'audio/mpeg' };
module.exports = http.createServer(function (q, r) {
  var f = path.normalize(path.join(raiz, decodeURIComponent(q.url.split('?')[0]))), m;
  if (/[\/\\]$/.test(f)) { f += 'index.html'; }
  if (f.indexOf(raiz + path.sep) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404, { 'Content-Type': 'text/html' }); return r.end('<h1>404</h1>'); }
  var z = fs.statSync(f).size, h = { 'Content-Type': TIPOS[f.split('.').pop()] || 'application/octet-stream', 'Accept-Ranges': 'bytes' };
  m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || '');
  if (m) { var a = +m[1], b = m[2] ? Math.min(+m[2], z - 1) : z - 1; h['Content-Range'] = 'bytes ' + a + '-' + b + '/' + z; h['Content-Length'] = b - a + 1; r.writeHead(206, h); return fs.createReadStream(f, { start: a, end: b }).pipe(r); }
  h['Content-Length'] = z; r.writeHead(200, h); fs.createReadStream(f).pipe(r);
});
if (require.main === module) { module.exports.listen(+process.argv[2] || 8090, '127.0.0.1'); }
