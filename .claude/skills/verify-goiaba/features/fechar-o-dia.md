# Fechar o dia

À noite ela confere as observações, copia o que pôs na ficha de papel e só então vê a sugestão do app. Papel e sugestão ficam guardados, iguais ou não.

## Sub-features

- `fechar-esconde` não mostra código, adesivo nem sugestão antes da resposta do papel.
- `fechar-exige` só libera a comparação com código, adesivo e marca respondidos.
- `fechar-escolhe` oferece papel e sugestão com o mesmo peso.
- `fechar-guarda` grava papel, sugestão, diferença e quem ficou.
- `fechar-reabre` volta a abrir o dia quando uma observação chega depois.
- `fechar-conflito` recusa fechar com uma sugestão que já mudou.

## How to get to it (user POV)

- Tocar em `Fechar o dia` na lista da aba `Hoje`.
- Tocar em `Fechar o dia` em um dia aberto da ficha.
- Tocar em `Fechar` na conversa, quando ontem ficou aberto.

## Driving it with goiaba.mjs

Preconditions:

- `K doutor` passa.
- O dia 14/07 está aberto na conta nova.

- **Rodar tudo.** `K provar fechar-o-dia`. A saída termina com `Tudo ok`.
- **Conferir.** Tocar em `Fechar o dia` e em `Não faltou nada`. Parte `fechar light`. Não existe o título `Sugestão do app`.
- **Copiar do papel.** Preencher `6C x1`, `verde` e `Nenhuma`. Parte `fechar light`. `Ver a sugestão` liga.
- **Comparar.** Parte `fechar light`. Aparece `Diferença em:` e os botões `Manter o papel` e `Usar a sugestão` têm o mesmo tamanho.
- **Fechar.** Tocar em `Usar a sugestão`. Parte `fechar light`. A aba `Hoje` mostra o adesivo e `Ver o motivo`, e o banco guarda `6C x1` como papel.
- **Reabrir.** Tocar em `Não olhei`. Parte `fechar light`. Volta o link `Fechar o dia`.
- **Dia antigo.** Corrigir uma observação de 08/07. Parte `reabrir dia antigo`. Aparece `Antes de reabrir` com o fechamento antigo.
- **Conflito.** Outra aba anota no meio do fechamento. Parte `mudou em outro lugar`. O dia não fecha e a sugestão nova aparece.
- **Proof.** `fechar-o-dia/fechar-light-*-papel-light.png`, `*-comparar-light.png`, `*-fechado-light.png`, `*-fechado-light.banco.json` e `resultado.txt`.

## Gotchas

- `verde` e `verde com bebê` começam igual. Use `exact: true`.
- O adesivo amarelo pode ser marcado à mão e nunca deve ser sugerido.
- Quando papel e app são iguais, há um botão só: `Confirmar e fechar o dia`.
- O anel leva perto de 1 segundo para se preencher. Espere antes da foto.
