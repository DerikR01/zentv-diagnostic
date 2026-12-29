/* Le o codigo mostrado na TV. Uso: node tools/ler-codigo.js ZD1-XXXX-... */
var ZD = require('../js/nucleo.js'), lido = ZD.decodificar(process.argv[2] || '');
if (!lido) { console.error('Codigo invalido: confira cada letra.'); process.exit(1); }
console.log(lido.naTv ? 'Origem: navegador de TV NetCast' : 'Origem: NAO e uma TV NetCast');
var g = ZD.agrupar(lido.resultados);
[['ok', 'COMPATIVEL'], ['falha', 'INCOMPATIVEL'], ['nt', 'NAO TESTADO']].forEach(function (a) {
  console.log('\n' + a[1] + ' (' + g[a[0]].length + ')');
  g[a[0]].forEach(function (id) { console.log('  - ' + ZD.nome(id) + (lido.resultados[id].s === 'int' ? ' [interrompido]' : '')); });
});
