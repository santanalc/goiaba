import { consulta, type Leitura } from '@goiaba/api/campos'
import { defineTool } from 'eve/tools'
import { z } from 'zod'

export default defineTool({
  description: 'Pergunta sobre o que já está no diário dela: um dia, a última vez de algo, quantos dias de algo, em que dia da linha está, quais dias estão abertos. Você não recebe a resposta: o app procura e mostra.',
  inputSchema: z.strictObject({ consulta }),
  endsTurn: true,
  execute: ({ consulta }): { leitura: Leitura } => ({ leitura: { tipo: 'consulta', consulta } }),
})
