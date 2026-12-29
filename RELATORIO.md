# Relatório do ZENTV DIAGNOSTIC

## 1. LG 47LA6200: situação real

| Grupo | Itens |
|---|---|
| Compatível | 0 |
| Incompatível | 0 |
| **Não testado** | **56 (todos)** |

A página ainda não foi aberta na TV. Só o resultado dela preenche esta tabela.

## 2. Verificações no computador (não valem para a TV)

| Verificação | Resultado |
|---|---|
| Sintaxe: 5 arquivos analisados como ES5 | Passou |
| Busca por APIs modernas numa lista de nomes proibidos | Nenhuma encontrada |
| Regras: código de resultado, contagem de listas, classificação | 8 de 8 |
| Percursos completos no Chromium com objeto LG simulado | 7 de 7 |
| PhantomJS 2.1.1 (WebKit 538.1, antigo) | Testes básicos sem erro de página |

No PhantomJS, os dois itens do objeto LG deram incompatível, como esperado, porque ele não é uma TV. HTTPS e CORS ficaram como não testados, porque a página ainda não está publicada.

O PhantomJS foi usado porque seu motor (538.1) é próximo do informado pela LG para 2013 (537.1+). Ajuda a achar erros, mas **também não é prova**: não tem o hardware, os codecs nem a memória da TV.

## 3. Limitações conhecidas

- **Memória livre:** não há API documentada para consultá-la. A página usa a memória *usada* (`NetCastGetUsedMemorySize`), cuja unidade a LG não informa, e o aviso `outofmemory`.
- **Fechamento da página:** ela não distingue travamento de alguém apertar EXIT. Os dois aparecem como interrompido, em não testado.
- **Versão do TLS:** o JavaScript não consegue vê-la. O teste é a página abrir ou não.
- **WMV VC-1:** documentado pela LG, mas não tenho uma ferramenta que gere um arquivo válido. Permanece não testado.
- **MKV, AC-3, H.265:** fora do teste, por não serem documentados para NetCast.
- **Limites do teste:** listas até 10 MB, catálogo até 100 mil itens, `localStorage` até cerca de 5 milhões de caracteres. São tetos de segurança, não limites da TV.
- **CORS:** publicado no GitHub Pages, este teste lê um arquivo do próprio projeto em `raw.githubusercontent.com`.

## 4. Proteções contra travamento

- Nada pesado começa sozinho. Cada lista só é liberada depois que a anterior passa.
- O catálogo cresce 5 mil itens por vez, com pausa, e para em aviso de memória ou lentidão.
- As listas de 5 e 10 MB pedem confirmação.
- BACK cancela listas e testes longos.
