import { lida, type Leitura } from '@goiaba/api/campos'
import { defineTool } from 'eve/tools'

export default defineTool({
  description: 'Passa para o app o que ela contou, campo por campo. Não grava nada: o app mostra um cartão e só ela confirma.',
  inputSchema: lida,
  endsTurn: true,
  execute: (campos): { leitura: Leitura } => ({ leitura: { tipo: 'observação', campos } }),
})
