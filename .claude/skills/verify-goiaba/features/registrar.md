# Registrar

Ela anota uma ida ao banheiro em segundos, pelos botões, e pode corrigir ou anular depois. O que ela não respondeu fica como "não sei", nunca como "seca".

## Sub-features

- `registrar-folha` guarda uma observação e fecha a folha só quando o banco confirma.
- `registrar-corrigir` cria um registro novo e mantém o antigo no histórico.
- `registrar-anular` pede confirmação, risca a observação e permite desfazer.
- `registrar-nao-olhei` guarda "não sei" em tudo com um toque.
- `registrar-igual` repete a última observação de verdade e pula os "não olhei".
- `registrar-falha` mantém as respostas na tela e não duplica ao tentar de novo.
- `registrar-primeiro-dia` pergunta em que dia da linha do papel ela está.

## How to get to it (user POV)

- Tocar em `Registrar` na aba `Hoje`.
- Tocar em `Não olhei` ou `Igual à última` na aba `Hoje`.
- Usar a coluna `Nova observação`, que fica sempre aberta em telas a partir de 1024px.
- Tocar no `+` da conversa.
- Tocar em `Anotar neste dia`, em um dia da ficha, ou em `Anotar mais uma`, ao fechar o dia.
- Tocar em uma observação da lista, ou em `Corrigir` no aviso, para corrigir.

## Driving it with goiaba.mjs

Preconditions:

- `K doutor` passa.

- **Rodar tudo.** `K provar registrar`. A saída termina com `Tudo ok`.
- **Anotar.** Na aba `Hoje`, abrir `Registrar`, responder e tocar em `Guardar observação`. Parte `botões`. A folha fecha e a tela mostra `4 observações`.
- **Corrigir.** Tocar em `Corrigir` no aviso e trocar a sensação. Parte `botões`. A lista mostra a nova, com `Antes:` embaixo. O total não muda.
- **Não olhei.** Um toque. Parte `botões`. O total sobe e o banco tem `sensacao` e `muco` iguais a `não sei`.
- **Anular e desfazer.** Em `/dia/2026-07-08`, tocar na observação das 07:20. Parte `anular`. Ela aparece riscada e `Desfazer` a traz de volta.
- **Falhar.** A rota é derrubada, depois a resposta se perde, depois volta. Parte `falha ao guardar`. O banco termina com uma linha a mais, não duas.
- **Primeiro dia.** Conta sem diário. Parte `primeiro dia`. O número 40 é recusado e o 12 aparece no anel.
- **Proof.** `registrar/botões-*-antes.png`, `botões-*-depois.png`, `botões-*-depois.banco.json` e `resultado.txt`.

## Gotchas

- `Registrar` some a partir de 1024px. Ali a entrada é a coluna.
- O botão `Corrigir` do aviso e o texto `Corrigir` escondido em cada linha da lista são coisas diferentes. Use `exact: true`.
- `Seca` aparece no botão e na lista. Procure dentro do `dialog`.
- Anotar em um dia fechado reabre esse dia. O aviso muda para `voltou a ficar aberto`.
