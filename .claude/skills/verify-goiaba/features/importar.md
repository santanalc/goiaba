# Trazer do papel

Ela traz uma linha antiga da ficha de papel, por foto ou digitando. O app copia, ela confere cada casinha, e só então os dias entram na ficha como estavam no papel.

## Sub-features

- `importar-pergunta` exige a data da primeira casinha e se ela é o começo da menstruação.
- `importar-digita` abre a linha em branco para preencher.
- `importar-foto` lê a linha e não grava nada antes de ela conferir.
- `importar-confere` trava o guardar enquanto houver casinha com data que não bate, dúvida na leitura, código fora da legenda ou código que não combina com o adesivo.
- `importar-protege` não troca um dia que já é do app.
- `importar-branco` mantém casinha em branco como dia sem registro, nunca seco.
- `importar-corrige` troca o que vale e guarda o que estava antes.
- `importar-desfaz` devolve a ficha ao que era, sem apagar do banco.
- `importar-soma` deixa o dia aberto quando ela anota por cima, e devolve o papel quando ela anula.
- `importar-relacao` tira do PDF a relação escrita no papel, a não ser que ela marque.
- `importar-some` não deixa a foto na tela, no banco nem no registro do servidor.

## How to get to it (user POV)

- Tocar em `Trazer linhas antigas do papel` no fim da ficha.
- Tocar em `Trazer do papel` na ficha vazia.
- Tocar em `Trazer linhas do papel` em Ajustes.
- Tocar em `Corrigir o que veio do papel` em um dia importado.

## Driving it with goiaba.mjs

Preconditions:

- `K doutor` passa.
- O diário fictício começa em 28/05, então as linhas da prova ficam antes disso.

- **Rodar tudo.** `K provar importar`. A saída termina com `Tudo ok`.
- **Começar.** Preencher a data e responder a pergunta. Parte `digitar`. `Fotografar a linha` e `Digitar sem foto` ligam.
- **Digitar.** Preencher uma casinha e tocar em `Pronto, próxima`. Parte `digitar`. A folha passa para o dia seguinte.
- **Conferir.** Digitar `0 rabisco`. Parte `digitar`. Aparece `Este código não está na legenda` e o botão da tela vira `Conferir`.
- **Fotografar.** Parte `foto da linha`. A linha lida aparece embaixo da foto, com `confira` nas casinhas duvidosas.
- **Acertar as datas.** Tocar em `Falta um dia antes deste`. Parte `foto da linha`. As casinhas seguintes andam um dia e pedem conferência de novo.
- **Guardar.** Parte `digitar`. Aparece `5 dias entraram na ficha.` e o banco guarda os códigos sem criar observação.
- **Corrigir.** Parte `digitar`. O dia mostra o código novo e `Antes de corrigir`.
- **Desfazer.** Tocar em `Desfazer esta`. Parte `desfazer`. A ficha volta a ficar vazia e o banco guarda as duas versões.
- **Resposta perdida.** Parte `desfazer`. O servidor grava, a resposta some, ela guarda de novo, e `Desfazer esta` ainda devolve a ficha.
- **Proof.** `importar/digitar-*-grade.png`, `*-guardada.png`, `*-guardada.banco.json`, `foto-da-linha-*-lida.png`, `*-data-errada.png` e `resultado.txt`.

## Gotchas

- A folha passa sozinha para a próxima casinha. Espere o título novo antes de preencher.
- O texto de erro da foto anterior fica na tela até a leitura nova começar. Espere a resposta de `ficha/ler`, não o texto.
- O servidor de mentira reconhece a ficha pelas palavras `ficha de papel` no pedido. Se elas saírem do texto em `servidor/foto.ts`, ele responde como se fosse a foto da observação.
- As datas do teste ficam em maio, por causa do nome acessível `, 20 de maio`.
