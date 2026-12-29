# ZENTV DIAGNOSTIC

Página que mede o que o navegador da LG 47LA6200 (NetCast) consegue executar. HTML, CSS e JavaScript ES5, sem bibliotecas. Depois de publicada, não precisa de computador nem de servidor local.

## O que ela não faz

Não altera firmware, EEPROM, bootloader nem configurações. Não instala nada. Não lê número de série nem endereço MAC. Não pede senha nem lista pessoal. Grava só os próprios resultados no navegador.

## Publicar em HTTPS (GitHub Pages)

1. Crie um repositório **público** no GitHub, por exemplo `zentv-diagnostic`.
2. Em **Add file > Upload files**, envie o conteúdo de `zentv-diagnostic-site.zip` já descompactado, com `index.html` na raiz.
3. Em **Settings > Pages**, escolha **Deploy from a branch**, `main`, `/ (root)` e salve.
4. O endereço será `https://SEU-USUARIO.github.io/zentv-diagnostic/`.

## Abrir na LG

1. Na TV, aperte **Home** (ou SMART) e abra **Internet**.
2. Digite o endereço completo, com `https://` e a barra final.
3. Espere o menu do ZENTV DIAGNOSTIC.

Se não abrir, **fotografe a mensagem**: isso é um resultado. A LG só documenta TLS 1.0 e 1.1 para NetCast 4.0, e hospedagens atuais costumam exigir TLS 1.2. Não tente contornar com protocolo inseguro.

## Ordem dos testes na TV

1. **Testes básicos:** OK em "Iniciar todos".
2. **Tela:** responda sobre os quatro cantos e o texto.
3. **Controle remoto:** aperte cada tecla. EXIT fecha a página, então não a use.
4. **Áudio e vídeo:** um por vez. No MP4 720p, use também Pausar e Avançar.
5. **Listas:** do menor para o maior. Se a página fechar, abra de novo; o resultado fica anotado.
6. **Memória e gravação:** por último, "Dados continuam após desligar a TV". Prepare, tire da tomada por 1 minuto e volte.
7. **Resultados:** fotografe os três grupos e o código `ZD1-...`.

`node tools/ler-codigo.js CODIGO` lista os resultados de um código. Ele leva só os estados, nenhum dado pessoal.

## Como ler os resultados

- **Compatível:** funcionou neste navegador da TV. Vídeo exige posição avançando **e** sua confirmação.
- **Incompatível:** foi testado e falhou, ou funcionou só em parte. O detalhe explica.
- **Não testado:** não rodou, foi cancelado ou a página fechou durante o teste.

O navegador da TV e um aplicativo empacotado podem se comportar de forma diferente, principalmente no objeto de vídeo da LG.

## Pastas

`js/nucleo.js` registro e código · `js/testes.js` testes, listas e memória · `js/midia.js` reprodução · `js/telas.js` telas e controle · `media/`, `dados/`, `imagens/` arquivos fictícios criados para o projeto · `tests/` testes de computador

## Testes no computador

```bash
cd tests && npm install && npm test
```

`node tests/fluxo.test.js` exige Playwright e usa um objeto de vídeo LG **simulado**. Nada disso comprova compatibilidade com a TV.
