/* ZENTV DIAGNOSTIC: registro dos testes, resultados e codigo de envio. Sem DOM. ES5. */
var ZD = (function () {
  'use strict';

  /* A ordem define o codigo de resultado. Item novo entra somente no fim; mudou algo antes, troque VERSAO. */
  var VERSAO = '1';
  var TESTES = [
    ['es5_sintaxe', 'JavaScript ES5: sintaxe e modo estrito'],
    ['es5_objetos', 'JavaScript ES5: objetos'],
    ['es5_vetores', 'JavaScript ES5: listas e funções'],
    ['es5_texto', 'JavaScript ES5: texto e datas'],
    ['json', 'JSON'],
    ['relogio', 'Temporizadores'],
    ['xhr', 'XMLHttpRequest'],
    ['xhr_erro', 'XMLHttpRequest: aviso de arquivo inexistente'],
    ['https', 'Página aberta por HTTPS'],
    ['cors', 'HTTPS com outro site (CORS)'],
    ['faixas', 'Leitura de parte de um arquivo (Range)'],
    ['img_png', 'Imagem PNG'],
    ['img_jpg', 'Imagem JPEG'],
    ['img_gif', 'Imagem GIF'],
    ['ls', 'localStorage: gravar, ler e apagar'],
    ['websql', 'Banco WebSQL'],
    ['worker', 'Web Worker'],
    ['info_lg', 'Informações do aparelho (objeto LG)'],
    ['video_lg', 'Objeto de vídeo da LG presente'],
    ['tela_bordas', 'Bordas da tela visíveis'],
    ['tela_texto', 'Texto legível à distância'],
    ['tecla_setas', 'Controle: setas'],
    ['tecla_ok', 'Controle: OK'],
    ['tecla_voltar', 'Controle: BACK'],
    ['tecla_cores', 'Controle: teclas coloridas'],
    ['tecla_numeros', 'Controle: números'],
    ['tecla_canal', 'Controle: canal + e -'],
    ['tecla_midia', 'Controle: teclas de reprodução'],
    ['tecla_info', 'Controle: INFO'],
    ['tecla_repete', 'Controle: segurar seta direita'],
    ['tecla_ok_longo', 'Controle: segurar OK'],
    ['lg_mp4', 'MP4 H.264 Main 720p + AAC (objeto LG)'],
    ['lg_mp4_high', 'MP4 H.264 High 4.1 1080p + AAC (objeto LG)'],
    ['lg_ts', 'TS H.264 + AAC (objeto LG)'],
    ['lg_hls', 'HLS .m3u8 (objeto LG)'],
    ['lg_avi', 'AVI DivX 5 + MP3 (objeto LG)'],
    ['lg_mp3', 'Áudio MP3 (objeto LG)'],
    ['lg_wma', 'Áudio WMA (objeto LG)'],
    ['lg_pausa', 'Pausar e continuar (objeto LG)'],
    ['lg_avanco', 'Avançar 10 segundos (objeto LG)'],
    ['h5_mp4', 'MP4 H.264 Main 720p + AAC (vídeo HTML5)'],
    ['h5_mp3', 'Áudio MP3 (HTML5)'],
    ['wmv_vc1', 'WMV VC-1 + WMA'],
    ['lista_64k', 'Lista de 64 KB'],
    ['lista_256k', 'Lista de 256 KB'],
    ['lista_1m', 'Lista de 1 MB'],
    ['lista_2m', 'Lista de 2 MB'],
    ['lista_5m', 'Lista de 5 MB'],
    ['lista_10m', 'Lista de 10 MB'],
    ['lista_blocos', '10 blocos de 1 MB, descartando cada um'],
    ['mem_api', 'Consulta de memória usada (API da LG)'],
    ['cpu', 'Velocidade de leitura de itens'],
    ['rolagem', 'Troca rápida de linhas na tela'],
    ['catalogo', 'Catálogo compacto: até 100 mil itens'],
    ['ls_cota', 'Espaço do localStorage'],
    ['persiste', 'Dados continuam após desligar a TV']
  ];
  /* nt = nao testado; int = interrompido (conta como nao testado). */
  var ESTADOS = ['nt', 'ok', 'falha', 'int'];
  var LETRAS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

  var ERROS_LG = {
    0: 'formato de áudio ou vídeo não suportado', 1: 'não conectou ao servidor ou a conexão caiu', 2: 'erro não identificado',
    1000: 'arquivo não encontrado', 1001: 'protocolo inválido', 1002: 'falha de DRM', 1003: 'lista vazia',
    1004: 'lista não reconhecida', 1005: 'ASX inválido', 1006: 'erro ao baixar a lista', 1007: 'memória insuficiente',
    1008: 'lista de endereços inválida', 1009: 'item da lista não reproduzível', 1100: 'erro de DRM não identificado',
    1101: 'licença local incorreta', 1102: 'licença incorreta recebida do servidor', 1103: 'licença vencida'
  };

  function nome(id) {
    for (var i = 0; i < TESTES.length; i++) { if (TESTES[i][0] === id) { return TESTES[i][1]; } }
    return id;
  }

  function estado(resultados, id) { return resultados[id] ? resultados[id].s : 'nt'; }

  /* Grupos pedidos no relatorio: compativel, incompativel e nao testado. */
  function agrupar(resultados) {
    var g = { ok: [], falha: [], nt: [] };
    for (var i = 0; i < TESTES.length; i++) {
      var s = estado(resultados, TESTES[i][0]);
      g[s === 'int' ? 'nt' : s].push(TESTES[i][0]);
    }
    return g;
  }

  function soma(texto) {
    var n = 7;
    for (var i = 0; i < texto.length; i++) { n = (n * 31 + texto.charCodeAt(i)) % 1021; }
    return LETRAS.charAt(n >> 5) + LETRAS.charAt(n & 31);
  }

  /* So os estados entram no codigo: nada de endereco, senha, numero de serie ou texto livre. */
  function codificar(resultados, naTv) {
    var bits = '', corpo = naTv ? 'T' : 'C', i;
    for (i = 0; i < TESTES.length; i++) {
      var n = ESTADOS.indexOf(estado(resultados, TESTES[i][0]));
      bits += (n >> 1) + '' + (n & 1);
    }
    while (bits.length % 5) { bits += '0'; }
    for (i = 0; i < bits.length; i += 5) { corpo += LETRAS.charAt(parseInt(bits.substr(i, 5), 2)); }
    corpo += soma(VERSAO + corpo);
    return 'ZD' + VERSAO + '-' + corpo.replace(/(.{4})(?=.)/g, '$1-');
  }

  function decodificar(codigo) {
    var limpo = String(codigo).toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (limpo.substr(0, 3) !== 'ZD' + VERSAO) { return null; }
    var corpo = limpo.substr(3, 1) + limpo.substr(4).replace(/O/g, '0').replace(/[IL]/g, '1');
    var total = 1 + Math.ceil(TESTES.length * 2 / 5) + 2;
    if (corpo.length !== total || soma(VERSAO + corpo.slice(0, -2)) !== corpo.slice(-2)) { return null; }
    var bits = '', r = {}, i;
    for (i = 1; i < corpo.length - 2; i++) {
      var v = LETRAS.indexOf(corpo.charAt(i)).toString(2);
      while (v.length < 5) { v = '0' + v; }
      bits += v;
    }
    for (i = 0; i < TESTES.length; i++) { r[TESTES[i][0]] = { s: ESTADOS[parseInt(bits.substr(i * 2, 2), 2)], d: '' }; }
    return { naTv: corpo.charAt(0) === 'T', resultados: r };
  }

  /* Conta itens de um texto M3U por partes. Guarda so a linha incompleta. */
  function Contador() { this.resto = ''; this.itens = 0; this.fim = -1; }
  Contador.prototype.ler = function (parte) {
    var texto = this.resto + parte, de = 0, ate;
    while ((ate = texto.indexOf('\n', de)) >= 0) {
      this.linha(texto.substring(de, ate));
      de = ate + 1;
    }
    this.resto = texto.substring(de);
  };
  Contador.prototype.linha = function (linha) {
    if (linha.charAt(0) !== '#') { return; }
    if (linha.indexOf('#EXTINF:') === 0) { this.itens++; }
    else if (linha.indexOf('#ZENTV-FIM:') === 0) { this.fim = parseInt(linha.substring(11), 10); }
  };
  Contador.prototype.completo = function () { return this.fim > 0 && this.fim === this.itens; };

  function tamanho(bytes) {
    return bytes >= 1048576 ? (bytes / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.round(bytes / 1024) + ' KB';
  }

  return { VERSAO: VERSAO, TESTES: TESTES, ERROS_LG: ERROS_LG, nome: nome, estado: estado, agrupar: agrupar,
    codificar: codificar, decodificar: decodificar, Contador: Contador, tamanho: tamanho };
}());
if (typeof module !== 'undefined' && module.exports) { module.exports = ZD; }
