/* ZENTV DIAGNOSTIC: testes automaticos, listas e memoria. ES5. */
(function () {
  'use strict';
  var R = {}, memoriaBaixa = false, ouvintes = [], CHAVE = 'zentvdiag.v1', ANDAMENTO = 'zentvdiag.andamento';

  function guardar(chave, valor) { try { window.localStorage.setItem(chave, valor); return true; } catch (e) { return false; } }
  function ler(chave) { try { return window.localStorage.getItem(chave); } catch (e) { return null; } }
  function apagar(chave) { try { window.localStorage.removeItem(chave); } catch (e) { return; } }

  function limparCota() { for (var i = 0; i < 64; i++) { apagar('zentvdiag.q.' + i); } }

  function marcar(id, s, d) { R[id] = { s: s, d: d || '' }; guardar(CHAVE, JSON.stringify(R)); }

  /* Se a pagina cair no meio de um teste, a proxima abertura sabe qual era. */
  function iniciar(id) { guardar(ANDAMENTO, id); }
  function encerrar() { apagar(ANDAMENTO); }

  function carregar() {
    var texto = ler(CHAVE), pendente = ler(ANDAMENTO), lido, i, id;
    limparCota();
    try { lido = texto ? JSON.parse(texto) : null; } catch (e) { lido = null; }
    if (lido) {
      for (i = 0; i < ZD.TESTES.length; i++) {
        id = ZD.TESTES[i][0];
        if (lido[id] && /^(ok|falha|nt|int)$/.test(lido[id].s)) { R[id] = { s: lido[id].s, d: String(lido[id].d) }; }
      }
    }
    if (pendente) {
      marcar(pendente, 'int', 'A página fechou ou travou durante este teste. Os testes maiores ficaram bloqueados.');
      encerrar();
    }
    return pendente;
  }

  function limpar() { for (var k in R) { if (R.hasOwnProperty(k)) { delete R[k]; } } apagar(CHAVE); encerrar(); }

  /* API documentada: devolve a memoria usada pela aplicacao. A LG nao documenta a unidade. */
  function memoriaUsada() {
    try { return window.NetCastGetUsedMemorySize ? window.NetCastGetUsedMemorySize() : null; } catch (e) { return null; }
  }
  function textoMemoria(antes, depois) {
    return antes === null || depois === null ? '' : ' Memória usada (valor da LG, sem unidade): ' + antes + ' para ' + depois + '.';
  }

  /* Evento documentado pela LG: avisa perto de 50, 40 e 30 MB livres; abaixo de 20 MB a TV fecha a pagina. */
  function avisoMemoria() {
    memoriaBaixa = true;
    for (var i = 0; i < ouvintes.length; i++) { ouvintes[i](); }
  }
  try { window.onoutofmemory = avisoMemoria; } catch (e) { memoriaBaixa = false; }
  try { window.addEventListener('outofmemory', avisoMemoria, true); } catch (e2) { memoriaBaixa = false; }

  function pedir(url, opcoes, fim) {
    var x = new XMLHttpRequest(), acabou = false, t0 = new Date().getTime(), relogio;
    function terminar(erro) {
      if (acabou) { return; }
      acabou = true;
      clearTimeout(relogio);
      x.onreadystatechange = null;
      fim(erro, x, new Date().getTime() - t0);
    }
    relogio = setTimeout(function () { terminar('tempo esgotado'); try { x.abort(); } catch (e) { return; } }, opcoes.limite || 15000);
    try {
      x.open('GET', url, true);
      if (opcoes.faixa) { x.setRequestHeader('Range', opcoes.faixa); }
      x.onreadystatechange = function () {
        if (x.readyState !== 4) { return; }
        var local = location.protocol === 'file:' && x.status === 0 && x.responseText;
        terminar(x.status === 200 || x.status === 206 || local ? null : 'resposta ' + x.status);
      };
      x.send(null);
    } catch (e3) { terminar('pedido recusado: ' + e3.message); }
    return function () { terminar('cancelado'); try { x.abort(); } catch (e4) { return; } };
  }

  function novo(url) { return url + (location.protocol === 'file:' ? '' : '?t=' + new Date().getTime()); }

  function imagem(url, largura, altura) {
    return function (fim) {
      var img = new Image(), t0 = new Date().getTime();
      img.onload = function () {
        var certo = img.width === largura && img.height === altura;
        fim(certo ? 'ok' : 'falha', img.width + ' × ' + img.height + ' em ' + (new Date().getTime() - t0) + ' ms.');
      };
      img.onerror = function () { fim('falha', 'A imagem não carregou.'); };
      img.src = novo(url);
    };
  }

  function avaliar(testes) {
    return function (fim) {
      var ruins = [];
      for (var i = 0; i < testes.length; i++) {
        var passou = false;
        try { passou = testes[i][1]() === true; } catch (e) { passou = false; }
        if (!passou) { ruins.push(testes[i][0]); }
      }
      fim(ruins.length ? 'falha' : 'ok', ruins.length ? 'Falhou: ' + ruins.join(', ') + '.' : testes.length + ' recursos conferidos.');
    };
  }
  /* A sintaxe e testada como texto: um erro aqui nao derruba a pagina. */
  function codigo(texto) { return function () { return (new Function(texto))(); }; }

  var AUTOMATICOS = {
    es5_sintaxe: avaliar([
      ['modo estrito', codigo('"use strict"; return (function () { return this; }()) === undefined;')],
      ['get e set', codigo('var v = 1, o = { get a() { return v; }, set a(x) { v = x; } }; o.a = 5; return o.a === 5;')],
      ['palavra reservada como nome', codigo('var o = { "default": 1, class: 2 }; return o.class === 2;')],
      ['vírgula final', codigo('return [1, 2, ].length === 2;')]
    ]),
    es5_objetos: avaliar([
      ['Object.keys', function () { return Object.keys({ a: 1, b: 2 }).join() === 'a,b'; }],
      ['Object.create', function () { return Object.create({ a: 1 }).a === 1; }],
      ['Object.defineProperty', function () { return Object.defineProperty({}, 'x', { value: 3 }).x === 3; }],
      ['Object.freeze', function () { return Object.isFrozen(Object.freeze({ a: 1 })); }],
      ['Object.getPrototypeOf', function () { return Object.getPrototypeOf([]) === Array.prototype; }]
    ]),
    es5_vetores: avaliar([
      ['Array.isArray', function () { return Array.isArray([]) && !Array.isArray({}); }],
      ['indexOf', function () { return [5, 6].indexOf(6) === 1; }],
      ['forEach', function () { var n = 0; [1, 2].forEach(function (v) { n += v; }); return n === 3; }],
      ['map e filter', function () { return [1, 2, 3].map(function (v) { return v * 2; }).filter(function (v) { return v > 2; }).join() === '4,6'; }],
      ['reduce', function () { return [1, 2, 3].reduce(function (a, b) { return a + b; }, 0) === 6; }],
      ['some e every', function () { return [1, 2].some(function (v) { return v === 2; }) && [1, 2].every(function (v) { return v > 0; }); }],
      ['bind', function () { return (function (b) { return this.a + b; }).bind({ a: 1 })(2) === 3; }]
    ]),
    es5_texto: avaliar([
      ['trim', function () { return '  a '.trim() === 'a'; }],
      ['acentos', function () { return 'AÇÃO'.toLowerCase() === 'ação' && 'é'.length === 1; }],
      ['Date.now', function () { return Date.now() > 0; }],
      ['toISOString', function () { return new Date(0).toISOString() === '1970-01-01T00:00:00.000Z'; }],
      ['encodeURIComponent', function () { return decodeURIComponent(encodeURIComponent('ã&/')) === 'ã&/'; }]
    ]),
    json: avaliar([
      ['ida e volta', function () { return JSON.parse(JSON.stringify({ a: [1, 'ç', null, true] })).a[1] === 'ç'; }],
      ['recusa texto inválido', function () { try { JSON.parse('{a:1'); return false; } catch (e) { return true; } }]
    ]),
    relogio: function (fim) {
      var t0 = new Date().getTime(), n = 0;
      (function passo() {
        if (++n > 5) {
          var media = Math.round((new Date().getTime() - t0) / 5);
          return fim(media < 400 ? 'ok' : 'falha', 'Pedido de 100 ms, média real de ' + media + ' ms.');
        }
        setTimeout(passo, 100);
      }());
    },
    xhr: function (fim) {
      pedir(novo('dados/teste.json'), {}, function (erro, x, ms) {
        var o = null;
        if (!erro) { try { o = JSON.parse(x.responseText); } catch (e) { erro = 'JSON recebido com defeito'; } }
        if (o && o.texto !== 'ação, coração, três') { erro = 'acentos recebidos errados'; }
        fim(erro ? 'falha' : 'ok', erro ? 'Erro: ' + erro + '.' : 'Arquivo lido em ' + ms + ' ms, com acentos corretos.');
      });
    },
    xhr_erro: function (fim) {
      if (location.protocol === 'file:') { return fim('nt', 'Só pode ser testado com a página hospedada.'); }
      pedir(novo('dados/nao-existe.json'), {}, function (erro, x) {
        var s = 0;
        try { s = x.status; } catch (e) { s = 0; }
        fim(s === 404 ? 'ok' : 'falha', 'Esperado 404, recebido ' + s + '.');
      });
    },
    https: function (fim) {
      if (location.protocol === 'https:') { return fim('ok', 'A TV abriu este endereço HTTPS. A página não consegue ver a versão do TLS.'); }
      fim('nt', 'A página não foi aberta por HTTPS (' + location.protocol + ').');
    },
    cors: function (fim) {
      /* Em github.io, o mesmo arquivo tambem existe em raw.githubusercontent.com, que autoriza leitura externa. */
      var m = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname), pasta = location.pathname.split('/')[1];
      if (!m || !pasta || location.protocol !== 'https:') { return fim('nt', 'Este teste só funciona com a página publicada no GitHub Pages.'); }
      pedir('https://raw.githubusercontent.com/' + m[1] + '/' + pasta + '/HEAD/dados/teste.json', {}, function (erro, x, ms) {
        fim(erro ? 'falha' : 'ok', erro ? 'Não leu raw.githubusercontent.com (' + erro + '). Pode ser TLS, certificado ou CORS.' : 'Leu outro site por HTTPS em ' + ms + ' ms.');
      });
    },
    faixas: function (fim) {
      if (location.protocol === 'file:') { return fim('nt', 'Só pode ser testado com a página hospedada.'); }
      pedir(novo('dados/lista-256k.m3u'), { faixa: 'bytes=1000-1999' }, function (erro, x) {
        if (erro) { return fim('falha', 'Erro: ' + erro + '.'); }
        if (x.status === 200) { return fim('nt', 'A hospedagem mandou o arquivo inteiro; não dá para avaliar a TV.'); }
        fim(x.responseText.length === 1000 ? 'ok' : 'falha', 'Pedidos 1000 caracteres, recebidos ' + x.responseText.length + '.');
      });
    },
    img_png: imagem('imagens/teste.png', 320, 180),
    img_jpg: imagem('imagens/teste.jpg', 1280, 720),
    img_gif: imagem('imagens/teste.gif', 320, 180),
    ls: function (fim) {
      try {
        window.localStorage.setItem('zentvdiag.t', 'ação');
        var certo = window.localStorage.getItem('zentvdiag.t') === 'ação';
        window.localStorage.removeItem('zentvdiag.t');
        certo = certo && window.localStorage.getItem('zentvdiag.t') === null;
        fim(certo ? 'ok' : 'falha', certo ? 'Funciona com a página aberta. Falta o teste após desligar a TV.' : 'O valor lido não era o gravado.');
      } catch (e) { fim('falha', 'Erro: ' + e.message + '.'); }
    },
    websql: function (fim) {
      if (!window.openDatabase) { return fim('falha', 'openDatabase não existe neste navegador.'); }
      try {
        var db = window.openDatabase('zentvdiag', '1.0', 'ZENTV Diagnostic', 65536);
        db.transaction(function (t) {
          t.executeSql('DROP TABLE IF EXISTS t');
          t.executeSql('CREATE TABLE t (n TEXT)');
          t.executeSql('INSERT INTO t VALUES (?)', ['ação']);
          t.executeSql('SELECT n FROM t', [], function (t2, r) {
            var certo = r.rows.length === 1 && r.rows.item(0).n === 'ação';
            t2.executeSql('DROP TABLE t');
            fim(certo ? 'ok' : 'falha', certo ? 'Gravou e leu um registro.' : 'Leitura diferente do gravado.');
          });
        }, function (e) { fim('falha', 'Erro: ' + e.message + '.'); });
      } catch (e) { fim('falha', 'Erro: ' + e.message + '.'); }
    },
    worker: function (fim) {
      if (!window.Worker) { return fim('falha', 'Worker não existe neste navegador.'); }
      try {
        var w = new Worker('js/worker-teste.js');
        w.onmessage = function (e) { w.terminate(); fim(e.data === 2 ? 'ok' : 'falha', 'Processou texto em segundo plano.'); };
        w.onerror = function () { fim('falha', 'O Worker informou erro.'); };
        w.postMessage('#EXTINF:-1,A\nx\n#EXTINF:-1,B\ny\n');
      } catch (e) { fim('falha', 'Erro: ' + e.message + '.'); }
    },
    info_lg: function (fim) {
      var i = aparelho();
      fim(i ? 'ok' : 'falha', i || 'O objeto da LG não respondeu neste navegador. Pode funcionar apenas em aplicativo empacotado.');
    },
    video_lg: function (fim) {
      var existe = ZD.midia.objetoLg();
      fim(existe ? 'ok' : 'falha', existe ? 'O objeto respondeu. Os formatos precisam de teste individual.' : 'O objeto não respondeu neste navegador. Pode funcionar apenas em aplicativo empacotado.');
    }
  };

  /* Numero de serie e endereco MAC existem na API, mas nao sao lidos. */
  function aparelho() {
    var caixa = document.createElement('div'), o, partes = [], campos = [['modelName', 'Modelo'], ['SDKVersion', 'SDK'], ['swVersion', 'Firmware'], ['platform', 'Plataforma'], ['chipset', 'Chip'], ['networkType', 'Rede'], ['osdResolution', 'Resolução']];
    caixa.innerHTML = '<object type="application/x-netcast-info" width="0" height="0"></object>';
    document.body.appendChild(caixa);
    o = caixa.firstChild;
    for (var i = 0; i < campos.length; i++) {
      try {
        var v = o[campos[i][0]];
        if (typeof v === 'string' || typeof v === 'number') { if (v !== '') { partes.push(campos[i][1] + ': ' + v); } }
      } catch (e) { continue; }
    }
    document.body.removeChild(caixa);
    return partes.join(' · ');
  }

  function executar(ids, mudou, fim) {
    var i = 0;
    (function proximo() {
      if (i >= ids.length) { return fim(); }
      var id = ids[i++], respondeu = false;
      function pronto(s, d) {
        if (respondeu) { return; }
        respondeu = true;
        clearTimeout(limite);
        marcar(id, s, d);
        mudou(null);
        setTimeout(proximo, 100);
      }
      var limite = setTimeout(function () { pronto('falha', 'Não terminou em 20 segundos.'); }, 20000);
      mudou(id);
      try { AUTOMATICOS[id](pronto); } catch (e) { pronto('falha', 'Erro: ' + e.message + '.'); }
    }());
  }

  /* ---- Listas: um degrau por vez, sempre iniciado pelo usuario ---- */
  var LISTAS = [['lista_64k', 65536], ['lista_256k', 262144], ['lista_1m', 1048576], ['lista_2m', 2097152], ['lista_5m', 5242880], ['lista_10m', 10485760]];

  function bloqueio(id) {
    if (memoriaBaixa) { return 'A TV avisou pouca memória. Feche e abra a página antes de continuar.'; }
    if (id === 'lista_blocos') { return ZD.estado(R, 'lista_1m') === 'ok' ? '' : 'Bloqueado: primeiro a lista de 1 MB precisa passar.'; }
    for (var i = 1; i < LISTAS.length; i++) {
      if (LISTAS[i][0] === id && ZD.estado(R, LISTAS[i - 1][0]) !== 'ok') { return 'Bloqueado: primeiro a ' + ZD.nome(LISTAS[i - 1][0]).toLowerCase().replace('kb', 'KB').replace('mb', 'MB') + ' precisa passar.'; }
    }
    return '';
  }

  /* Le o texto recebido em fatias de 256 KB, com pausa entre elas para a tela responder. */
  function contar(texto, parou, fim) {
    var c = new ZD.Contador(), pos = 0, gasto = 0;
    (function fatia() {
      if (parou()) { return; }
      var t0 = new Date().getTime();
      c.ler(texto.substring(pos, pos + 262144));
      pos += 262144;
      gasto += new Date().getTime() - t0;
      if (pos < texto.length) { setTimeout(fatia, 100); } else { fim(c, gasto); }
    }());
  }

  function testarLista(id, progresso, fim) {
    var bytes = 0, blocos = id === 'lista_blocos' ? 10 : 1, feito = 0, itens = 0, tRede = 0, tLeitura = 0, encerrado = false, abortar = null, antes = memoriaUsada(), i;
    for (i = 0; i < LISTAS.length; i++) { if (LISTAS[i][0] === id) { bytes = LISTAS[i][1]; } }
    var arquivo = id === 'lista_blocos' ? 'dados/lista-1m.m3u' : 'dados/' + id.replace('_', '-') + '.m3u';
    function parou() { return encerrado; }
    function terminar(s, d) {
      if (encerrado) { return; }
      encerrado = true;
      ouvintes.splice(ouvintes.indexOf(porMemoria), 1);
      if (abortar) { abortar(); }
      encerrar();
      marcar(id, s, d);
      fim();
    }
    function porMemoria() { terminar('falha', 'Parado por segurança: a TV avisou pouca memória após ' + feito + ' bloco(s).'); }
    ouvintes.push(porMemoria);
    iniciar(id);
    (function bloco() {
      progresso(blocos > 1 ? 'Baixando bloco ' + (feito + 1) + ' de ' + blocos : 'Baixando ' + ZD.tamanho(bytes) + '. Se a tela parecer parada, aguarde.');
      abortar = pedir(novo(arquivo) + (location.protocol === 'file:' ? '' : '&b=' + feito), { limite: 180000 }, function (erro, x, ms) {
        abortar = null;
        if (encerrado) { return; }
        if (erro) { return terminar('falha', 'Erro: ' + erro + '.'); }
        tRede += ms;
        progresso('Lendo os itens recebidos');
        contar(x.responseText, parou, function (c, gasto) {
          x = null;
          if (!c.completo()) { return terminar('falha', 'Arquivo incompleto: ' + c.itens + ' itens lidos, ' + c.fim + ' esperados.'); }
          itens += c.itens;
          tLeitura += gasto;
          if (++feito < blocos) { return setTimeout(bloco, 200); }
          terminar('ok', itens + ' itens. Rede: ' + tRede + ' ms. Leitura: ' + tLeitura + ' ms.' + textoMemoria(antes, memoriaUsada()));
        });
      });
    }());
    return function () { terminar('nt', 'Cancelado por você.'); };
  }

  /* ---- Memoria e desempenho ---- */
  /* Repete o lote ate somar 300 ms, para o relogio da TV ter precisao suficiente. */
  function velocidade(fim) {
    var linhas = [], i, t0, ms, n = 0;
    for (i = 0; i < 1000; i++) { linhas.push('#EXTINF:-1 tvg-id="" group-title="Filmes | Teste",Titulo Ficticio ' + i + ' (1999)'); }
    t0 = new Date().getTime();
    do {
      for (i = 0; i < linhas.length; i++) {
        var g = linhas[i].indexOf('group-title="') + 13, grupo = linhas[i].substring(g, linhas[i].indexOf('"', g)), titulo = linhas[i].substring(linhas[i].lastIndexOf(',') + 1).toLowerCase();
        if (grupo && titulo) { n++; }
      }
      ms = new Date().getTime() - t0;
    } while (ms < 300);
    marcar('cpu', 'ok', 'Cerca de ' + Math.round(n / ms) + ' mil itens por segundo. É uma medida, sem nota mínima.');
    fim();
  }

  function rolagem(alvo, fim) {
    var n = 0, soma = 0, pior = 0;
    (function passo() {
      var t0 = new Date().getTime(), h = '', i, ms;
      for (i = 0; i < 7; i++) { h += '<div class="linha' + (i === n % 7 ? ' foco' : '') + '">Título fictício ' + (n * 7 + i) + '</div>'; }
      alvo.innerHTML = h;
      ms = alvo.offsetHeight ? new Date().getTime() - t0 : 0;
      soma += ms;
      pior = Math.max(pior, ms);
      if (++n < 40) { return setTimeout(passo, 100); }
      marcar('rolagem', pior <= 100 ? 'ok' : 'falha', 'Média ' + Math.round(soma / 40) + ' ms, pior ' + pior + ' ms. Meta do projeto: até 100 ms.');
      fim();
    }());
  }

  /* 5 mil itens por passo, com pausa. Para em aviso de memoria, lentidao, BACK ou 100 mil itens. */
  function catalogo(progresso, fim) {
    var itens = [], antes = memoriaUsada(), encerrado = false, PASSO = 5000, META = 100000;
    function terminar(s, d) {
      if (encerrado) { return; }
      encerrado = true;
      ouvintes.splice(ouvintes.indexOf(porMemoria), 1);
      itens = null;
      encerrar();
      marcar('catalogo', s, d);
      fim();
    }
    function porMemoria() { terminar('falha', 'Parado por segurança com ' + itens.length + ' itens: a TV avisou pouca memória.'); }
    ouvintes.push(porMemoria);
    iniciar('catalogo');
    (function passo() {
      if (encerrado) { return; }
      var t0 = new Date().getTime(), base = itens.length, i, ms, achados = 0;
      for (i = 0; i < PASSO; i++) { itens.push(['titulo ficticio numero ', base + i, '\t', 700000 + base + i].join('')); }
      ms = new Date().getTime() - t0;
      if (ms > 2000) { return terminar('falha', 'Parado por segurança com ' + itens.length + ' itens: o passo levou ' + ms + ' ms.'); }
      progresso(itens.length + ' itens guardados');
      if (itens.length < META) { return setTimeout(passo, 200); }
      t0 = new Date().getTime();
      for (i = 0; i < itens.length; i++) { if (itens[i].indexOf('99999') >= 0) { achados++; } }
      terminar('ok', META + ' itens guardados. Busca em todos: ' + (new Date().getTime() - t0) + ' ms.' + textoMemoria(antes, memoriaUsada()));
    }());
    return function () { terminar('nt', 'Cancelado por você.'); };
  }

  /* Grava blocos de 128 mil caracteres, ate 5 milhoes, e apaga tudo no fim. */
  function cota(progresso, fim) {
    var bloco = new Array(131073).join('z'), n = 0, encerrado = false;
    function terminar(s, d) {
      if (encerrado) { return; }
      encerrado = true;
      limparCota();
      encerrar();
      marcar('ls_cota', s, d);
      fim();
    }
    iniciar('ls_cota');
    (function passo() {
      if (encerrado) { return; }
      var coube = guardar('zentvdiag.q.' + n, bloco);
      if (coube) { n++; }
      progresso(Math.round(n * 131.072) + ' mil caracteres gravados');
      if (coube && n < 40) { return setTimeout(passo, 150); }
      terminar(n ? 'ok' : 'falha', (coube ? 'Coube tudo que foi testado: ' : 'Limite encontrado: cerca de ') + Math.round(n * 131.072) + ' mil caracteres. Os dados de teste foram apagados.');
    }());
    return function () { terminar('nt', 'Cancelado por você.'); };
  }

  /* ---- Persistencia: a pagina nao sabe se a TV foi desligada, por isso pergunta ---- */
  var estaAbertura = String(new Date().getTime());
  function prepararPersistencia() {
    var gravou = guardar('zentvdiag.marca', estaAbertura);
    document.cookie = 'zentvdiag=' + estaAbertura + '; expires=' + new Date(new Date().getTime() + 30 * 864e5).toUTCString() + '; path=/';
    return gravou && ler('zentvdiag.marca') === estaAbertura;
  }
  function marcaAnterior() {
    var m = ler('zentvdiag.marca'), c = /(?:^|; )zentvdiag=(\d+)/.exec(document.cookie);
    return { local: !!m && m !== estaAbertura, cookie: !!c && c[1] !== estaAbertura, preparada: m === estaAbertura };
  }

  ZD.r = R;
  ZD.t = {
    ordem: Object.keys(AUTOMATICOS), executar: executar, marcar: marcar, carregar: carregar, limpar: limpar, aparelho: aparelho,
    memoriaUsada: memoriaUsada, bloqueio: bloqueio, testarLista: testarLista, velocidade: velocidade, rolagem: rolagem,
    catalogo: catalogo, cota: cota, prepararPersistencia: prepararPersistencia, marcaAnterior: marcaAnterior,
    iniciar: iniciar, encerrar: encerrar, memoriaBaixa: function () { return memoriaBaixa; }
  };
}());
