# Goiaba

Diário particular do Método Creighton. O que o produto é: [PRODUCT.md](PRODUCT.md). Como ele se parece: [DESIGN.md](DESIGN.md).

## Rodar nesta máquina

Precisa de Bun, Node 24 e Postgres 18 (`brew install postgresql@18`).

```
bun install
bun run preparar teste@goiaba.local --ficticio   # banco local, segredos e uma conta com diário fictício
bun run build && bun run --filter @goiaba/web start
```

Abra http://localhost:3001 e entre com `teste@goiaba.local`. Nenhum e-mail é enviado: o código aparece em `.local/codigo.txt`.

- `bun run preparar` de novo liga o banco depois de reiniciar o computador, roda migrações novas e cria os segredos que faltarem em `apps/web/.env`. `bun run parar` desliga.
- `bun run test` roda as regras, o diário e a API. A API usa um banco só de teste.
- `node .claude/skills/verify-goiaba/scripts/goiaba.mjs subir` e depois `provar` usam o app pela tela, numa cópia descartável, e guardam fotos em `.local/provas`. Detalhes na skill [verify-goiaba](.claude/skills/verify-goiaba/SKILL.md).
- O lembrete sai quando alguém chama `/api/lembrete` com `Authorization: Bearer <CRON_SECRET>`. Na Vercel quem chama é o cron de `apps/web/vercel.json`, às 20, 21, 22 e 23 h de Brasília. Nesta máquina ninguém chama.
- `bun run avaliar` testa a leitura de 28 frases e 18 perguntas inventadas. Com o Haiku, cada rodada é cobrada na sua chave.
- `MODELO=falso` em `apps/web/.env` lê as frases por palavras-chave, sem IA, e nesse modo ninguém olha as fotos: o app só faz as perguntas. Para usar o Haiku, apague essa linha e preencha `ANTHROPIC_API_KEY`.

## Onde fica cada coisa

| Pasta | O que tem |
|---|---|
| `packages/regras` | Código, adesivo, contagem e o motivo. As respostas sobre o diário (`consultas.ts`) e as dúvidas com fonte (`duvidas.ts`). Nenhuma IA. |
| `packages/db` | Tabelas e migrações. O diário só cresce: o banco recusa alterar ou apagar registro. |
| `packages/auth` | Entrada por Face ID e código, com cadastro fechado. |
| `packages/api` | As rotas do diário. |
| `apps/web` | O app. O agente fica em `apps/web/agent`. |

## Licença

[MIT](LICENSE).
