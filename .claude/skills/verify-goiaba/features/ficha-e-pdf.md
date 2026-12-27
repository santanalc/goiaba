# Ficha e PDF

A ficha mostra um quadrinho por dia, como no papel, e o PDF leva um período para outra pessoa. Notas e relações só entram no PDF se ela marcar.

## Sub-features

- `ficha-dias` mostra código e adesivo dos dias fechados, `aberto` nos abertos e `?` nos dias sem registro.
- `ficha-linha` começa uma linha nova no dia que ela disser e permite desfazer.
- `ficha-vazia` ensina o próximo passo em um diário novo.
- `ficha-inexistente` diz que o dia não existe quando a data não serve.
- `pdf-intimo` deixa notas e relações fora por padrão.
- `pdf-imprime` abre a impressão do aparelho.

## How to get to it (user POV)

- Abrir a aba `Ficha` e tocar em um dia.
- Tocar em `PDF` no topo da ficha.

## Driving it with goiaba.mjs

Preconditions:

- `K doutor` passa.

- **Rodar tudo.** `K provar ficha-e-pdf`. A saída termina com `Tudo ok`.
- **Ver a ficha.** Abrir `/ficha`. Parte `ficha`. O dia 14/07 diz `aberto` e o dia 06/07 mostra `?`.
- **Começar linha.** Em `/dia/2026-07-10`, tocar em `Começar linha nova aqui`. Parte `ficha`. O dia passa de `Dia 10 da linha` para `Dia 1 da linha`.
- **Desfazer.** Tocar em `Desfazer começo da linha`. Parte `ficha`. Volta a `Dia 10 da linha` e as duas marcas ficam no banco.
- **Gerar o PDF.** Em `/pdf`, marcar `Incluir notas pessoais` e `Incluir relações`. Parte `pdf`. Cada um só aparece depois de marcado.
- **Diário vazio.** Parte `vazia`. A ficha mostra `Sua ficha começa hoje`.
- **Proof.** `ficha-e-pdf/ficha-*-ficha.png`, `pdf-*-pdf.png`, `ficha-*-linhas.banco.json` e `resultado.txt`.

## Gotchas

- O PDF é a própria página impressa. A prova troca `window.print` por um sinal, porque a janela do sistema travaria o navegador.
- A foto do PDF usa o modo de impressão na largura do celular. Para ver o A4 de verdade é preciso `page.pdf()`, que só existe no Chromium.
- Sangramento no meio da linha não começa linha nova sozinho. É ela quem diz.
