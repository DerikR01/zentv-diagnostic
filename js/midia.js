/* ZENTV DIAGNOSTIC: reproducao, um item por vez, sempre iniciada pelo usuario. ES5. */
(function () {
  'use strict';
  var ITENS = {
    lg_mp4: 'media/mp4-main-720p.mp4', lg_mp4_high: 'media/mp4-high-1080p.mp4', lg_ts: 'media/ts-main-720p.ts',
    lg_hls: 'media/hls/lista.m3u8', lg_avi: 'media/avi-divx5-mp3.avi', lg_mp3: 'media/audio.mp3', lg_wma: 'media/audio.wma',
    h5_mp4: 'media/mp4-main-720p.mp4', h5_mp3: 'media/audio.mp3'
  };
  var ESTADOS_LG = ['parado', 'tocando', 'pausado', 'conectando', 'carregando', 'terminou', 'erro'];

  function soAudio(id) { return /mp3$|wma$/.test(id) && id !== 'lg_avi'; }

  function objetoLg() {
    var caixa = document.createElement('div'), existe = false;
    caixa.innerHTML = '<object type="application/x-netcast-av" width="1" height="1"></object>';
    document.body.appendChild(caixa);
    try { existe = caixa.firstChild.playState !== undefined && caixa.firstChild.playState !== null; } catch (e) { existe = false; }
    document.body.removeChild(caixa);
    return existe;
  }

  function absoluto(caminho) { return location.href.replace(/[?#].*$/, '').replace(/[^\/]*$/, '') + caminho; }

  /* Interface comum: ler() -> {estado, pos, dur, erro} em ms; pausar, continuar, ir, fechar. */
  function abrir(id, caixa) {
    var url = absoluto(ITENS[id]), largura = caixa.offsetWidth, altura = caixa.offsetHeight, o;
    if (id.indexOf('lg_') === 0) {
      caixa.innerHTML = '<object id="media" type="application/x-netcast-av" data="' + url.replace(/&/g, '&amp;').replace(/"/g, '&quot;') +
        '" width="' + largura + '" height="' + altura + '" autoStart="true"></object>';
      o = caixa.firstChild;
      return {
        ler: function () {
          var s = Number(o.playState), e = null;
          if (s === 6) { e = 'código ' + o.error + ': ' + (ZD.ERROS_LG[o.error] || 'sem descrição da LG'); }
          return { estado: ESTADOS_LG[s] || 'desconhecido', pos: Number(o.playPosition) || 0, dur: Number(o.playTime) || 0, erro: e };
        },
        tocar: function () { if (Number(o.playState) === 0) { o.play(1); } },
        pausar: function () { o.play(0); }, continuar: function () { o.play(1); }, ir: function (ms) { o.seek(ms); },
        fechar: function () { try { o.stop(); } catch (e) { caixa.innerHTML = ''; } caixa.innerHTML = ''; }
      };
    }
    o = document.createElement(soAudio(id) ? 'audio' : 'video');
    if (!o.play) { return null; }
    o.setAttribute('width', largura);
    o.setAttribute('height', altura);
    o.src = url;
    caixa.innerHTML = '';
    caixa.appendChild(o);
    return {
      ler: function () {
        var e = o.error ? 'código ' + o.error.code + ' do HTML5' : null;
        return { estado: e ? 'erro' : o.ended ? 'terminou' : o.paused ? 'pausado' : o.readyState < 3 ? 'carregando' : 'tocando', pos: Math.round((o.currentTime || 0) * 1000), dur: o.duration > 0 && isFinite(o.duration) ? Math.round(o.duration * 1000) : 0, erro: e };
      },
      tocar: function () { var p = o.play(); if (p && p['catch']) { p['catch'](function () { return null; }); } },
      pausar: function () { o.pause(); }, continuar: function () { o.play(); }, ir: function (ms) { o.currentTime = ms / 1000; },
      fechar: function () { try { o.pause(); o.src = ''; } catch (e) { caixa.innerHTML = ''; } caixa.innerHTML = ''; }
    };
  }

  /* Compativel exige as duas coisas: posicao avancando e confirmacao de quem esta vendo. */
  function veredito(id, avanco, erro, resposta) {
    var andou = 'A posição avançou ' + (avanco / 1000).toFixed(1).replace('.', ',') + ' s.';
    if (resposta === 'tudo') {
      if (avanco >= 3000) { return ['ok', andou + ' Confirmado por você.']; }
      return ['falha', 'Você confirmou a reprodução, mas a TV não informou a posição por 3 s. Retomar de onde parou pode falhar.'];
    }
    if (resposta === 'imagem') { return ['falha', 'Parcial: imagem sem som. ' + andou]; }
    if (resposta === 'som') { return ['falha', 'Parcial: som sem imagem. ' + andou]; }
    return ['falha', erro ? 'Erro, ' + erro + '.' : 'Não reproduziu. ' + andou];
  }

  ZD.midia = { ITENS: ITENS, soAudio: soAudio, objetoLg: objetoLg, abrir: abrir, veredito: veredito };
}());
