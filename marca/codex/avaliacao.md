# Goiaba · revisão visual

Comparei as três vistas gerais, o ícone instalado como arquivo e as capturas de finish em mosaico, incluindo os fluxos e os dois temas. Conferi no código os comportamentos citados. Os caminhos partem da raiz do projeto.

## Alta

1. **Entrar · apps/web/src/app/entrar/page.tsx:20 e 31.** O botão promete Face ID, mas o toque abre Hoje diretamente. A alternativa aceita seis algarismos quaisquer. Com dados fictícios isso pode passar por autenticação real. Identificar a demonstração no botão e na tela de código. Reservar os rótulos atuais para quando a autenticação for validada antes de abrir o diário.
2. **Hoje · packages/ui/src/components/anel.tsx:8–10,42,56.** Os primeiros arcos de sangramento são vermelhos. Eles e os de não-ápice têm largura 15 e a legenda repete o mesmo retângulo. Sem cor, os dois se confundem. Usar ameixa e dividir transversalmente cada arco de sangramento com um filete do fundo. Repetir a divisão na legenda e retirar a exceção de vermelho em DESIGN.md.
3. **PDF · apps/web/src/app/(app)/pdf/page.tsx:20,32,46.** “Incluir relações” expõe um assunto íntimo na tela e promete ocultação total. O filtro só remove o marcador I do código, enquanto notas livres podem conter qualquer texto. Retirar a opção da v1, manter a exclusão do marcador e avisar junto às notas “Confira o texto na prévia antes de compartilhar”.

## Média

4. **Conversa · apps/web/src/app/(app)/conversa/page.tsx:40–42.** Na proposta incompleta, “não sei” aparece em itálico ao lado de Sim e Não. Parece uma lacuna que precisa ser resolvida. Mostrar três escolhas equivalentes, com visto na resposta atual. Se a frase omitiu o dado, mostrar “Não informado” até a escolha e preservar a ausência ao guardar.
5. **Entrar e ícone · apps/web/src/components/marca.tsx:4 e apps/web/src/app/icon.svg:1.** A casca verde-limão fica especialmente evidente sobre ameixa. Sim, pode confundir com o verde do adesivo por associação, embora o tom e a forma sejam diferentes. Remover a casca, usar Polpa e atualizar também os PNGs de instalação.
6. **Erros de campo · packages/ui/src/styles/globals.css:25 e packages/ui/src/components/campo.tsx:14.** A amostra de erro no sistema usa vermelho próximo ao adesivo. Aplicado à borda e ao texto, ele dá ao erro a cor de um dado da ficha. Usar o par ameixa do guia e manter a borda dupla em espessura, o motivo e a ação corretiva.

## Baixa

7. **Ficha · apps/web/src/app/(app)/ficha/page.tsx:27–29.** Em tela pequena, número de posição e data ficam juntos em 12 px, acima de outro texto de 12 px. É fácil ler o primeiro número como data. Usar 13 px tabulares, prefixar a posição com D e testar a célula com “D35 31/12” em largura de 320 px. Se faltar espaço, empilhar os dois dados.

## Ganhos diários

- **Repetir sem adivinhar · pequeno.** Mostrar a hora de origem em “Igual à última · 11h38” para evitar copiar a observação errada.
- **Corrigir no contexto · médio.** Depois de uma correção, voltar à linha atualizada e oferecer “Ver anterior”. Evita procurar o item e preserva as duas versões.
- **Revisar sem perder o lugar · pequeno.** Ao voltar de Dia, restaurar foco e rolagem na célula da Ficha. Ajuda ao conferir várias datas antigas.
- **Conferir o fechamento · pequeno.** No primeiro passo, contar separadamente observações e vezes em que ela não olhou. Evita reler a lista inteira para conferir o dia.

## Manter

- O centro de Hoje mostra o dia e a quantidade enquanto está aberto.
- Na comparação, papel e sugestão têm botões de mesmo peso.
- A prévia do PDF deixa as notas pessoais desmarcadas de início.
