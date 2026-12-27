# Revisão de Design — Goiaba

Revisão baseada na inspeção direta das capturas em `.impeccable/review/` (`celular-claro.png`, `celular-escuro.png`, `desktop.png`, `finish/cel-*`, `finish/peq-*`, `finish/tab-*`, `finish/web-*`, `finish/f-*`, `finish/ficha.pdf`), nos tokens de `DESIGN.md` e no código de `apps/web/src` e `packages/ui/src`.

**Resumo geral:** o acabamento visual do Goiaba já é muito alto — tipografia limpa, linguagem calma, ótimo cuidado clínico e paridade real entre claro e escuro. Dos 5 itens corrigidos em uma revisão anterior, **4 estão de fato resolvidos**: o botão `"Fechar o dia"` aparece inteiro em `Hoje`, o `ficha.pdf` sai bem proporcionado em 3 páginas sem quebrar dias, a animação do anel está configurada com `@starting-style` e respeita `prefers-reduced-motion`, e dias com resposta incompleta não viram adesivo verde. **Apenas 1 item da revisão anterior ainda persiste:** o aviso flutuante (`toast`) continua cobrindo o link de voltar e cabeçalhos (Achado 1).

---

## Achados (ordenados por gravidade)

### 1. [Crítico] Aviso flutuante (toast) cobre o link `< Ficha` e cabeçalhos, não tem botão de fechar acessível e ofusca no tema escuro
- **Dimensões:** uso com uma mão, tema escuro, acessibilidade, hierarquia.
- **Tela e capturas:** `Dia` após reabrir (`f-reaberto.png`), `Hoje` após guardar/fechar (`f-guardada.png`, `f-light-fechado.png`, `f-dark-fechado.png`), `Conversa` após guardar (`f-conversa2.png`).
- **Arquivo:linha:** [diario.tsx:81-88](../../apps/web/src/components/diario.tsx#L81-L88)
- **O que se vê:** o toast fica preso no topo (`top-[calc(env(safe-area-inset-top)+.75rem)]`) e, em `f-reaberto.png`, tampa completamente o link `< Ficha` e a metade esquerda de `"Quarta-feira, 8 de julho"`. Em `f-dark-fechado.png` e `cel-dark` (`celular-escuro.png`), o fundo `bg-foreground` vira uma faixa branca `#f6eef4` sobre o fundo ameixa `#17111b`, contrastando com a promessa de ser discreto de madrugada. Além disso, o descarte depende de um `onClick` num `<div>` sem papel semântico nem botão de fechar.
- **Por que atrapalha:** bloqueia a navegação de retorno logo após uma correção, impede leitura por teclado/leitor de tela para dispensar e cria um clarão desconfortável ao fechar o dia no escuro. Em `f-reaberto.png`, a própria ação `"Corrigir"` dentro do toast duplica a ação de quem acabou de corrigir.
- **Correção concreta:** posicionar o aviso acima da barra inferior/doca (`bottom-[calc(4.75rem+env(safe-area-inset-bottom))]` ou acima da doca via variável CSS) em vez do topo, ou deslocar o `top` com margem segura quando houver cabeçalho; trocar `onClick` no `<div>` por um `<Botao variante="texto" tamanho="icone" aria-label="Fechar aviso">` real; no tema escuro, usar `bg-popover text-popover-foreground border border-border` em vez de `bg-foreground text-background` para eliminar o bloco branco ofuscante.

### 2. [Crítico] Marca atual e `icon.svg` usam verde na casca e amarelo-creme nas sementes, violando a Regra do Adesivo
- **Dimensões:** consistência, regra de produto (Regra do Adesivo).
- **Tela e capturas:** `Entrar` (`cel-light-entrar.png`, `cel-dark-entrar.png`, `peq-light-entrar.png`, `web-light-entrar.png`), barra lateral tablet/desktop (`desktop.png`, `tab-light-hoje.png`), `/sistema` (`cel-light-sistema.png`).
- **Arquivo:linha:** [marca.tsx:4-9](../../apps/web/src/components/marca.tsx#L4-L9) e [icon.svg:1](../../apps/web/src/app/icon.svg#L1)
- **O que se vê:** a casca da goiaba usa verde `#8fb35a` e as 11 sementes usam amarelo-creme `#fff3d6`.
- **Por que atrapalha:** a Regra do Adesivo (`DESIGN.md`) define que verde e amarelo pertencem exclusivamente aos adesivos do método para evitar associação cromática com "verde = liberado". Além disso, no tema escuro (`cel-dark-entrar.png`), a casca verde acende isolada sobre o fundo ameixa sem dialogar com os tokens do app.
- **Correção concreta:** substituir a paleta de `Marca`, `icon.svg` e `apple-icon.png` por uma das opções geradas em `marca/gemini/icone/` — casca em ameixa/vinho (`#5e2745` ou `#7a4f74`), polpa em rosa goiaba (`#c93169` / `#f27da6`) e sementes em branco-rosado pérola (`#fff4f8`), mantendo zero verde e zero amarelo fora dos adesivos.

### 3. [Alto] Botão `"Anular"` na folha de correção anula em um único toque, com aparência neutra e sem desfazer
- **Dimensões:** uso com uma mão, segurança de registro, hierarquia.
- **Tela e capturas:** folha `Corrigir` (`f-corrigir.png`).
- **Arquivo:linha:** [registro.tsx:86](../../apps/web/src/components/registro.tsx#L86) e [diario.tsx:61](../../apps/web/src/components/diario.tsx#L61)
- **O que se vê:** `"Anular"` fica imediatamente ao lado esquerdo do botão principal `"Guardar correção"`, usando `variante="contorno"` — idêntica ao botão `"Voltar"` em outros fluxos. Ao tocar, ele grava a anulação imediatamente sem confirmação, e o toast resultante passa `anulado ? undefined : r`, removendo o link `"Corrigir"` que permitiria reverter.
- **Por que atrapalha:** usando o celular com uma mão à noite, um toque acidental no lugar onde a memória muscular espera `"Voltar"` ou `"Cancelar"` anula uma observação (e pode reabrir um dia já fechado). Embora o histórico seja preservado, recuperar exige abrir o fluxo novamente e recriar o registro.
- **Correção concreta:** exigir um segundo toque de confirmação inline (ex.: `"Anular"` muda para `"Confirmar anulação"` com `text-destructive border-destructive`) ou abrir uma etapa simples de confirmação, e incluir uma ação `"Desfazer"` no toast que gere um novo registro restaurando o anterior (respeitando a imutabilidade do histórico).

### 4. [Alto] Badge de contagem (`P`, `1`, `2`, `3`) fica praticamente invisível sobre o adesivo `bebê branco` no tema escuro
- **Dimensões:** tema escuro, legibilidade, acessibilidade.
- **Tela e capturas:** `Ficha` escura (`cel-dark-ficha.png`), `Dia` escuro (`cel-dark-dia.png`), `Hoje` fechado escuro (`f-dark-fechado.png`), `Fechar o dia` Passo 3 escuro (`f-dark-comparar.png`).
- **Arquivo:linha:** [adesivo.tsx:34](../../packages/ui/src/components/adesivo.tsx#L34)
- **O que se vê:** o círculo da contagem usa `bg-foreground text-background`. No tema escuro, `--foreground` é `#f6eef4` e `--adesivo-branco` é `#ffffff`. O contraste entre o círculo `#f6eef4` e o adesivo `#ffffff` é de apenas **1,14:1**, fazendo a bolinha da marca parecer um recorte ou "mordida" no canto do adesivo branco em vez de um selo distinto.
- **Por que atrapalha:** no escuro, a usuária precisa identificar rapidamente dias `P`, `1`, `2` e `3` na grade da ficha. Sem separação clara da borda do selo, o formato do selo perde definição.
- **Correção concreta:** aplicar um anel de recorte na cor do adesivo ou manter fundo de alto contraste estável para a marca em cima do adesivo branco (por exemplo, `ring-2 ring-background` ou `bg-[#2b2330] text-[#fbf7fa] ring-1 ring-[#fbf7fa]/40` quando `tipo === 'bebê branco'` no tema escuro), preservando contraste ≥ 4,5:1 tanto do número dentro do selo quanto da borda do selo contra o adesivo.

### 5. [Alto] Em telas pequenas e celulares padrão, a doca fixa sobrepõe `+ Anotar mais uma` e observações
- **Dimensões:** uso com uma mão, layout responsivo, hierarquia.
- **Tela e capturas:** `Fechar o dia` Passo 1 em celular pequeno (`peq-light-fechar.png`); `Hoje` em celular padrão (`cel-light-hoje.png`, `cel-dark-hoje.png`) e pequeno (`peq-light-hoje.png`).
- **Arquivo:linha:** [fechar.tsx:50-53](../../apps/web/src/app/(app)/fechar/[data]/fechar.tsx#L50-L53) e [page.tsx:44-61](../../apps/web/src/app/(app)/page.tsx#L44-L61)
- **O que se vê:** em `peq-light-fechar.png` (320×568), o botão fixo `"Não faltou nada"` na `.doca` encobre completamente a linha `+ Anotar mais uma` na posição inicial da página (só o topo da 4ª linha vaza por baixo do degradê). Em `cel-light-hoje.png`, a 3ª observação (`15:40 Não olhei`) aparece esmaecida sob o gradiente da doca; em `peq-light-hoje.png`, apenas 1 das 3 observações aparece legível antes de rolar.
- **Por que atrapalha:** em `Fechar o dia`, esconde justamente a ação secundária que permite corrigir um esquecimento antes de fechar. Em `Hoje`, exige rolagem só para ver 3 registros do próprio dia — mesmo com espaço livre que poderia ser melhor distribuído no celular pequeno.
- **Correção concreta:** em `Fechar o dia`, tornar a `.doca` normal (não `sticky`) ou adicionar `pb-24` e reduzir o espaçamento vertical do cartão/cabeçalho em telas baixas para que `+ Anotar mais uma` fique visível acima da dobra; em `Hoje`, compactar o gradiente `::before` da doca (`height: 0.75rem`), reduzir o padding vertical do cartão e do `Anel` em `max-height: 43rem` e considerar colocar a legenda em linha única mais enxuta ou abaixo da lista (como já ocorre em telas baixas, mas ajustando o `max-w` do anel para ~156 px em 568 px de altura).

### 6. [Médio] Seletor de adesivos em `Fechar o dia` (Passo 2) tem borda de baixo contraste e falta marca de visto no selecionado
- **Dimensões:** acessibilidade (WCAG 1.4.11), consistência, Regra dos Dois Sinais.
- **Tela e capturas:** `Fechar o dia` Passo 2 (`f-light-papel.png`, `f-dark-papel.png`, `celular-escuro.png`).
- **Arquivo:linha:** [fechar.tsx:66-71](../../apps/web/src/app/(app)/fechar/[data]/fechar.tsx#L66-L71)
- **O que se vê:** cada cartão de opção usa `border-border` (`#eddfe8` sobre `#fbf7fa` = **1,21:1** no claro; `#3a2d44` sobre `#231a29` = **1,31:1** no escuro), enquanto os demais controles interativos seguem a regra do `DESIGN.md` de usar `border-input` (≥ 3:1). Além disso, ao selecionar `"verde"`, a indicação depende apenas da borda/fundo rosa, sem o ícone `Check` que aparece nas pílulas de `Escolha` (`escolha.tsx:26`).
- **Por que atrapalha:** dificulta a percepção dos limites de toque para quem tem baixa visão ou está no escuro, e quebra a Regra dos Dois Sinais (*"escolha tem marca de visto"*).
- **Correção concreta:** trocar `border-border` por `border-input` nos cartões não selecionados do Passo 2 e incluir um pequeno `<Check>` (no canto superior direito com `aria-hidden`, visível via `peer-checked`/`group-has-checked`) no cartão selecionado.

### 7. [Médio] Arco `sinal-seco` (`sem muco`) no Anel e na legenda fica abaixo de 3:1 nos dois temas
- **Dimensões:** acessibilidade (WCAG 1.4.11), tema escuro, legibilidade.
- **Tela e capturas:** `Hoje` claro e escuro (`cel-light-hoje.png`, `cel-dark-hoje.png`, `desktop.png`).
- **Arquivo:linha:** [globals.css:30](../../packages/ui/src/styles/globals.css#L30) e [anel.tsx:7-12, 46-52](../../packages/ui/src/components/anel.tsx#L7-L12)
- **O que se vê:** o segmento `--sinal-seco` (`sem muco`) tem contraste de apenas **1,58:1** no claro (`#f0b9cd` sobre `#fbf7fa`) e **2,49:1** no escuro (`#74485c` sobre `#17111b`). Como também é o traço mais fino (`larg: 9`), na legenda e no anel reduzido ele quase desaparece no fundo claro.
- **Por que atrapalha:** os dias registrados como `"sem muco"` podem ser confundidos rapidamente com os pontos futuros ou com baixa visibilidade em telas com brilho reduzido à noite.
- **Correção concreta:** aprofundar levemente `--sinal-seco` para atingir ≥ 3:1 sem perder a hierarquia tonal frente a `não-ápice` e `ápice` (ex.: próximo de `#cf7a9a` no claro e `#9a657d` no escuro) e revisar se `não-ápice` acompanha com separação confortável.

### 8. [Médio] Aperto horizontal no cartão `Proposta` (`Conversa`) e falta de respiro vertical em exemplos multilinha
- **Dimensões:** uso com uma mão, layout responsivo, consistência.
- **Tela e capturas:** `Conversa` (`f-conversa.png`, `f-completar.png`, `peq-light-conversa.png`).
- **Arquivo:linha:** [conversa/page.tsx:38-50, 86](../../apps/web/src/app/(app)/conversa/page.tsx#L38-L50) e [botao.tsx:12-13](../../packages/ui/src/components/botao.tsx#L12-L13)
- **O que se vê:** dentro de `Proposta`, a linha `Escorregou` coloca rótulo + `"não sei"` + botões `"Sim"` e `"Não"` em um único `flex` sem `flex-wrap`; em 390 px já fica bem justa e em 320 px ou fonte ampliada no iPhone tende a espremer. Os 3 botões do rodapé (`Está certo`, `Ajustar`, `Descartar`) também ficam lado a lado sem quebra. Além disso, em `peq-light-conversa.png`, os botões de exemplo quebram em 2 linhas e encostam o texto na borda superior/inferior porque `botao.tsx` define `min-h-12` sem `py-2`.
- **Por que atrapalha:** aumenta a chance de erro de toque entre `"Sim"`/`"Não"` e `"Ajustar"`/`"Descartar"` com uma mão, e degrada o ritmo tipográfico em telas estreitas ou com Dynamic Type maior.
- **Correção concreta:** adicionar `flex-wrap` na linha `<div className="flex flex-wrap items-center justify-between gap-2">` de `Proposta` e no container de ações (`flex flex-wrap gap-2`), ou descer `"Descartar"` para link discreto abaixo quando estreito; incluir `py-2` na base/tamanho médio de `botao.tsx` (ou nos botões de exemplo multilinha).

### 9. [Médio] Empilhamento confuso de setas em `Dia` (320 px) e foco inicial/separador na `Folha`
- **Dimensões:** hierarquia, navegação, acessibilidade.
- **Tela e capturas:** `Dia` em celular pequeno (`peq-light-dia.png`); `Folha` de registro/correção (`f-corrigir.png`, `f-registrar.png`).
- **Arquivo:linha:** [dia.tsx:26](../../apps/web/src/app/(app)/dia/[data]/dia.tsx#L26) e [folha.tsx:16-19](../../packages/ui/src/components/folha.tsx#L16-L19)
- **O que se vê:** em `peq-light-dia.png`, a classe `max-[24rem]:order-first max-[24rem]:w-full` joga os botões de dia anterior/próximo (`< >`) para cima do título, empilhando duas setas `<` na margem esquerda logo abaixo de `< Ficha`. Já em `f-corrigir.png`, o `<dialog>` nativo entrega o foco inicial ao botão `X`, exibindo um anel rosa grosso no canto superior direito antes de qualquer interação, e o cabeçalho da `Folha` não tem `border-b`, deixando as bordas das pílulas roladas atravessarem sem separação limpa (`f-registrar.png`).
- **Por que atrapalha:** em 320 px cria ambiguidade visual imediata entre voltar para a ficha e recuar 1 dia; na folha, distrai visualmente com o foco no `X` e dá impressão de corte abrupto ao rolar.
- **Correção concreta:** em `dia.tsx:26`, manter `< >` alinhados ao lado direito do subtítulo (`Dia X da linha`) ou em barra inferior de paginação em `max-[24rem]` em vez de sob `< Ficha`; em `folha.tsx:16-19`, adicionar `border-b` (ou sombra ao rolar) no `<header>` e colocar `tabIndex={-1}` + `autoFocus` discreto no `<h2>` (mantendo `focus-visible` intacto para navegação por teclado).

### 10. [Baixo] Alinhamento misto em `Entrar`, campos de data apertados em `PDF` (320 px) e ano fixo no subtítulo
- **Dimensões:** consistência, hierarquia, tom dos textos.
- **Tela e capturas:** `Entrar` (`cel-light-entrar.png`, `web-light-entrar.png`, `peq-light-entrar.png`), `PDF` (`peq-light-pdf.png`, `cel-light-pdf.png`).
- **Arquivo:linha:** [entrar/page.tsx:15-24](../../apps/web/src/app/entrar/page.tsx#L15-L24) e [pdf/page.tsx:26-28, 39](../../apps/web/src/app/(app)/pdf/page.tsx#L26-L28)
- **O que se vê:** em `Entrar`, a marca e o título `"Goiaba"` ficam alinhados à esquerda acima de dois botões de largura total com texto centralizado, sem uma frase curta explicando o que é o diário e com o botão principal no meio da tela (não próximo ao polegar no celular). Em `PDF`, os campos `De` e `Até` em `grid-cols-2` ficam estreitos em 320 px, e o subtítulo da folha imprime `"de 2026"` fixo no código — além de repetir a mesma data quando o intervalo tem apenas 1 dia.
- **Por que atrapalha:** `Entrar` parece ligeiramente inacabada comparada ao cuidado de `Hoje` e `Ficha`, e o subtítulo fixo em `PDF` quebra quando o diário atravessar a virada do ano.
- **Correção concreta:** centralizar marca, título e uma frase breve e acolhedora em `Entrar` (ex.: *"Seu diário privado de observações."*), aproximando os botões da base em telas móveis (`justify-between` ou `mt-auto`); em `pdf/page.tsx:26`, usar `grid-cols-1 min-[24rem]:grid-cols-2` e formatar ano e intervalo dinamicamente a partir das datas selecionadas (`de === ate ? ... : ...`).

---

## O que é gosto pessoal — fora da lista de defeitos

Algumas escolhas observadas funcionam bem e entram no campo de preferência estética, não de defeito:
- **Lista sem marcadores em `"Por que este adesivo"`** (`dia.tsx`, `fechar.tsx`): em parágrafos curtos fica limpa e editorial; colocar bullets ou `space-y-1.5` é opcional.
- **Sublinhado rosa nos códigos divergentes no Passo 3 de `Fechar`** (`f-light-comparar.png`): destaca bem a diferença, mas pode lembrar link para algumas pessoas — um realce de fundo sutil seria alternativa estética válida.
- **Quebra 2+1 nas pílulas de `Aparência` em `Ajustes` a 390 px** (`cel-light-ajustes.png`): não impede leitura nem toque; um rótulo mais curto (`Sistema`, `Claro`, `Escuro`) caberia em linha única por gosto visual.
- **Posição do link `"Fechar o dia"` no cabeçalho do cartão de observações em `Hoje`**: mantém um único botão principal rosa (`Registrar`) na doca, o que segue o `DESIGN.md`; movê-lo para outra área só faria sentido se a pessoa usuária errar o fluxo no uso real.

---

## 3 coisas que devem ficar como estão

1. **A semântica honesta e não preditiva do Anel e da Ficha** (`packages/ui/src/components/anel.tsx`, `apps/web/src/app/(app)/ficha/page.tsx`): transformar a linha de 35 quadrinhos em anel com dias futuros em pontos, dias sem registro vazados com `"?"` e dia aberto sem adesivo é uma solução rara, clara e totalmente fiel ao Método Creighton — sem nunca prever ou dizer `"seguro"`.
2. **O fluxo sem viés de `Fechar o dia`** (`apps/web/src/app/(app)/fechar/[data]/fechar.tsx`): registrar o papel primeiro às cegas (Passo 2), justificar a sugestão com horário e data reais e oferecer `"Manter o papel"` e `"Usar a sugestão"` com exatamente o mesmo peso visual (Passo 3) respeita a autonomia da usuária melhor do que qualquer padrão de categoria.
3. **A paleta ameixa/chão-rosado + Nunito Sans com números tabulares** (`packages/ui/src/styles/globals.css`): fora os pontos isolados listados acima (`toast` escuro, badge no adesivo branco e `sinal-seco`), todos os textos superam WCAG AA (5,09:1 a 16,30:1), os campos respeitam `16px` para evitar zoom no iOS e o `ficha.pdf` sai limpo em 3 páginas prontas para impressão.
