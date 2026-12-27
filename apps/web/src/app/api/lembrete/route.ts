import { lembrar } from '@goiaba/api'
import { createHash, timingSafeEqual } from 'node:crypto'
import { db, hoje, hora, segredoDoCron, tocar } from '@/servidor/servicos'

export const maxDuration = 60
const soma = (x: string) => createHash('sha256').update(x).digest()

/** A Vercel chama às 20, 21, 22 e 23 h de Brasília (`vercel.json`, em UTC). Chamar de novo não repete o aviso. */
export async function GET(pedido: Request) {
  if (!timingSafeEqual(soma(pedido.headers.get('authorization') ?? ''), soma(`Bearer ${segredoDoCron}`))) return new Response('Não', { status: 401 })
  return Response.json(await lembrar(db, { hoje: hoje(), hora: hora(), avisar: tocar }))
}
