/* ZENTV DIAGNOSTIC: telas, foco e controle remoto. ES5. */
(function () {
  'use strict';
  var T = ZD.t, R = ZD.r, tela = null, pergunta = null, ultimaAcao = 0, erroPagina = '';
  var K = { OK: 13, ESQ: 37, CIMA: 38, DIR: 39, BAIXO: 40, VOLTAR: 461 };
  var SELOS = { ok: 'COMPATÍVEL', falha: 'INCOMPATÍVEL', nt: 'NÃO TESTADO', int: 'INTERROMPIDO', roda: 'TESTANDO' };
  var naTv = /LG NetCast\.TV/.test(navigator.userAgent);
  var POR_PAGINA = 6;

  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function selo(s) { return '<span class="selo ' + s + '">' + SELOS[s] + '</span>'; }

  function ajustar() {
    var l = window.innerWidth || document.documentElement.clientWidth, a = window.innerHeight || document.documentElement.clientHeight;
    document.documentElement.style.fontSize = Math.max(4, Math.min(l / 128, a / 72)) + 'px';
  }

  function moldura(sub, corpo, pe) {
    var alerta = erroPagina || (T.memoriaBaixa() ? 'A TV avisou pouca memória. Feche e abra a página antes de continuar.' :
      naTv ? '' : 'Este não é o navegador de uma TV NetCast. Os resultados daqui NÃO valem para a TV.');
    return '<div class="fio"></div><div class="topo"><div class="logo"></div><div class="marca">ZENTV DIAGNOSTIC</div><div class="sub">' + esc(sub) + '</div></div>' +
      corpo + '<div class="pe">' + (pe || '') + '</div>' + (alerta ? '<div class="alerta">' + esc(alerta) + '</div>' : '');
  }
  var PE_VOLTAR = '<span class="voltar" data-voltar="1">Voltar</span>';

  function mostrar(nova) {
    if (tela && tela.sair) { tela.sair(); }
    tela = nova;
    tela.desenhar();
  }

  /* So as linhas visiveis entram na pagina, como a LG recomenda. */
  function Lista(titulo, itens, aoOk, dica) {
    var foco = 0, topo = 0, eu = {
      desenhar: function () {
        var l = itens(), h = '<div class="linhas" id="linhas">', i;
        foco = Math.max(0, Math.min(foco, l.length - 1));
        if (foco < topo) { topo = foco; }
        if (foco >= topo + POR_PAGINA) { topo = foco - POR_PAGINA + 1; }
        for (i = topo; i < Math.min(l.length, topo + POR_PAGINA); i++) {
          h += '<div class="linha' + (i === foco ? ' foco' : '') + '" data-i="' + i + '">' + esc(l[i].nome) + (l[i].s ? selo(l[i].s) : '') + '</div>';
        }
        h += '</div><div class="detalhe">' + esc(l.length ? l[foco].d || '' : 'Nenhum item aqui.') + '</div>';
        $('app').innerHTML = moldura(typeof titulo === 'function' ? titulo() : titulo, h, PE_VOLTAR + (l.length ? (foco + 1) + ' de ' + l.length + ' · ' : '') + esc(dica || 'Setas para escolher, OK para iniciar'));
      },
      focar: function (i) { if (i !== foco) { foco = i; eu.desenhar(); } },
      ok: function () { if (itens().length) { aoOk(itens()[foco], foco); } },
      tecla: function (k) {
        if (k === K.CIMA) { foco--; eu.desenhar(); }
        if (k === K.BAIXO) { foco++; eu.desenhar(); }
        if (k === K.OK) { eu.ok(); }
      },
      voltar: function () { mostrar(inicio); }
    };
    return eu;
  }

  function perguntar(texto, opcoes, fim) {
    var foco = 0;
    pergunta = {
      desenhar: function () {
        var h = '<div class="fio"></div><div class="texto">' + esc(texto) + '</div><div class="opcoes">';
        for (var i = 0; i < opcoes.length; i++) { h += '<div class="linha' + (i === foco ? ' foco' : '') + '" data-i="' + i + '">' + esc(opcoes[i][0]) + '</div>'; }
        $('pergunta').innerHTML = h + '</div>';
        $('pergunta').style.display = 'block';
      },
      focar: function (i) { if (i !== foco) { foco = i; pergunta.desenhar(); } },
      ok: function () { fechar(opcoes[foco][1]); },
      tecla: function (k) {
        if (k === K.CIMA) { foco = Math.max(0, foco - 1); pergunta.desenhar(); }
        if (k === K.BAIXO) { foco = Math.min(opcoes.length - 1, foco + 1); pergunta.desenhar(); }
        if (k === K.OK) { pergunta.ok(); }
      },
      voltar: function () { fechar(null); }
    };
    function fechar(valor) { pergunta = null; $('pergunta').style.display = 'none'; $('pergunta').innerHTML = ''; fim(valor); }
    pergunta.desenhar();
  }

  function linha(id, d) { return { id: id, nome: ZD.nome(id), s: ZD.estado(R, id), d: (R[id] && R[id].d) || d || '' }; }

  /* ---- Inicio ---- */
  var MENU = [
    ['1. Testes básicos', function () { mostrar(basicos); }], ['2. Tela', function () { mostrar(telaBordas); }],
    ['3. Controle remoto', function () { mostrar(controle); }], ['4. Áudio e vídeo', function () { mostrar(midias); }],
    ['5. Listas e arquivos', function () { mostrar(listas); }], ['6. Memória e gravação', function () { mostrar(memoria); }],
    ['7. Resultados', function () { mostrar(resultados); }],
    ['Apagar resultados', function () {
      perguntar('Apagar todos os resultados guardados nesta TV?', [['Não', 0], ['Sim, apagar', 1]], function (v) { if (v) { T.limpar(); } inicio.desenhar(); });
    }]
  ];
  var focoMenu = 0, infoAparelho = null;
  var inicio = {
    desenhar: function () {
      var g = ZD.agrupar(R), h = '<div class="linhas curta">', i;
      if (infoAparelho === null) { infoAparelho = T.aparelho() || navigator.userAgent; }
      for (i = 0; i < MENU.length; i++) { h += '<div class="linha' + (i === focoMenu ? ' foco' : '') + '" data-i="' + i + '">' + esc(MENU[i][0]) + '</div>'; }
      h += '</div><div class="painel"><div class="conta verde">Compatível<b>' + g.ok.length + '</b></div><div class="conta vermelho">Incompatível<b>' + g.falha.length +
        '</b></div><div class="conta cinza">Não testado<b>' + g.nt.length + '</b></div><div class="aparelho">' + esc(infoAparelho.substring(0, 230)) + '</div></div>';
      $('app').innerHTML = moldura('Diagnóstico para LG NetCast', h, 'Use as setas e OK. Comece pelo item 1.');
    },
    focar: function (i) { if (i !== focoMenu) { focoMenu = i; inicio.desenhar(); } },
    ok: function () { MENU[focoMenu][1](); },
    tecla: function (k) {
      if (k === K.CIMA) { focoMenu = Math.max(0, focoMenu - 1); inicio.desenhar(); }
      if (k === K.BAIXO) { focoMenu = Math.min(MENU.length - 1, focoMenu + 1); inicio.desenhar(); }
      if (k === K.OK) { inicio.ok(); }
    }
  };

  /* ---- 1. Basicos ---- */
  var rodando = null, ocupado = false;
  var basicos = Lista('Testes básicos', function () {
    var l = [{ id: '', nome: ocupado ? 'Testando, aguarde' : 'Iniciar todos', s: '', d: 'Testa JavaScript, JSON, rede, HTTPS, imagens e gravação. Leva cerca de um minuto.' }];
    T.ordem.forEach(function (id) { var x = linha(id, 'Ainda não testado.'); if (id === rodando) { x.s = 'roda'; } l.push(x); });
    return l;
  }, function (item) {
    if (ocupado) { return; }
    ocupado = true;
    T.executar(item.id ? [item.id] : T.ordem, function (id) { rodando = id; if (tela === basicos) { basicos.desenhar(); } }, function () { ocupado = false; if (tela === basicos) { basicos.desenhar(); } });
  });

  /* ---- 2. Tela ---- */
  var telaBordas = {
    desenhar: function () {
      var d = document.documentElement;
      $('app').innerHTML = '<div class="borda"></div><div class="canto" style="left:0;top:0">1</div><div class="canto" style="right:0;top:0">2</div>' +
        '<div class="canto" style="left:0;bottom:0">3</div><div class="canto" style="right:0;bottom:0">4</div><div class="medidas">' +
        '<p>Procure os quadrados 1, 2, 3 e 4 nos cantos.</p><p class="ciano">Janela: ' + window.innerWidth + ' × ' + window.innerHeight + ' · Área útil: ' + d.clientWidth + ' × ' + d.clientHeight +
        '</p><p class="ciano">Tela: ' + screen.width + ' × ' + screen.height + ' · Escala: ' + (window.devicePixelRatio || 'não informada') + '</p><br>' +
        '<p style="font-size:4.5rem">Texto de 45: ação e coração</p><p style="font-size:3.8rem">Texto de 38: ação e coração</p>' +
        '<p style="font-size:3rem">Texto de 30: ação e coração</p><p style="font-size:2.6rem">Texto de 26: ação e coração</p><p style="font-size:2.2rem">Texto de 22: ação e coração</p><br><p>Aperte OK para responder.</p></div>';
    },
    medidas: function () { return 'Janela ' + window.innerWidth + ' × ' + window.innerHeight + ', tela ' + screen.width + ' × ' + screen.height + '.'; },
    focar: function () { return; },
    ok: function () {
      perguntar('Você viu os quatro quadrados inteiros, 1, 2, 3 e 4?', [['Sim, os quatro', 'ok'], ['Não, algum ficou cortado', 'falha']], function (a) {
        if (!a) { return mostrar(inicio); }
        T.marcar('tela_bordas', a, telaBordas.medidas());
        perguntar('Do lugar onde você assiste, deu para ler até a menor linha, de 22?', [['Sim, todas', 'ok'], ['Li até a de 26', '26'], ['Li até a de 30 ou maior', '30']], function (b) {
          if (b) { T.marcar('tela_texto', b === 'ok' ? 'ok' : 'falha', b === 'ok' ? 'Todas as linhas legíveis.' : 'Menor linha legível: ' + b + '. O projeto deve usar textos maiores.'); }
          mostrar(inicio);
        });
      });
    },
    tecla: function (k) { if (k === K.OK) { telaBordas.ok(); } },
    voltar: function () { mostrar(inicio); }
  };

  /* ---- 3. Controle remoto ---- */
  var GRUPOS = [
    ['tecla_setas', [[37, 'Esquerda'], [38, 'Cima'], [39, 'Direita'], [40, 'Baixo']]], ['tecla_ok', [[13, 'OK']]], ['tecla_voltar', [[461, 'BACK']]],
    ['tecla_cores', [[403, 'Vermelha'], [404, 'Verde'], [405, 'Amarela'], [406, 'Azul']]],
    ['tecla_numeros', [[48, '0'], [49, '1'], [50, '2'], [51, '3'], [52, '4'], [53, '5'], [54, '6'], [55, '7'], [56, '8'], [57, '9']]],
    ['tecla_canal', [[33, 'Canal +'], [34, 'Canal -']]],
    ['tecla_midia', [[415, 'Play'], [19, 'Pause'], [413, 'Stop'], [412, 'Retroceder'], [417, 'Avançar']]], ['tecla_info', [[457, 'INFO']]]
  ];
  var vistas, ultima, baixada, inicioTecla, contagem, repete, okLongo, okSeguidos, fimOk;
  var controle = {
    livre: true,
    desenhar: function () {
      if (!vistas) { vistas = {}; ultima = 'nenhuma'; baixada = 0; repete = ''; okLongo = ''; okSeguidos = 0; fimOk = 0; }
      var h = '<div class="teclas">', i, j;
      for (i = 0; i < GRUPOS.length; i++) {
        for (j = 0; j < GRUPOS[i][1].length; j++) { h += '<span class="tecla' + (vistas[GRUPOS[i][1][j][0]] ? ' ok' : '') + '">' + GRUPOS[i][1][j][1] + '</span>'; }
        if (i === 2 || i === 3 || i === 4) { h += '<div class="quebra"></div>'; }
      }
      h += '<div class="quebra"></div><span class="tecla' + (repete ? ' ok' : '') + '">Segure Direita por 2 s</span><span class="tecla' + (okLongo ? ' ok' : '') + '">Segure OK por 2 s</span></div>' +
        '<div class="detalhe">Última tecla recebida: ' + esc(ultima) + '. A tecla EXIT é reservada pela LG e fecha a página.</div>';
      $('app').innerHTML = moldura('Controle remoto: aperte cada tecla uma vez', h, '<span class="voltar" data-voltar="1">Concluir</span>Para concluir: OK três vezes seguidas, ou BACK duas vezes');
    },
    focar: function () { return; },
    ok: function () { return; },
    baixou: function (k) {
      var agora = new Date().getTime(), concluir = false;
      if (baixada !== k) { baixada = k; inicioTecla = agora; contagem = 1; } else { contagem++; }
      if (k === 39 && contagem >= 5) { repete = 'Repetiu a cada ' + Math.round((agora - inicioTecla) / (contagem - 1)) + ' ms.'; }
      if (contagem > 1) { return; }
      if (k === K.VOLTAR && vistas[k]) { concluir = true; }
      if (k !== K.OK) { okSeguidos = 0; }
      vistas[k] = true;
      ultima = 'código ' + k;
      controle.desenhar();
      if (concluir) { controle.voltar(); }
    },
    soltou: function (k) {
      var agora = new Date().getTime(), durou = baixada === k ? agora - inicioTecla : 0;
      if (k === K.OK && baixada === k) {
        if (durou >= 1000) { okLongo = 'Segurar OK foi percebido: ' + durou + ' ms, ' + contagem + ' aviso(s).'; okSeguidos = 0; }
        else { okSeguidos = agora - fimOk < 1500 ? okSeguidos + 1 : 1; }
        fimOk = agora;
      }
      baixada = 0;
      controle.desenhar();
      if (okSeguidos >= 3) { controle.voltar(); }
    },
    voltar: function () {
      var faltou = !repete || !okLongo;
      GRUPOS.forEach(function (g) { g[1].forEach(function (t) { if (!vistas[t[0]]) { faltou = true; } }); });
      function gravar(apertou) {
        function salvar(id, certo, d) { T.marcar(id, certo ? 'ok' : apertou ? 'falha' : 'nt', d); }
        GRUPOS.forEach(function (g) {
          var faltam = g[1].filter(function (t) { return !vistas[t[0]]; }).map(function (t) { return t[1]; });
          salvar(g[0], !faltam.length, faltam.length ? 'Não chegou à página: ' + faltam.join(', ') + '.' : 'Todas chegaram à página.');
        });
        salvar('tecla_repete', !!repete, repete || 'Repetição não percebida.');
        salvar('tecla_ok_longo', !!okLongo, okLongo || 'OK longo não percebido.');
        vistas = null;
        mostrar(inicio);
      }
      if (!faltou) { return gravar(true); }
      perguntar('Algumas teclas não acenderam. Você apertou todas elas, e segurou Direita e OK por 2 segundos?',
        [['Quero continuar testando', 'c'], ['Sim, apertei todas', 's'], ['Não, algumas eu não apertei ou não existem no controle', 'n']], function (v) {
          okSeguidos = 0;
          if (v === 's') { gravar(true); } else if (v === 'n') { gravar(false); } else { controle.desenhar(); }
        });
    }
  };

  /* ---- 4. Audio e video ---- */
  var midias = Lista('Áudio e vídeo: um teste por vez', function () {
    var l = Object.keys(ZD.midia.ITENS).map(function (id) { return linha(id, 'Vídeo de teste com um contador. O som é um tom contínuo: deixe o volume baixo.'); });
    l.splice(7, 0, linha('lg_pausa', 'Feito dentro do teste MP4 720p: use o botão Pausar.'), linha('lg_avanco', 'Feito dentro do teste MP4 720p: use o botão Avançar.'));
    l.push(linha('wmv_vc1', 'Documentado pela LG, mas não tenho uma ferramenta que gere um arquivo VC-1 válido. Fica como não testado.'));
    return l;
  }, function (item) {
    if (item.id === 'wmv_vc1') { return; }
    if (item.id === 'lg_pausa' || item.id === 'lg_avanco') { return mostrar(Player('lg_mp4')); }
    if (item.id.indexOf('lg_') === 0 && !ZD.midia.objetoLg()) {
      T.marcar(item.id, 'nt', 'O objeto de vídeo da LG não respondeu neste navegador. Falta testar em aplicativo empacotado.');
      return midias.desenhar();
    }
    mostrar(Player(item.id));
  });

  function Player(id) {
    var p = null, relogio = null, foco = 0, pausado = false, avanco = 0, anterior = 0, erro = '', t0 = 0, comecou = 0, aviso = '', acabou = false, ultimo = null;
    var BOTOES = [['Pausar ou continuar', alternar], ['Avançar 10 s', adiantar], ['Parar e responder', responder]];
    function botoes() {
      var h = '';
      for (var i = 0; i < BOTOES.length; i++) { h += '<div class="botao' + (i === foco ? ' foco' : '') + '" data-i="' + i + '">' + BOTOES[i][0] + '</div>'; }
      $('botoes').innerHTML = h;
    }
    function seg(ms) { return Math.round(ms / 1000) + ' s'; }
    function atualizar() {
      var s;
      try { s = p.ler(); } catch (e) { s = { estado: 'sem resposta', pos: 0, dur: 0, erro: null }; }
      ultimo = s;
      /* Um salto por busca nao conta como reproducao. */
      if (s.pos > anterior && s.pos - anterior < 2500) { avanco += s.pos - anterior; }
      anterior = s.pos;
      if (avanco > 0 && !comecou) { comecou = new Date().getTime() - t0; }
      if (s.erro) { erro = s.erro; }
      $('estado').innerHTML = '<p>Estado: <span class="ciano">' + esc(s.estado) + '</span></p><p>Posição: ' + seg(s.pos) + (s.dur ? ' de ' + seg(s.dur) : '') + '</p><p>' +
        (comecou ? 'Começou em cerca de ' + comecou + ' ms' : 'Ainda não começou') + '</p>' + (erro ? '<p class="vermelho">Erro: ' + esc(erro) + '</p>' : '') + '<p class="cinza">' + esc(aviso) + '</p>';
      if ((erro && avanco < 3000) || (!comecou && new Date().getTime() - t0 > 25000)) {
        if (!erro) { erro = 'não começou em 25 segundos'; }
        responder();
      } else if (s.estado === 'terminou') { responder(); }
    }
    /* Pausa e avanco so valem como resultado com o objeto da LG. */
    function anotar(teste, certo, d) { aviso = d; if (id === 'lg_mp4') { T.marcar(teste, certo ? 'ok' : 'falha', d); } }
    function alternar() {
      if (!comecou) { aviso = 'Espere o vídeo começar.'; return; }
      try { if (pausado) { p.continuar(); } else { p.pausar(); } } catch (e) { return anotar('lg_pausa', false, 'Erro ao pausar: ' + e.message + '.'); }
      pausado = !pausado;
      setTimeout(function () {
        if (acabou) { return; }
        var a = p.ler().pos, esperado = pausado;
        setTimeout(function () {
          if (acabou || pausado !== esperado) { return; }
          var andou = p.ler().pos - a;
          if (esperado) { if (andou >= 300) { anotar('lg_pausa', false, 'A posição continuou andando na pausa.'); } else { aviso = 'Pausou. Aperte de novo para continuar.'; } }
          else { anotar('lg_pausa', andou > 0, andou > 0 ? 'Pausou e continuou.' : 'Pausou, mas não continuou.'); }
        }, 1500);
      }, 800);
    }
    function adiantar() {
      if (!comecou) { aviso = 'Espere o vídeo começar.'; return; }
      if (pausado) { aviso = 'Continue o vídeo antes de avançar.'; return; }
      var de = p.ler(), alvo = de.pos + 10000;
      if (de.dur && alvo > de.dur - 3000) { aviso = 'Muito perto do fim. Abra o teste de novo e avance nos primeiros segundos.'; return; }
      try { p.ir(alvo); } catch (e) { return anotar('lg_avanco', false, 'Erro ao avançar: ' + e.message + '.'); }
      aviso = 'Avançando';
      setTimeout(function () {
        if (acabou) { return; }
        var foi = p.ler().pos;
        anotar('lg_avanco', foi >= alvo - 2000, 'De ' + seg(de.pos) + ' para ' + seg(foi) + '.');
      }, 3000);
    }
    function fechar() { acabou = true; clearInterval(relogio); if (p) { p.fechar(); p = null; } T.encerrar(); }
    function gravar(resposta) { var v = ZD.midia.veredito(id, avanco, erro, resposta); T.marcar(id, v[0], v[1]); mostrar(midias); }
    function responder() {
      if (acabou) { return; }
      fechar();
      if (erro && avanco < 3000) { return gravar('nada'); }
      var audio = ZD.midia.soAudio(id);
      perguntar(audio ? 'Você ouviu o som?' : 'O que você viu e ouviu?', audio ? [['Sim, ouvi', 'tudo'], ['Não ouvi nada', 'nada']] :
        [['Imagem em movimento e som', 'tudo'], ['Só imagem', 'imagem'], ['Só som', 'som'], ['Nada, ou imagem travada', 'nada']],
        function (v) { if (v) { gravar(v); } else { T.marcar(id, 'nt', 'Teste encerrado sem resposta.'); mostrar(midias); } });
    }
    return {
      desenhar: function () {
        if (p) { return botoes(); }
        $('app').innerHTML = moldura(ZD.nome(id), '<div id="video-area"></div><div class="estado" id="estado"></div><div class="botoes" id="botoes"></div>', PE_VOLTAR + 'Vídeo de teste próprio, sem conteúdo de terceiros');
        botoes();
        T.iniciar(id);
        t0 = new Date().getTime();
        p = ZD.midia.abrir(id, $('video-area'));
        if (!p) { T.encerrar(); T.marcar(id, 'falha', 'Este navegador não tem o elemento de mídia HTML5.'); acabou = true; return setTimeout(function () { mostrar(midias); }, 100); }
        setTimeout(function () { if (!acabou) { try { p.tocar(); } catch (e) { erro = e.message; } } }, 700);
        relogio = setInterval(atualizar, 500);
      },
      focar: function (i) { if (i !== foco) { foco = i; botoes(); } },
      ok: function () { BOTOES[foco][1](); },
      tecla: function (k) {
        if (k === K.ESQ) { foco = Math.max(0, foco - 1); botoes(); }
        if (k === K.DIR) { foco = Math.min(2, foco + 1); botoes(); }
        if (k === K.OK) { BOTOES[foco][1](); }
      },
      voltar: responder,
      sair: function () { if (!acabou) { fechar(); } }
    };
  }

  /* ---- 5 e 6. Testes com progresso e cancelamento ---- */
  var ativo = null, cancelar = null, andamento = '';
  function comProgresso(id, alvo, comecar) {
    ativo = id;
    andamento = 'Preparando';
    alvo.desenhar();
    cancelar = comecar(function (texto) { andamento = texto; if (tela === alvo && ativo === id) { alvo.desenhar(); } }, function () {
      ativo = null;
      cancelar = null;
      if (tela === alvo) { alvo.desenhar(); }
    }) || null;
    if (!ativo) { cancelar = null; }
  }
  function comAtivo(l) {
    l.forEach(function (x) { if (x.id === ativo) { x.s = 'roda'; x.d = andamento + ' (BACK cancela)'; } });
    return l;
  }
  function voltarCancelando() { if (cancelar) { cancelar(); } else if (!ativo) { mostrar(inicio); } }

  var IDS_LISTA = ['lista_64k', 'lista_256k', 'lista_1m', 'lista_2m', 'lista_5m', 'lista_10m', 'lista_blocos'];
  var listas = Lista('Listas e arquivos: do menor para o maior', function () {
    return comAtivo(IDS_LISTA.map(function (id) { return linha(id, T.bloqueio(id) || 'Lista fictícia. Pronta para testar.'); }));
  }, function (item) {
    if (ativo || T.bloqueio(item.id)) { return; }
    function ir() { comProgresso(item.id, listas, function (p, f) { return T.testarLista(item.id, p, f); }); }
    if (item.id !== 'lista_5m' && item.id !== 'lista_10m') { return ir(); }
    perguntar('Este arquivo é grande. A página pode ficar lenta ou fechar. Se fechar, abra de novo: o resultado fica anotado. Continuar?', [['Sim, testar', 1], ['Não', 0]], function (v) { if (v) { ir(); } else { listas.desenhar(); } });
  });
  listas.voltar = voltarCancelando;

  var memoria = Lista('Memória e gravação', function () {
    var m = T.marcaAnterior();
    return comAtivo([
      linha('mem_api', 'Mostra a memória usada pela página. A LG não oferece consulta da memória livre: só um aviso quando ela está acabando.'),
      linha('cpu', 'Mede quantos itens a TV lê por segundo.'), linha('rolagem', 'Troca linhas na tela 40 vezes. Leva alguns segundos.'),
      linha('catalogo', 'Guarda 5 mil itens por vez, até 100 mil. Para sozinho se a TV avisar pouca memória ou ficar lenta.'),
      linha('ls_cota', 'Grava aos poucos até 5 milhões de caracteres e apaga no fim.'),
      { id: 'persiste', nome: ZD.nome('persiste'), s: ZD.estado(R, 'persiste'), d: m.preparada ? 'Preparado. Agora desligue a TV, tire da tomada por 1 minuto, ligue e volte a esta tela.' :
        (R.persiste && R.persiste.d) || (m.local || m.cookie ? 'Encontrei a marca de uma abertura anterior. Aperte OK para conferir.' : 'Aperte OK para preparar o teste.') }
    ]);
  }, function (item) {
    if (ativo) { return; }
    var v;
    if (item.id === 'mem_api') {
      v = T.memoriaUsada();
      T.marcar('mem_api', v === null ? 'falha' : 'ok', v === null ? 'A API da LG não existe neste navegador. Não há outra forma documentada de medir.' : 'Valor informado: ' + v + '. A LG não documenta a unidade, e não informa a memória livre.');
      return memoria.desenhar();
    }
    if (item.id === 'persiste') { return persistencia(); }
    if ((item.id === 'catalogo') && T.memoriaBaixa()) { return; }
    comProgresso(item.id, memoria, function (p, f) {
      if (item.id === 'cpu') { return void setTimeout(function () { T.velocidade(f); }, 100); }
      if (item.id === 'rolagem') { return void T.rolagem($('linhas'), f); }
      return item.id === 'catalogo' ? T.catalogo(p, f) : T.cota(p, f);
    });
  });
  memoria.voltar = voltarCancelando;

  function persistencia() {
    var m = T.marcaAnterior();
    function preparar() {
      if (!T.prepararPersistencia()) { T.marcar('persiste', 'falha', 'Não foi possível gravar a marca.'); }
      memoria.desenhar();
    }
    perguntar(m.local || m.cookie ? 'Encontrei dados de uma abertura anterior. Você desligou a TV e tirou da tomada depois de preparar o teste?' : 'O que você quer fazer?',
      m.local || m.cookie ? [['Sim, desliguei', 'sim'], ['Não. Preparar de novo', 'preparar']] : [['Preparar o teste agora', 'preparar'], ['Eu já tinha preparado, e os dados sumiram', 'sumiu']], function (v) {
        var d = 'localStorage: ' + (m.local ? 'continuou' : 'sumiu') + '. Cookie: ' + (m.cookie ? 'continuou' : 'sumiu') + '.';
        if (v === 'preparar') { return preparar(); }
        if (v === 'sim') { T.marcar('persiste', m.local ? 'ok' : 'falha', d); }
        if (v === 'sumiu') { T.marcar('persiste', 'falha', d); }
        memoria.desenhar();
      });
  }

  /* ---- 7. Resultados ---- */
  var ABAS = [['ok', 'Compatível'], ['falha', 'Incompatível'], ['nt', 'Não testado']], aba = 0;
  var resultados = Lista(function () {
    var g = ZD.agrupar(R);
    return ABAS[aba][1] + ' (' + g[ABAS[aba][0]].length + ')';
  }, function () {
    return ZD.agrupar(R)[ABAS[aba][0]].map(function (id) { return linha(id, 'Ainda não testado.'); });
  }, function () { return; }, 'Esquerda e direita trocam o grupo. Fotografe os três grupos.');
  var teclaLista = resultados.tecla, desenharLista = resultados.desenhar;
  resultados.desenhar = function () {
    desenharLista();
    var c = document.createElement('div');
    c.className = 'codigo';
    c.appendChild(document.createTextNode(ZD.codificar(R, naTv)));
    $('app').appendChild(c);
  };
  resultados.tecla = function (k) {
    if (k === K.ESQ || k === K.DIR) { aba = (aba + (k === K.DIR ? 1 : 2)) % 3; resultados.desenhar(); } else { teclaLista(k); }
  };

  /* ---- Entrada ---- */
  function atual() { return pergunta || tela; }
  /* O ponteiro pode gerar tecla OK e clique juntos: so a primeira acao vale. */
  function repetida() { var agora = new Date().getTime(), sim = agora - ultimaAcao < 350; ultimaAcao = agora; return sim; }

  document.onkeydown = function (e) {
    var k = (e || window.event).keyCode, a = atual();
    if (!naTv && (k === 8 || k === 27)) { k = K.VOLTAR; }
    if (!a) { return true; }
    if (a.livre) { a.baixou(k); return false; }
    if (k === K.VOLTAR) { if (!a.voltar) { return true; } if (!repetida()) { a.voltar(); } return false; }
    if (k === K.OK) { if (!repetida()) { a.tecla(k); } return false; }
    if (k >= 37 && k <= 40) { a.tecla(k); return false; }
    return true;
  };
  document.onkeyup = function (e) {
    var k = (e || window.event).keyCode, a = atual();
    if (!naTv && (k === 8 || k === 27)) { k = K.VOLTAR; }
    if (a && a.livre) { a.soltou(k); return false; }
    return true;
  };
  function achar(alvo, atributo) {
    while (alvo && alvo.getAttribute) { if (alvo.getAttribute(atributo) !== null) { return alvo.getAttribute(atributo); } alvo = alvo.parentNode; }
    return null;
  }
  document.onmouseover = function (e) { var i = achar(e.target, 'data-i'); if (i !== null && atual()) { atual().focar(Number(i)); } };
  document.onclick = function (e) {
    var a = atual(), i = achar(e.target, 'data-i');
    if (!a || repetida()) { return; }
    if (achar(e.target, 'data-voltar') !== null) { a.voltar(); }
    else if (i !== null) { a.focar(Number(i)); a.ok(); }
    else if (a === telaBordas) { a.ok(); }
  };

  window.onerror = function (msg, arq, lin) { erroPagina = 'Erro da página, fotografe: ' + msg + ' (' + String(arq).split('/').pop() + ':' + lin + ')'; if (tela && !pergunta && !tela.sair) { tela.desenhar(); } return false; };
  window.onresize = ajustar;
  window.onload = function () {
    ajustar();
    T.carregar();
    mostrar(inicio);
  };
}());
