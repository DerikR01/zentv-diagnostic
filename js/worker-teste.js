/* Recebe um texto M3U e devolve a contagem de itens. */
onmessage = function (e) {
  var n = 0, de = 0;
  while ((de = e.data.indexOf('#EXTINF:', de)) >= 0) { n++; de += 8; }
  postMessage(n);
};
