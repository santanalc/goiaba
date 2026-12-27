import type { Leitura } from '@goiaba/api/campos'
import { defineTool } from 'eve/tools'
import { DUVIDAS, IDS_DUVIDAS } from '@goiaba/regras'
import { z } from 'zod'

export default defineTool({
  description: `Dúvida sobre o método ou sobre o app. Escolha a que responde o que ela perguntou, ou null quando nenhuma responde. O app mostra um texto pronto, com fonte.\n${IDS_DUVIDAS.map((id) => `- ${id}: ${DUVIDAS[id].pergunta}`).join('\n')}`,
  inputSchema: z.strictObject({ duvida: z.enum(IDS_DUVIDAS).nullable() }),
  endsTurn: true,
  execute: ({ duvida }): { leitura: Leitura } => ({ leitura: { tipo: 'dúvida', duvida } }),
})
