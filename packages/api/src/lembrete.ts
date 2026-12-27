import { lembrete, type Banco } from '@goiaba/db'
import { fechoDe } from '@goiaba/regras'
import { and, eq, isNull, lt, lte, or } from 'drizzle-orm'
import { z } from 'zod'
import { lerDiario } from './index.ts'

/** O servidor vai chamar este endereço, então só valem os serviços de aviso dos navegadores. */
const SERVICOS = /^(.+\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|.+\.notify\.windows\.com)$/
export const rotaDoAviso = z.url({ protocol: /^https$/, hostname: SERVICOS }).max(1000).refine((u) => !new URL(u).port)

const este = (userId: string, endereco: string) => and(eq(lembrete.endereco, endereco), eq(lembrete.userId, userId))
export const horaDoLembrete = async (db: Banco, userId: string, endereco: string) => (await db.select().from(lembrete).where(este(userId, endereco)))[0]?.hora ?? null
export const ligar = async (db: Banco, userId: string, endereco: string, hora: number) => { await db.insert(lembrete).values({ endereco, userId, hora }).onConflictDoUpdate({ target: lembrete.endereco, set: { userId, hora } }) }
export const desligar = async (db: Banco, userId: string, endereco: string) => { await db.delete(lembrete).where(este(userId, endereco)) }

/**
 * Chamado uma vez por hora, à noite. Avisa quem pediu até esta hora, uma vez por dia, e só se o dia não foi fechado.
 * O que não saiu volta para a fila e tenta na hora seguinte.
 */
export async function lembrar(db: Banco, { hoje, hora, avisar }: { hoje: string; hora: number; avisar: (endereco: string) => Promise<'foi' | 'sumiu' | 'falhou'> }) {
  const vez = await db.update(lembrete).set({ enviado: hoje })
    .where(and(lte(lembrete.hora, hora), or(isNull(lembrete.enviado), lt(lembrete.enviado, hoje)))).returning()
  const conta = { foi: 0, sumiu: 0, falhou: 0, fechado: 0 }
  for (const { endereco, userId } of vez) {
    // Fechado também volta para a fila: uma observação mais tarde reabre o dia.
    const r = fechoDe(await lerDiario(db, userId), hoje) ? 'fechado' : await avisar(endereco)
    conta[r]++
    if (r === 'sumiu') await desligar(db, userId, endereco)
    if (r === 'falhou' || r === 'fechado') await db.update(lembrete).set({ enviado: null }).where(este(userId, endereco))
  }
  return conta
}
