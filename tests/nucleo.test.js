/* Regras sem tela. Rodam no computador: nao provam nada sobre a TV. */
var assert = require('assert'), fs = require('fs'), path = require('path'), ZD = require('../js/nucleo.js'), n = 0;
function teste(nome, f) { f(); n++; console.log('ok - ' + nome); }
var tudo = {}; ZD.TESTES.forEach(function (t, i) { tudo[t[0]] = { s: ['nt', 'ok', 'falha', 'int'][i % 4], d: 'http://usuario:senha@x' }; });

teste('ids unicos', function () { var v = {}; ZD.TESTES.forEach(function (t) { assert(!v[t[0]], t[0]); v[t[0]] = 1; }); });
teste('codigo vai e volta', function () {
  [true, false].forEach(function (tv) {
    var l = ZD.decodificar(ZD.codificar(tudo, tv));
    assert.strictEqual(l.naTv, tv);
    ZD.TESTES.forEach(function (t) { assert.strictEqual(l.resultados[t[0]].s, tudo[t[0]].s); });
  });
});
teste('codigo nao leva texto livre', function () { assert(/^ZD1-[0-9A-Z-]+$/.test(ZD.codificar(tudo, true))); });
teste('codigo com uma letra trocada e recusado', function () {
  var c = ZD.codificar(tudo, true), i, erros = 0, casos = 0;
  for (i = 5; i < c.length; i++) { if (c.charAt(i) === '-') { continue; } casos++; if (ZD.decodificar(c.substr(0, i) + (c.charAt(i) === '7' ? '8' : '7') + c.substr(i + 1))) { erros++; } }
  assert(casos > 20 && erros === 0, erros + ' aceitos');
  assert.strictEqual(ZD.decodificar('qualquer'), null);
});
teste('sem resultado = nao testado; interrompido tambem', function () {
  assert.strictEqual(ZD.agrupar({}).nt.length, ZD.TESTES.length);
  var g = ZD.agrupar({ xhr: { s: 'int' } }); assert(g.nt.indexOf('xhr') >= 0 && !g.ok.length && !g.falha.length);
});
teste('contador igual em qualquer corte', function () {
  var t = '#EXTM3U\n#EXTINF:-1,A\nhttp://a\n#EXTINF:-1,B\nhttp://b\n#ZENTV-FIM:2\n';
  for (var p = 1; p <= t.length; p++) { var c = new ZD.Contador(); for (var i = 0; i < t.length; i += p) { c.ler(t.substr(i, p)); } assert.strictEqual(c.itens, 2); assert(c.completo()); }
});
teste('arquivo cortado nao passa', function () { var c = new ZD.Contador(); c.ler('#EXTINF:-1,A\nhttp://a\n'); assert(!c.completo()); });
teste('listas geradas estao integras e sao ficticias', function () {
  ['64k', '256k', '1m', '2m', '5m', '10m'].forEach(function (l) {
    var t = fs.readFileSync(path.join(__dirname, '..', 'dados', 'lista-' + l + '.m3u'), 'latin1'), c = new ZD.Contador(); c.ler(t); assert(c.completo(), l);
    assert((t.match(/https?:\/\/[^\/\s"]+/g) || []).every(function (u) { return /\.invalid$/.test(u); }));
  });
});
console.log(n + ' testes');
