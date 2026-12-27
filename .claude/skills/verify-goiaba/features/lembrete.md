# Lembrete à noite

Ela escolhe uma hora em Ajustes. Naquela noite, se o dia ainda não foi fechado, o aparelho mostra "Goiaba: Como ficou o dia?".

## Sub-features

- `lembrete-liga` grava a hora para este aparelho e mostra a mesma hora na volta.
- `lembrete-toca` avisa uma vez por noite, só quem pediu até aquela hora e tem o dia aberto.
- `lembrete-repete` tenta de novo na hora seguinte quando a entrega falha.
- `lembrete-vazio` não manda nada do diário para a Apple.
- `lembrete-segredo` recusa quem chama a rota sem o segredo.
- `lembrete-desliga` apaga o endereço do aparelho ao desligar e ao sair da conta.
- `lembrete-explica` diz o que fazer quando está bloqueado ou sem suporte.

## How to get to it (user POV)

- Abrir `Ajustes` e escolher a hora em `Lembrete à noite`.
- Receber o aviso e tocar nele, que abre o app.

## Driving it with goiaba.mjs

Preconditions:

- `K doutor` passa.
- Dentro do app são 21 h de 14/07. A rota `/api/lembrete` faz o papel do cron.

- **Rodar tudo.** `K provar lembrete`. A saída termina com `Tudo ok`.
- **Ligar.** Tocar em `21h`. Parte `ligar e receber`. A hora fica escolhida depois de recarregar.
- **Tocar.** Chamar a rota com o segredo. Parte `ligar e receber`. Só a conta das 21 h com o dia aberto recebe, e a segunda chamada não repete.
- **Desligar.** Tocar em `Desligado` ou em `Sair`. Parte `ligar e receber`. A linha some da tabela `lembrete`.
- **Sem permissão.** Parte `sem permissão`. O cartão troca as opções pelo caminho nos Ajustes do iPhone ou pela tela de início.
- **Na tela bloqueada.** Entregar um push ao service worker de verdade. Parte `na tela bloqueada`. O texto é só `Goiaba: Como ficou o dia?`.
- **Proof.** `lembrete/ligar-e-receber-*-ligado.png`, `sem-permissão-*.png` e `resultado.txt`.

## Gotchas

- A rota avisa todas as contas do banco. Só a parte `ligar e receber` pode ligar lembretes.
- O WebKit do Playwright não tem serviço de avisos: a inscrição e a pergunta do sistema são de mentira na parte `ligar e receber`.
- O Chromium reduzido do Playwright nega notificações. A prova usa `channel: 'chromium'`.
- Nada aqui prova a entrega pela Apple. Isso precisa de um iPhone com o app na tela de início.
