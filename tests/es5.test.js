/* Recusa sintaxe acima de ES5 e APIs que a LG nao documenta para NetCast 4.0. */
var fs = require('fs'), path = require('path'), acorn = require('acorn'), dir = path.join(__dirname, '..', 'js'), ruim = 0;
var PROIBIDO = /\b(fetch|Promise|Symbol|Map|Set|WeakMap|Proxy|indexedDB|requestAnimationFrame|IntersectionObserver|crypto|padStart|includes|startsWith|endsWith|Object\.assign|Array\.from|classList|dataset|serialNumber|net_macAddress|eval)\b/;
fs.readdirSync(dir).forEach(function (f) {
  var t = fs.readFileSync(path.join(dir, f), 'utf8');
  try { acorn.parse(t, { ecmaVersion: 5 }); } catch (e) { ruim++; console.error(f + ': ' + e.message); }
  t.replace(/\/\*[\s\S]*?\*\//g, function (c) { return c.replace(/[^\n]/g, ''); }).split('\n').forEach(function (l, i) { if (PROIBIDO.test(l)) { ruim++; console.error(f + ':' + (i + 1) + ' ' + l.trim()); } });
  console.log('ok - ' + f);
});
process.exit(ruim ? 1 : 0);
