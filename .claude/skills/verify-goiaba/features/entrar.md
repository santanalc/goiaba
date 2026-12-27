# Entrar

Só quem já tem conta entra, com um código enviado por e-mail ou com Face ID. A tela não revela se um e-mail tem acesso.

## Sub-features

- `entrar-codigo` aceita um código de 6 números que vale uma vez.
- `entrar-face` ativa o Face ID depois do código e entra por ele da próxima vez.
- `entrar-fechado` recusa cadastro e responde igual para e-mail desconhecido.
- `entrar-limite` trava depois de 3 códigos errados e barra tentativas em série.
- `entrar-guarda` manda qualquer tela sem sessão para o login.
- `entrar-sair` encerra a sessão.

## How to get to it (user POV)

- Abrir qualquer endereço do app sem sessão.
- Tocar em `Entrar com Face ID` ou em `Entrar com código do e-mail`.
- Tocar em `Sair`, na aba `Ajustes`.

## Driving it with goiaba.mjs

Preconditions:

- `K doutor` passa.

- **Rodar tudo.** `K provar entrar`. A saída termina com `Tudo ok`.
- **Entrar com código.** Pedir o código, errar uma vez e acertar. Parte `código e Face ID`. Aparece `Pronto, você entrou`.
- **Ativar Face ID.** Recusar o rosto e depois aceitar. O banco só ganha a chave na segunda vez.
- **Sair e voltar.** Tocar em `Sair`. `/ficha` volta para o login e o Face ID entra sem código.
- **Tentar sem acesso.** Pedir código para um e-mail desconhecido. A resposta é igual à de um conhecido e nenhuma conta é criada.
- **Forçar.** Errar 3 vezes. Nem o código certo entra mais, e tentativas em série recebem 429.
- **Proof.** `entrar/código-e-Face-ID-*-login.png`, `*-entrou.png`, `*-dentro.png` e `resultado.txt`.

## Gotchas

- O código fica em `~/.cache/goiaba-prova/emails/codigo.txt`. É um arquivo só, por isso os logins fazem fila.
- O Face ID aqui é um autenticador virtual do Chromium. Ele prova o fluxo, não o iPhone.
- O limite de tentativas é por endereço e vale para todas as contas. A jornada zera a tabela entre os passos.
