import { rotas } from '@goiaba/api'
import { onError, ORPCError } from '@orpc/server'
import { RPCHandler } from '@orpc/server/fetch'
import { contexto } from '@/servidor/servicos'

export const maxDuration = 60
const rpc = new RPCHandler(rotas, {
  // O registro de erros nunca leva o que ela escreveu.
  interceptors: [onError((e) => { if (!(e instanceof ORPCError)) console.error('[goiaba]', e instanceof Error ? `${e.name}: ${e.message.split('\n')[0]}` : e) })],
})
export async function POST(pedido: Request) {
  const { response } = await rpc.handle(pedido, { prefix: '/api/rpc', context: await contexto() })
  return response ?? new Response('Não existe', { status: 404 })
}
