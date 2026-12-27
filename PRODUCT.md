# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Confirmado: PWA em Next.js + React + Tailwind (base Better-T-Stack), Postgres (Neon) e agente Eve dentro do app, publicado na Vercel. Banco com Drizzle, rotas com oRPC, entrada com Better Auth. Até aqui tudo roda só na máquina do desenvolvedor, com Postgres local. Nada é publicado nem criado na Vercel ou no Neon sem conversar antes.

## Users

Uma conta só, de quem anota o Método Creighton em casa. O app também precisa servir no pós-parto e na amamentação. Ela anota várias vezes por dia, em segundos, com uma mão, no iPhone; à noite fecha o dia, muitas vezes no escuro. Só ela tem conta. Quem recebe algo dela recebe um PDF.

## Product Purpose

Substituir a ficha de papel. Ela toca em botões ou escreve uma frase, confere o que o app entendeu e confirma; no fim do dia vê código, adesivo, contagem e o motivo. Dá certo quando, em 30 dias, nenhum dia do app mostra sinal menos fértil que o papel sem explicação.

## Positioning

A IA só transforma a frase em campos, ou escolhe qual pergunta ela fez. Código, adesivo e contagem saem sempre de regras fixas (`regras.ts`), e o que ela não sabe continua "não sei".

## Operating Context

- Rotina do método: observar a cada ida ao banheiro; no fim do dia vale o sinal mais fértil.
- Nos primeiros 30 dias ela preenche o papel antes de ver a sugestão, e o app registra cada diferença.
- Vocabulário: ápice, não-ápice, adesivo, contagem, "conte mais 3", "Hoje é essencialmente igual a ontem?".
- Precisa de internet. Voz é o ditado do teclado do iPhone.

## Capabilities and Constraints

- Entrega 1: registrar por botões, registrar por frase com cartão de confirmação, fechar o dia, ficha, corrigir e PDF de um período. Campos: sensação, muco, sangramento, dor e relação.
- Entrega 2: consultas ao diário, dúvidas com fonte e foto da observação. A leitura da foto ainda não foi testada com o modelo de verdade.
- Entrega 3: linhas antigas da ficha de papel, por foto ou digitando, e lembrete discreto à noite. A leitura da ficha ainda não foi testada com o modelo de verdade, nem o lembrete em um iPhone.
- Fora da v1: previsão de fertilidade, vídeo, Apple Watch, uso sem internet.
- "Não sei", "não olhei" e dia sem registro nunca viram "seco".
- O app nunca diz "seguro", "infértil" ou "hoje pode".
- Corrigir cria um registro novo e guarda o antigo. O próprio banco recusa alterar ou apagar um registro.
- Cada registro e fechamento guarda a versão das regras que valia (`TABELA.versao`).
- Consulta ao diário: o agente só escolhe a pergunta, dentro de uma lista, e nunca recebe o diário. A resposta sai dos registros, no aparelho dela, e diz quantos dias ficaram fora da conta. Dia aberto conta o que ela disse, mas não mostra código nem adesivo.
- Dúvida sobre o método: texto fixo com fonte (`duvidas.ts`). O agente só escolhe qual. Sem fonte, o app diz que não sabe responder. "Hoje pode?" tem uma resposta fixa: o app não serve para isso.
- Consulta ainda não entende dia da semana ("na terça"): ela diz a data.
- A frase não fica guardada: o agente lê, devolve os campos e a conversa é apagada.
- Foto da observação: o modelo diz só o que se vê (muco, cor e algo que parece sangue). Sensação, escorregar e elástico continuam perguntas. Não ver muco vira "não sei", nunca "não". Nada entra sem ela confirmar.
- A foto não passa pelo agente e nunca é gravada pelo app. Ela some da tela quando a observação é confirmada ou descartada. Na Anthropic, a regra geral é apagar em até 30 dias, com exceção para lei e filtro de segurança. O app diz isso antes da primeira foto.
- Ficha de papel: uma linha por vez. O modelo só copia o que está escrito; quem confere cada casinha é ela. Data que não bate, dúvida na leitura, código fora da legenda e código que não combina com o adesivo travam o "Guardar" até ela olhar.
- Dia importado guarda o código, o adesivo e a marca do papel, sem inventar observações, e aparece como estava lá. O código e a marca (P, 1, 2, 3) entram nas contas dos dias seguintes: o papel pode esticar a contagem, nunca encurtar. O que não dá para entender, ou em que o adesivo diz mais que o código, vale como dúvida, nunca como seco. Casinha em branco é dia sem registro.
- Dia que já é do app não é trocado por uma importação. Se ela anotar por cima de um dia importado, ele fica aberto e contam os dois; anulada a observação, volta a valer o papel. Corrigir ou desfazer guarda o que estava antes.
- Lembrete: um aviso por noite, entre 20h e 23h, só se o dia não foi fechado. O texto é sempre "Goiaba: Como ficou o dia?", está no aparelho, e o aviso viaja vazio. Na Vercel gratuita ele pode chegar até uma hora depois.
- Entrada por Face ID ou código de e-mail; cadastro fechado.
- Adesivo amarelo nunca é sugerido; ela pode marcar à mão.
- No PDF, relações e notas pessoais só entram se ela marcar.
- Em aberto: o que o papel dela diz para `AD`. Até conferir, vale "o dia todo", usado a partir de 4 vezes.

## Brand Commitments

Nome no iPhone: "Goiaba". Idioma: português do Brasil. Os adesivos seguem a convenção do método: vermelho, bebê branco, verde com bebê e verde.

## Evidence on Hand

Regras e testes em `regras.ts` e `regras.test.ts`. As dúvidas foram conferidas com as fontes que citam, em dezembro de 2026, e nenhuma instrutora revisou. Legenda oficial: https://saintpaulvi.com/PDF/CrMS_App_Copyright.pdf (reprodução proibida: só resumo próprio com link). Testes usam apenas dados fictícios.

## Product Principles

1. O que não se sabe aparece como não sabido.
2. O app sugere, explica e espera; quem confirma é ela.
3. Registrar custa segundos e uma mão.
4. Nada some: corrigir guarda o registro antigo.
5. Intimidade primeiro: discreto na tela, no nome e no que é compartilhado.

## Accessibility & Inclusion

Uso com uma mão, à noite e com sono: alvos grandes, contraste WCAG AA nos dois temas, texto que cresce com o ajuste do iPhone, movimento reduzido respeitado. O adesivo nunca depende só da cor: sempre leva símbolo e nome.
