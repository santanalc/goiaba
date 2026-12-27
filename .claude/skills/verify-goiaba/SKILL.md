---
name: verify-goiaba
description: "Prova o app Goiaba (PWA Next.js com agente Eve e Postgres) usando a tela como ela usa: sobe uma cópia descartável em localhost:3002, dirige com Playwright, confere o banco e guarda fotos. Use depois de mudar qualquer coisa em apps/ ou packages/, antes de dizer que ficou pronto, ou quando algo na tela parecer errado."
---

# Provar o Goiaba

Goiaba é um diário privado do Método Creighton. A superfície é o navegador do celular. O app conversa com um agente Eve, que é outro processo, e com um Postgres.

Tudo aqui roda numa cópia em `~/.cache/goiaba-prova`, com banco próprio, data fixa (14/07/2026), contas inventadas e leitor de frases sem IA. O app real da porta 3001 e o banco em `.local/pg` não são tocados.

`K` abaixo é `node .claude/skills/verify-goiaba/scripts/goiaba.mjs`, a partir da raiz do repositório.

## Launch

Precisa de Bun, Node 24, `postgresql@18` do Homebrew e dos navegadores do Playwright. Na primeira vez:

```
bun install
bunx playwright install webkit chromium
```

Depois:

```
node .claude/skills/verify-goiaba/scripts/goiaba.mjs subir
```

O comando copia o código, instala, constrói, cria um Postgres vazio, roda as migrações e liga app e agente. Leva uns 20 segundos quando o código mudou e uns 5 quando não mudou. Rodar de novo com o mesmo código não faz nada.

Está pronto quando a última linha é `Pronto: http://localhost:3002`. Ela só sai depois do `doutor` passar. Cada jornada cria as próprias contas e semeia o próprio diário, então não há passo de carga.

Para desligar, veja Cleanup.

**Duas ao mesmo tempo:** a prova roda ao lado do app real. Duas provas não rodam juntas, porque as portas 3002, 4284, 4285 e 5434 são fixas. Se uma delas for de outro processo, `subir` recusa e diz qual é. Não mate esse processo.

## Doctor

```
node .claude/skills/verify-goiaba/scripts/goiaba.mjs doutor
```

Só lê. Confere se as portas são dos processos que esta prova abriu, se o build é do código que está no repositório agora, se as tabelas e os gatilhos existem, se a API recusa quem não tem sessão e se o agente só aceita o segredo do app. Se falhar, rode `descer` e `subir`.

`build é do código atual` falha sempre que você edita `apps/` ou `packages/` depois de subir. Rode `subir` de novo.

## Drive

```
node .claude/skills/verify-goiaba/scripts/goiaba.mjs provar                       # tudo, uns 20 segundos
node .claude/skills/verify-goiaba/scripts/goiaba.mjs provar fechar-o-dia conversa # só essas
```

Jornadas: `registrar`, `conversa`, `fechar-o-dia`, `ficha-e-pdf`, `importar`, `lembrete`, `entrar`, `movimento` e `telas`. As sete primeiras estão explicadas em [features/README.md](features/README.md). `movimento` anota cada transição que começa: confere que passos, aviso, cartão e adesivo se mexem quando devem, que voltar para uma aba não repete nada e que, com movimento reduzido, nada muda de lugar nem de tamanho. `telas` passa por todas as telas em cinco tamanhos e procura estouro lateral, alvo menor que 44px e erro no console.

O código está em [scripts/jornadas.mjs](scripts/jornadas.mjs). Para uma mudança nova, escreva a checagem lá, na jornada da função, e atualize o arquivo do mapa. Use nomes acessíveis:

- `getByRole('button', { name: 'Registrar', exact: true })`, `getByRole('dialog')`
- `getByRole('group', { name: 'Tinha muco?' })` para cada pergunta, com `getByText('Sim', { exact: true })` dentro
- `[aria-label="Observações de hoje"]`, `[aria-label="Nova observação"]`, `getByRole('log')` na conversa
- `getByLabel('Escreva como foi')`, `getByLabel('Código')`
- Rotas: `/`, `/conversa`, `/ficha`, `/dia/AAAA-MM-DD`, `/fechar/AAAA-MM-DD`, `/pdf`, `/ajustes`, `/duvidas`, `/importar`, `/entrar`

As regras puras (código, adesivo, contagem) têm testes próprios, mais rápidos: `bun run test`. Mudou uma regra, rode os dois.

## Evidence

Cada rodada cria `.local/provas/<data-hora>/<jornada>/`, fora do git:

- `<parte>-<n>-<momento>.png`, antes e depois da ação
- `.aria.txt`, a árvore que o leitor de tela recebe
- `.banco.json`, as últimas linhas gravadas para aquela conta
- `resultado.txt`, cada checagem com `ok` ou `FALHOU`

Regras da prova:

- Use a tela. Não grave no banco para simular uma ação dela, nem chame a rota da API no lugar do botão.
- Mostre a ação e o estado que resultou, não só a última tela.
- Confira o banco além da tela. Várias regras do Goiaba só aparecem lá, como guardar o registro antigo ao corrigir.
- Só o que é de fora é falso: `MODELO=falso` para as frases e um servidor local no lugar da Anthropic (`FOTO_URL`) e da Apple (`AVISO_URL`). O agente, o login e o banco são os de verdade.
- Abra as fotos. Uma checagem de texto não vê um aviso cobrindo um botão.

O que esta prova **não** cobre: iPhone real, a sensação do movimento na mão, Face ID real, teclado do iPhone sobre a conversa, leitura de frases com o Haiku (`bun run avaliar`, cobrado), leitura de fotos e da ficha de papel com o Haiku, o aviso chegando pela Apple, o cron da Vercel, a câmera e o formato HEIC, envio de e-mail, Vercel e Neon. Diga isso quando a mudança tocar nesses pontos.

## Cleanup

```
node .claude/skills/verify-goiaba/scripts/goiaba.mjs descer          # guarda o build, a próxima subida é rápida
node .claude/skills/verify-goiaba/scripts/goiaba.mjs descer --tudo   # apaga a cópia inteira
```

Encerra o grupo de processos que `subir` abriu e depois procura, pelo caminho da cópia, algum que tenha sobrado. Esse segundo passo é necessário: o agente às vezes sobrevive ao Next e fica girando a 100% de CPU sem porta aberta. Nunca use `pkill node` nem `pkill next`, porque o app real tem os mesmos nomes.

`.local/provas` nunca é apagada por esses comandos. Rode `descer` também depois de uma tentativa que falhou.

## Helpers

- [scripts/goiaba.mjs](scripts/goiaba.mjs): `subir`, `doutor`, `provar [jornada…]`, `descer [--tudo]`. Sai com 0 quando deu certo e 1 quando falhou.
- [scripts/jornadas.mjs](scripts/jornadas.mjs): as jornadas. É chamado por `provar`.
- [scripts/modelo-falso.mjs](scripts/modelo-falso.mjs): o servidor que faz o papel da Anthropic e da Apple. Um só para todas as jornadas.
- [scripts/sobras.mjs](scripts/sobras.mjs): procura um texto em tudo o que o agente guardou. É chamado pela jornada `conversa`.

Para manter o mapa em dia quando o app mudar: `/pstack:maintain-verification-skill`.
