/* Gera as listas FICTICIAS de dados/. Uso: node tools/gerar-listas.js */
var fs = require('fs'), path = require('path');
[['64k', 65536], ['256k', 262144], ['1m', 1048576], ['2m', 2097152], ['5m', 5242880], ['10m', 10485760]].forEach(function (l) {
  var partes = ['#EXTM3U\n'], tamanho = 8, n = 0, item;
  while (true) {
    item = '#EXTINF:-1 tvg-id="" tvg-name="Titulo Ficticio ' + (n + 1) + '" tvg-logo="http://imagem.exemplo.invalid/capa/' + (n + 1) + '.jpg" group-title="Filmes | Grupo ' + (n % 60) + '",Titulo Ficticio ' + (n + 1) + ' (1999)\nhttp://exemplo.invalid/movie/usuario/senha/' + (n + 1) + '.mp4\n';
    if (tamanho + item.length + 24 > l[1]) { break; }
    partes.push(item); tamanho += item.length; n++;
  }
  partes.push('#ZENTV-FIM:' + n + '\n');
  fs.writeFileSync(path.join(__dirname, '..', 'dados', 'lista-' + l[0] + '.m3u'), partes.join(''));
});
