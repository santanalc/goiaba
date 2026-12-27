import type { Cliente } from '@goiaba/api'
import { createORPCClient, ORPCError } from '@orpc/client'
import { RPCLink } from '@orpc/client/fetch'

export const api: Cliente = createORPCClient(new RPCLink({ url: () => `${location.origin}/api/rpc` }))

export const semSessao = (e: unknown) => e instanceof ORPCError && e.code === 'UNAUTHORIZED'

/** O que dizer quando algo não foi guardado. */
export function explicar(e: unknown): string {
  if (semSessao(e)) { location.assign('/entrar'); return 'Sua sessão terminou. Entre de novo.' }
  if (e instanceof ORPCError && ['CONFLICT', 'NOT_FOUND', 'BAD_REQUEST'].includes(e.code) && e.message !== 'Input validation failed') return e.message
  return navigator.onLine ? 'Não consegui guardar agora. Nada se perdeu: tente de novo.' : 'Você está sem internet. Espere voltar e tente de novo.'
}
