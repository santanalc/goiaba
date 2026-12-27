# Goiaba · guia de bolso

**Uma fruta na tela do celular guarda, por dentro, a memória de cada dia.**

A marca é reservada, próxima e precisa. Fala baixo, usa palavras da pessoa e dá espaço para dúvidas. Uma pergunta por vez. Sem elogiar a frequência dos registros nem tirar conclusões sobre o corpo.

| Momento | Faça | Evite |
|---|---|---|
| Conversa | “Foi isso que você observou?” | “Já registrei por você.” |
| Dúvida | “Você pode marcar ‘Não sei’.” | “Vamos assumir que estava seca.” |
| Dia vazio | “Ainda não há registros neste dia.” | “Você esqueceu de anotar.” |
| Correção | “Correção guardada. Ver anterior” | “Apaguei a versão anterior.” |

“Não olhei”, “Não sei” e ausência de registro são situações distintas. Nenhuma equivale a seca. Só as regras em código produzem código, adesivo e contagem. A conversa pede confirmação. O texto nunca autoriza condutas.

## Escolha do símbolo

**01 Polpa é a recomendação.** O corte irregular e sete sementes grandes lembram a fruta. O espaço no meio ecoa Hoje. As sementes são fixas, sem valor de calendário. A casca verde anterior competia com o verde da ficha.

**02 Gesto** usa a inicial e um ponto de tinta no fim do traço. É a opção mais discreta, mas pode parecer um serviço genérico. **03 Caderno** mostra uma página virando. Explica o diário com facilidade, embora se aproxime de um leitor de livros. Em uma cor, a dobra desaparece e fica o livro aberto.

Na prancha, cada coluna mostra o símbolo a 1024 px e os ícones a 180, 60 e 16 px. A última faixa testa a silhueta em uma tinta. Os arquivos de ícone têm fundo opaco até as bordas. O sistema faz o recorte.

## Aplicação

- Deixar livre um quarto da largura do símbolo em cada lado da composição. Manter o intervalo interno da assinatura. Mínimos de 24 px para símbolo e 144 px de largura para assinatura. Reservar 16 px ao favicon, onde importa o contorno.
- **Entrar** usa a assinatura uma vez, alinhada à esquerda, com 180 px de largura. No escuro, trocar o nome por #f6eef4 e usar polpa #f27da6 com sementes #4a2338. Os SVGs de assinatura usam texto vivo em Nunito Sans 800. Carregar a fonte ao incorporar em linha ou converter em curvas antes de enviar à gráfica.
- **Tela inicial** usa apenas o ícone Polpa e o nome Goiaba. Sem subtítulo, datas, códigos ou contadores. **PDF** usa a versão de uma cor a 8 mm ao lado do título, sem marca d’água. **Vazio** usa uma frase e “Registrar”, sem repetir o logo.
- Desenhar ícones de linha com pontas redondas, traço de 2 em grade de 24 e rótulo visível. Em ilustrações, limitar-se a papel, tinta e fruta em formas planas. Evitar anatomia, mascotes, sombras no símbolo, rotações, sementes animadas e contornos tracejados de marca. O tracejado comunica pendência.

## Paleta e tipos

Contrastes aproximados de luminância relativa, na ordem frente sobre fundo.

| Uso | Claro | Escuro |
|---|---|---|
| Texto | #2b2330 sobre #fbf7fa · 14,28∶1 | #f6eef4 sobre #17111b · 16,30∶1 |
| Ação | #c93169 sobre #fbf7fa · 4,79∶1 | #f27da6 sobre #17111b · 7,29∶1 |
| Botão | #ffffff sobre #c93169 · 5,09∶1 | #2a0c18 sobre #f27da6 · 7,09∶1 |

No ícone, #fce1eb sobre #c93169 dá 4,15∶1. Reservar esse par ao desenho. Manter Nunito Sans, dia 44/800, títulos 30/800, corpo 17/400, apoio 15/400 e rótulos 13/700, em rem equivalentes. Usar números tabulares nos horários e códigos.

**Mudanças propostas em DESIGN.md e globals.css.** Trocar sinal-sangue por #4a2338 no claro e #ffc4d8 no escuro, com arco dividido para separar os sinais pela forma. Fazer destructive usar foreground nos dois temas, com ícone de alerta e mensagem explícita. Assim vermelho, verde e amarelo ficam exclusivamente nos adesivos. Manter os demais tokens, inclusive os quatro adesivos. O símbolo reaproveita primary e accent.
