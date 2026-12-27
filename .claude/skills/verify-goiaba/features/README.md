# Mapa de verificação do Goiaba

Este diretório é a fonte mantida para provar o que ela vê e faz no app. Leia este índice antes de dirigir o app e depois use o arquivo da função como receita.

`K` é `node .claude/skills/verify-goiaba/scripts/goiaba.mjs`, a partir da raiz do repositório.

## Baseline preconditions

- `K subir` terminou com `Pronto: http://localhost:3002`.
- `K doutor` passa em todas as linhas.
- Hoje é 14/07/2026, às 21 h, dentro do app. O diário fictício vai de 28/05 a 14/07, com 3 observações em 14/07 e o dia aberto.
- O dia 06/07 não tem registro. O dia 08/07 tem uma diferença entre papel e app. O dia 09/07 tem uma correção.
- Cada parte de uma jornada usa uma conta nova, já com sessão, feita pelo caminho real do código de acesso.
- Nunca dirija o app da porta 3001. Ele pode ter o diário de verdade.

## Driving conventions

- Prefira papel e nome acessível a classe de CSS ou posição.
- Espere pelo estado que quer ver. Tempo fixo só para uma animação terminar antes da foto.
- Copie rótulos como estão na tela, com acento.
- Uma jornada que derruba a rede declara `quebra: true`, para o erro esperado no console não virar falha.
- O WebKit dirige tudo, porque é o motor do iPhone. O Chromium só entra no login, por causa do autenticador virtual, e no aviso de verdade, porque só ele entrega um push sem serviço de fora.

## Proof and skip reporting

- Guarde o antes, a ação e o depois.
- Prova de escrita inclui o arquivo `.banco.json` ou uma consulta ao banco na checagem.
- Cite a jornada, a parte e o ID do comportamento junto de cada prova.
- Se um caminho não pôde ser percorrido, diga qual comando tentou e o que faltou.
- Não conte um caminho pulado como provado por outro.

## Feature entry contract

Cada arquivo começa com um título H1 e um parágrafo com o comportamento visível. Depois vêm exatamente quatro seções H2, nesta ordem.

1. `Sub-features` lista IDs curtos com uma linha para cada comportamento.
2. `How to get to it (user POV)` lista todas as entradas.
3. `Driving it with goiaba.mjs` começa com `Preconditions:` e usa itens rotulados que juntam ação, comando e resultado visível.
4. `Gotchas` lista armadilhas que estragam uma rodada.

Deixe detalhe de implementação fora do mapa.

## Features

- [Registrar](./registrar.md) cobre anotar por botões, corrigir, anular, repetir, falha de rede e primeiro dia.
- [Conversa](./conversa.md) cobre escrever uma frase, conferir, completar, ajustar, descartar, perguntar ao diário, tirar dúvida, mandar foto e o apagamento da frase e da foto.
- [Fechar o dia](./fechar-o-dia.md) cobre copiar do papel, comparar, escolher e reabrir.
- [Ficha e PDF](./ficha-e-pdf.md) cobre ver os dias, começar linha nova e gerar o PDF sem o que é íntimo.
- [Trazer do papel](./importar.md) cobre digitar ou fotografar uma linha antiga, conferir casinhas, guardar, corrigir e desfazer.
- [Lembrete](./lembrete.md) cobre ligar, receber, desligar, sem permissão e o texto na tela bloqueada.
- [Entrar](./entrar.md) cobre código por e-mail, Face ID, sair e cadastro fechado.
