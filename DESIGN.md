---
name: Goiaba
description: Diário do Método Creighton no celular, claro de dia e discreto de madrugada
colors:
  primary: "#c93169"
  primary-dark: "#f27da6"
  primary-foreground: "#ffffff"
  primary-foreground-dark: "#2a0c18"
  accent: "#fce1eb"
  accent-dark: "#4a2338"
  accent-foreground: "#8f1c47"
  accent-foreground-dark: "#ffc4d8"
  background: "#fbf7fa"
  background-dark: "#17111b"
  card: "#ffffff"
  card-dark: "#231a29"
  muted: "#f6e9f1"
  muted-dark: "#30243a"
  foreground: "#2b2330"
  foreground-dark: "#f6eef4"
  muted-foreground: "#6b5e72"
  muted-foreground-dark: "#bcabc2"
  border: "#eddfe8"
  border-dark: "#3a2d44"
  input: "#9a8aa0"
  input-dark: "#806f88"
  destructive: "#b3261e"
  destructive-dark: "#ff9a8f"
  sinal-seco: "#f0b9cd"
  sinal-seco-dark: "#74485c"
  sinal-nao-apice: "#e4799f"
  sinal-nao-apice-dark: "#b85a80"
  sinal-apice: "#c93169"
  sinal-apice-dark: "#f27da6"
  sinal-sangue: "#8c1515"
  sinal-sangue-dark: "#ea4335"
  adesivo-vermelho: "#c62b1f"
  adesivo-vermelho-dark: "#d9402f"
  adesivo-verde: "#2b7d4f"
  adesivo-verde-dark: "#33935d"
  adesivo-amarelo: "#f2c230"
  adesivo-branco: "#ffffff"
  aviso: "#2b2330"
  aviso-dark: "#3a2d44"
  aviso-foreground: "#f6eef4"
typography:
  display:
    fontFamily: "Nunito Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 800
    lineHeight: 1
  headline:
    fontFamily: "Nunito Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  code:
    fontFamily: "Nunito Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1.25
    fontFeature: "tnum"
  title:
    fontFamily: "Nunito Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.35
  body:
    fontFamily: "Nunito Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.5
  support:
    fontFamily: "Nunito Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Nunito Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    lineHeight: 1.35
rounded:
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1rem"
  xl: "1.25rem"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "20px"
  xl: "24px"
  xxl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.full}"
    height: "56px"
    padding: "0 24px"
  button-soft:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.full}"
    height: "48px"
    padding: "0 20px"
  button-text:
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    height: "48px"
    padding: "0 20px"
  choice:
    textColor: "{colors.foreground}"
    rounded: "{rounded.full}"
    height: "48px"
  choice-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-foreground}"
    rounded: "{rounded.full}"
    height: "48px"
  field:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    height: "48px"
    padding: "10px 16px"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.xl}"
    padding: "20px"
---

# Design System: Goiaba

Os valores vivem em [packages/ui/src/styles/globals.css](packages/ui/src/styles/globals.css). A página `/sistema` mostra tudo funcionando.

## Overview

**Creative North Star: "O anel que só lembra"**

O Goiaba usa a linguagem que ela já conhece de Apple Saúde, Flo e Clue: chão branco-rosado, cartões brancos, rosa para agir e um anel com o dia no meio. A diferença está no que o anel conta. Ele é uma linha da ficha de papel dobrada em círculo: mostra o que foi registrado e deixa em pontos o que ainda não aconteceu. Não prevê nada.

A tela é usada com uma mão, em segundos, muitas vezes no escuro. Por isso os alvos são grandes, a ação fica perto do polegar e o tema escuro é ameixa profundo, sem branco forte fora dos adesivos.

**Key Characteristics:**
- Rosa é ação. Vermelho, verde, branco e amarelo são adesivos.
- Contorno tracejado quer dizer "ainda não sei" ou "ainda não confirmado".
- Tudo que a cor diz, a forma ou a palavra repete.
- Uma letra só, Nunito Sans, com peso fazendo a hierarquia.

## Colors

Rosa de goiaba sobre um branco levemente rosado; no escuro, ameixa. Cada cor tem o par claro e escuro.

### Primary
- **Rosa Goiaba** (`primary`): botão principal, aba atual, links de ação, foco. No escuro clareia e o texto por cima fica escuro.
- **Polpa Clara** (`accent`): opção escolhida, balão dela na conversa, aviso de diferença.

### Neutral
- **Chão Rosado** (`background`) e **Papel** (`card`): página e cartões.
- **Véu** (`muted`): botões secundários e estado de toque.
- **Ameixa** (`foreground`) e **Ameixa Clara** (`muted-foreground`): texto e apoio.
- **Aviso** (`aviso`): o que aparece por cima da tela depois de uma ação. É escuro nos dois temas, para não clarear a tela de madrugada.
- **Linha** (`border`) separa itens. **Contorno** (`input`) delimita controles e é mais escuro de propósito.

### Sinal no anel
Do menos ao mais fértil: `sinal-seco`, `sinal-nao-apice`, `sinal-apice`. `sinal-sangue` fica fora dessa escala. A espessura do traço acompanha (9, 15 e 22). Sangramento é um traço duplo, para não se confundir com não-ápice quando a cor não ajuda.

### Adesivos
As quatro cores do método. São conteúdo, não decoração.

### Named Rules
**The Adesivo Rule.** Vermelho, verde e amarelo de adesivo nunca aparecem em botão, aviso ou fundo. Verde fora de um adesivo pareceria liberação.
**The Dois Sinais Rule.** Cor nunca informa sozinha: adesivo tem símbolo e nome, anel tem espessura, escolha tem marca de visto.

## Typography

**Display Font:** Nunito Sans
**Body Font:** Nunito Sans

**Character:** Redonda sem ser infantil, legível no escuro e com números alinhados. Os tamanhos são em rem e crescem com o ajuste de texto do iPhone.

### Hierarchy
- **Display** (800, 2.75rem): o número do dia no anel.
- **Headline** (800, 1.875rem): título da tela, um por tela.
- **Code** (800, 1.5rem, números tabulares): código do dia em destaque.
- **Title** (700, 1.25rem): partes da tela e título da folha.
- **Body** (400 a 600, 1.0625rem): observações e textos.
- **Support** (400, 0.9375rem): ajuda, motivos, horários.
- **Label** (700, 0.8125rem): abas, legenda, células da ficha.

### Named Rules
**The Dezesseis Rule.** Campo de texto nunca fica abaixo de 16 px, senão o iPhone dá zoom na página.

## Layout

Espaços em múltiplos de 4 px; 20 px na lateral do celular, 32 px a partir de 768 px.

- **Celular:** uma coluna, quatro abas embaixo. A ação da tela fica numa doca presa logo acima das abas, e o conteúdo some por baixo dela.
- **Tela baixa (até 688 px):** o anel encolhe, a legenda desce para depois da lista e a frase fica só na aba Conversa.
- **A partir de 768 px:** as abas viram coluna à esquerda e a doca deixa de ser presa.
- **A partir de 1024 px:** em Hoje o formulário fica sempre aberto ao lado; no PDF a prévia fica ao lado dos controles.
- **Papel:** só a folha é impressa, em tema claro, sem quebrar um dia ao meio.

## Elevation & Depth

Quase plano. No claro o cartão se separa por uma sombra macia; no escuro, pelo tom, sem sombra.

### Shadow Vocabulary
- **Cartão** (`0 1px 2px rgb(43 35 48 / .06), 0 6px 20px -6px rgb(43 35 48 / .1)`): cartões parados.
- **Folha** (`0 -2px 8px rgb(43 35 48 / .04), 0 -16px 48px -8px rgb(43 35 48 / .22)`): folha que sobe e aviso por cima da tela.

### Named Rules
**The Sombra ou Borda Rule.** Cartão tem sombra ou borda, nunca as duas.

## Shapes

Pílula para o que se toca, retângulo arredondado para o que se lê. Adesivo pequeno 8 px, campo 12 px, proposta da conversa 16 px, cartão e folha 20 px. O tracejado é reservado para sugestão, proposta e dia sem registro.

## Components

### Buttons
- **Primary:** rosa cheio, 56 px, um por tela. Quando a escolha é dela (papel ou sugestão), os dois botões têm o mesmo peso.
- **Soft, outline e text:** ações frequentes, alternativas e links, 48 px.
- **Press / Focus:** encolhe para 0,97 em 140 ms; contorno de foco de 2,5 px afastado 2 px.
- **Loading / Disabled:** giro com o rótulo mantido; desligado com 45% de opacidade.

### Chips
Resposta única em pílulas de 48 px, com marca de visto na escolhida. "Não sei" é uma opção igual às outras. Na Conversa, o que a frase não disse vira pergunta com "Não sei" já marcado: é o que será guardado se ela não mudar.

### Cards / Containers
Papel branco, 20 px de raio, 20 px por dentro. Listas usam linha fina entre itens.

### Inputs / Fields
Contorno visível, rótulo sempre em cima, ajuda embaixo. O erro diz o que houve e como resolver.

### Navigation
Quatro abas com ícone e palavra. A atual fica rosa com traço mais grosso. Trocar de aba não anima, e a lista de observações não se repete ao voltar: só entra animada a que ela anotar ou corrigir com a lista na tela.

### Passos
Em Fechar o dia e em Entrar, avançar traz o conteúdo da direita e voltar traz da esquerda: 24 px em 260 ms. O trecho do progresso enche ou esvazia junto. A primeira tela não desliza. Cada passo começa do topo, com o foco no título. As partes de "Nova observação" e as perguntas de Dúvidas abrem em 200 ms e fecham na hora.

### Sheet
Sobe em 380 ms e desce em 240 ms no celular; a partir de 768 px é uma janela no centro. Fecha com Esc e devolve o foco. Anular pede confirmação no rodapé da própria folha.

### Aviso
Confirma o que acabou de acontecer, some em 7 s ou com um toque. Sai em 180 ms pela borda de onde entrou. Traz a volta: "Corrigir" depois de guardar, "Desfazer" depois de anular. Na frase confirmada na Conversa ele não aparece: a linha "Guardada no diário" já diz. Fica em cima só em Hoje e Conversa; nas telas com botão de voltar fica embaixo, acima da doca. No computador, sempre embaixo.

### Conversa
Montada com os componentes de chat do shadcn (AI Elements), copiados em `apps/web/src/components/ui/`. A goiaba é o agente: fica no topo, no centro, com uma etiqueta que diz o nome e o que está acontecendo ("Lendo sua frase…", "Esperando você conferir", "Observação guardada"). Enquanto lê, as sementes acendem em volta; com movimento reduzido ficam paradas.

- **Falas:** o agente à esquerda em `secondary`, ela à direita em `accent`. A primeira fala sai dos registros do dia, não da IA, e nunca mostra código nem adesivo.
- **O que ele fez (Trace):** linha discreta, sem cartão, que abre para mostrar o que achou e o que faltou. Só entra o que aconteceu de verdade.
- **Pedido de confirmação:** cartão tracejado, porque ainda não vale. Traz o que foi entendido, as perguntas, "Ajustar", "Descartar" e "Está certo". Respondido, recolhe em 160 ms e vira uma linha do Trace, que entra em 220 ms, com o que está valendo no diário e "Corrigir".
- **Foto:** a câmera fica ao lado do "+", só na Conversa. A foto aparece no balão dela e vira "Foto apagada daqui" quando ela confirma ou descarta. No cartão, tudo é pergunta: o que foi visto vem marcado, o resto vem em "Não sei". "Está certo" só liga depois de uma resposta. Antes da primeira foto, uma folha diz o que fotografar e para onde a foto vai.
- **Resposta:** consulta e dúvida são fala, não cartão, porque não pedem nada. O título em negrito já responde; embaixo vem o que ficou fora da conta. Os dias citados são botões de contorno, no máximo 6. A fonte é uma linha do Trace que abre fora do app.
- **Volta à aba:** o que já estava na conversa aparece parado. Só o que é novo entra animado.
- **Rolagem:** a resposta começa na frase dela, no alto. Ela passa pelo que foi entendido antes de chegar em "Está certo".
- **Campo:** pílula que cresce com o texto. O "+" abre o registro pelos botões. Sem microfone enquanto não funcionar.

### Trazer do papel
Duas perguntas (data e se é o começo da menstruação) e só então a foto. A linha lida aparece como na ficha, com a foto em cima para comparar. Casinha que pede outra olhada ganha contorno tracejado rosa e a palavra "confira"; enquanto houver uma, o botão principal é "Conferir", e não "Guardar". A folha da casinha diz o motivo logo acima do botão e já passa para a próxima. Dia que é do app fica apagado, com "já no app". No fim, a tela diz quantos dias entraram, pergunta se o número do dia de hoje bate com o papel e oferece desfazer.

### Lembrete
Um cartão em Ajustes com "Desligado" e quatro horas. Mostra antes o texto exato que vai aparecer na tela bloqueada. Sem suporte ou bloqueado, o cartão diz o que fazer no iPhone, no lugar das opções.

### Ilustrações
Caderno, folha e pétalas em rosa e ameixa, fundo transparente, sempre com texto alternativo vazio, porque o título já diz tudo. São quatro, uma por momento: primeiro dia (só com o diário sem nenhum registro), dia fechado, ficha vazia e sem internet. Não entram em telas de uso repetido. No celular com até 592 px de altura, a do lugar vazio some para o texto caber. Arquivos em `apps/web/public/ilustracoes/`.

### Adesivo
Quadrado com cor, símbolo e marca (P, 1, 2, 3) no canto, em círculo ameixa com letra e aro brancos nos dois temas. Sem registro é tracejado com "?". Sugestão ganha contorno tracejado.

### Anel
35 posições, uma por quadrinho da ficha. Dia fechado é cheio, dia aberto é vazado em rosa, sem registro é vazado em cinza e o futuro é ponto. Ao fechar o dia, o quadrinho se preenche uma vez, em 600 ms, e o adesivo pousa junto, em 280 ms, igual para todas as cores. Em qualquer outra visita, tudo já está parado.

### Marca
Goiaba cortada, com folha e sete sementes em anel, que lembram o anel de Hoje. Corpo e folha em `primary`, sementes em `accent`. As sementes não contam nada. Só se mexem enquanto o agente lê. Sem verde na folha, pela Regra do Adesivo. O ícone do iPhone usa a goiaba em `accent` sobre fundo `primary`, sem cantos arredondados no arquivo. Mínimo de 24 px; abaixo disso, só no favicon. Arquivos em `marca/final/`.

## Do's and Don'ts

### Do:
- **Do** mostrar o que falta saber com tracejado, "?" ou "não sei" escrito.
- **Do** esconder código, adesivo e sinal enquanto o dia estiver aberto, em qualquer tela.
- **Do** manter alvos de pelo menos 44 px e 48 px entre os controles principais.
- **Do** dizer o motivo de cada sugestão, com a data ou a hora de onde veio.

### Don't:
- **Don't** usar verde, vermelho ou amarelo fora de adesivos e do sangramento no anel.
- **Don't** escrever "seguro", "infértil" ou "hoje pode", nem desenhar dias futuros com cor.
- **Don't** destacar a sugestão do app acima do papel dela.
- **Don't** animar troca de aba, nem manter movimento quando o iPhone pede "Reduzir movimento".
