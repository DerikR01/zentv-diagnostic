/* Percorre a pagina no Chromium com um objeto de video LG SIMULADO. Testa a logica da pagina, nao a TV. */
var assert = require('assert'), chromium = require('playwright').chromium, srv = require('./servidor.js'), fotos = process.argv[2];
var UA = 'Mozilla/5.0 (Unknown; Linux armv7l) AppleWebKit/537.1+ (KHTML, like Gecko) Safari/537.1+ LG Browser/6.00.00(+mouse+3D+SCREEN+TUNER; LGE; SIMULADO; 0; 0;); LG NetCast.TV-2013/03.17.01 (LG, SIMULADO, wired)';
function simular() {
  var P = HTMLObjectElement.prototype, st = new WeakMap();
  function g(o) { if (!st.has(o)) { st.set(o, { t: Date.now(), base: 0, s: 1 }); } return st.get(o); }
  function av(o) { return o.type === 'application/x-netcast-av'; }
  function pos(o) { var x = g(o); return x.base + (x.s === 1 ? Date.now() - x.t : 0); }
  function def(n, f) { Object.defineProperty(P, n, { get: f }); }
  def('playState', function () { return !av(this) ? undefined : /\.wma$/.test(this.data) ? 6 : g(this).s; });
  def('error', function () { return 0; });
  def('playPosition', function () { return String(/\.avi$/.test(this.data) ? 0 : pos(this)); });
  def('playTime', function () { return /main/.test(this.data) ? '60000' : '20000'; });
  P.play = function (v) { var x = g(this); x.base = pos(this); x.t = Date.now(); x.s = v ? 1 : 2; };
  P.stop = function () { window.parouLg = (window.parouLg || 0) + 1; };
  P.seek = function (ms) { var x = g(this); x.base = ms; x.t = Date.now(); };
  window.NetCastGetUsedMemorySize = function () { return 12345; };
}
(async function () {
  await new Promise(function (r) { srv.listen(0, '127.0.0.1', r); });
  var url = 'http://127.0.0.1:' + srv.address().port + '/', b = await chromium.launch();
  async function abrir() {
    var c = await b.newContext({ viewport: { width: 1280, height: 660 }, userAgent: UA }), p = await c.newPage();
    p.erros = []; p.on('pageerror', function (e) { p.erros.push(e.message); });
    await p.addInitScript(simular); await p.goto(url);
    p.tecla = function (k, seg) { return p.evaluate(function (a) { document.onkeydown({ keyCode: a[0] }); return new Promise(function (r) { setTimeout(function () { document.onkeyup({ keyCode: a[0] }); r(); }, a[1]); }); }, [k, seg || 0]); };
    p.ok = async function () { await p.waitForTimeout(400); await p.tecla(13); };
    p.desce = async function (n) { while (n--) { await p.tecla(40); } };
    p.res = function (id) { return p.evaluate(function (i) { return ZD.r[i] || { s: 'nt', d: '' }; }, id); };
    p.foto = function (n) { return fotos ? p.screenshot({ path: fotos + '/' + n + '.png' }) : null; };
    p.quando = function (id) { return p.waitForFunction(function (i) { return ZD.r[i] && ZD.r[i].s !== 'nt'; }, id, { timeout: 20000 }); };
    return p;
  }
  var grupos = {
    midia: async function () {
      var p = await abrir(); await p.foto('inicio'); await p.desce(3); await p.ok(); await p.foto('midias');
      await p.ok(); await p.waitForTimeout(4300); await p.foto('player');
      await p.ok(); await p.waitForTimeout(2600); await p.ok(); await p.waitForTimeout(2600);
      assert.strictEqual((await p.res('lg_pausa')).s, 'ok');
      await p.tecla(39); await p.ok(); await p.waitForTimeout(3300);
      assert.strictEqual((await p.res('lg_avanco')).s, 'ok', (await p.res('lg_avanco')).d);
      assert.strictEqual((await p.res('lg_mp4')).s, 'nt', 'nao pode passar sem resposta de quem assiste');
      await p.tecla(39); await p.ok(); await p.foto('pergunta'); assert.strictEqual(await p.evaluate('window.parouLg'), 1);
      await p.ok(); assert.strictEqual((await p.res('lg_mp4')).s, 'ok');
      await p.desce(1); await p.ok(); await p.waitForTimeout(1500); await p.tecla(461); await p.desce(1); await p.ok();
      assert(/^Parcial: imagem sem som/.test((await p.res('lg_mp4_high')).d));
      return p;
    },
    erro_midia: async function () {
      var p = await abrir(); await p.desce(3); await p.ok(); await p.desce(6); await p.ok(); await p.quando('lg_wma');
      var r = await p.res('lg_wma'); assert.strictEqual(r.s, 'falha'); assert(/código 0: formato/.test(r.d), r.d);
      return p;
    },
    controle: async function () {
      var p = await abrir(), t = [37, 38, 40, 13, 461, 403, 404, 405, 406, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 33, 34, 415, 19, 413, 412, 417, 457], i;
      await p.desce(2); await p.ok();
      for (i = 0; i < t.length; i++) { await p.tecla(t[i]); }
      for (i = 0; i < 8; i++) { await p.evaluate(function () { document.onkeydown({ keyCode: 39 }); }); await p.waitForTimeout(108); }
      await p.evaluate(function () { document.onkeyup({ keyCode: 39 }); }); await p.tecla(13, 1300); await p.foto('controle');
      await p.tecla(13); await p.tecla(13); await p.tecla(13);
      for (i of ['tecla_setas', 'tecla_ok', 'tecla_voltar', 'tecla_cores', 'tecla_numeros', 'tecla_canal', 'tecla_midia', 'tecla_info', 'tecla_repete', 'tecla_ok_longo']) { assert.strictEqual((await p.res(i)).s, 'ok', i); }
      await p.ok(); await p.tecla(38); await p.tecla(461); await p.tecla(461); await p.desce(2); await p.ok();
      assert.strictEqual((await p.res('tecla_cores')).s, 'nt', 'tecla nao apertada nao e incompatibilidade');
      return p;
    },
    listas: async function () {
      var p = await abrir(); await p.desce(4); await p.ok(); await p.desce(5); await p.ok();
      assert.strictEqual((await p.res('lista_10m')).s, 'nt', 'lista grande comecou sem as menores');
      for (var i = 0; i < 5; i++) { await p.tecla(38); }
      for (var id of ['lista_64k', 'lista_256k', 'lista_1m', 'lista_2m', 'lista_5m', 'lista_10m', 'lista_blocos']) {
        await p.ok(); if (/_(5|10)m/.test(id)) { await p.ok(); }
        await p.quando(id); assert.strictEqual((await p.res(id)).s, 'ok', id); await p.tecla(40);
      }
      await p.foto('listas'); return p;
    },
    memoria_baixa: async function () {
      var p = await abrir(); await p.desce(5); await p.ok(); await p.desce(3); await p.ok(); await p.waitForTimeout(700);
      await p.evaluate(function () { window.onoutofmemory(); }); var r = await p.res('catalogo');
      assert.strictEqual(r.s, 'falha'); assert(/Parado por segurança/.test(r.d)); assert(await p.evaluate(function () { return ZD.t.bloqueio('lista_64k') !== ''; }));
      return p;
    },
    queda: async function () {
      var p = await abrir(); await p.evaluate(function () { localStorage.setItem('zentvdiag.andamento', 'lista_1m'); localStorage.setItem('zentvdiag.q.3', 'x'); }); await p.reload();
      assert.strictEqual((await p.res('lista_1m')).s, 'int'); assert(await p.evaluate(function () { return ZD.t.bloqueio('lista_2m') !== '' && localStorage.getItem('zentvdiag.q.3') === null; }));
      await p.desce(5); await p.ok(); await p.desce(5); await p.ok(); await p.ok(); await p.reload();
      await p.desce(5); await p.ok(); await p.desce(5); await p.ok(); await p.ok();
      assert.deepStrictEqual(await p.res('persiste'), { s: 'ok', d: 'localStorage: continuou. Cookie: continuou.' });
      return p;
    },
    tela: async function () {
      var p = await abrir(); await p.desce(1); await p.ok(); await p.foto('tela'); await p.ok(); await p.ok(); await p.ok();
      assert.strictEqual((await p.res('tela_texto')).s, 'ok');
      await p.evaluate(function () { ZD.t.marcar('xhr', 'ok', 'Exemplo'); }); await p.desce(5); await p.ok(); await p.foto('resultados'); await p.tecla(39); await p.tecla(39); await p.foto('nao-testado');
      return p;
    }
  };
  var falhas = 0;
  await Promise.all(Object.keys(grupos).map(async function (n) {
    try { var p = await grupos[n](); assert.deepStrictEqual(p.erros, []); console.log('ok - ' + n); } catch (e) { falhas++; console.error('FALHOU - ' + n + ': ' + e.stack.split('\n').filter(function (l, i) { return !i || /fluxo/.test(l); }).join(' ')); }
  }));
  await b.close(); srv.close(); process.exit(falhas ? 1 : 0);
}());
