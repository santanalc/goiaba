import { fechamento, linha, registro, type Banco } from '@goiaba/db'
import { codificar, comecos, comparar, diaMes, fechoDe, ficha, importadoDe, somar, TABELA, valendo, VAZIA, type Diario, type Fechamento, type Linha, type Registro } from '@goiaba/regras'
import { ORPCError, os, type RouterClient } from '@orpc/server'
import { eq, sql } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { arrumar, campos, CASINHAS, leitura, linhaLida, papel, vista } from './campos.ts'
import { desligar, horaDoLembrete, ligar, rotaDoAviso } from './lembrete.ts'

export { lembrar } from './lembrete.ts'

export type Contexto = {
  db: Banco
  /** null quando não há sessão */
  userId: string | null
  hoje: string
  /** O agente lê a frase e devolve uma `Leitura`. Ele não recebe o banco nem o diário. */
  lerFrase: (texto: string) => Promise<unknown>
  /** Um modelo olha a foto e devolve uma `vista`, ou null se não quis. Ela não é gravada em lugar nenhum daqui. */
  lerFoto: (jpeg: string) => Promise<unknown>
  /** Um modelo copia uma linha da ficha de papel e devolve uma `linhaLida`, ou null. A foto também não é gravada. */
  lerFicha: (jpeg: string) => Promise<unknown>
  /** Chave pública com que o aparelho aceita os avisos deste servidor. */
  chaveAviso: string
}

const dela = os.$context<Contexto>().use(({ context, next }) => {
  if (!context.userId) throw new ORPCError('UNAUTHORIZED')
  return next({ context: { userId: context.userId } })
})
const recusar = (codigo: 'BAD_REQUEST' | 'CONFLICT' | 'NOT_FOUND', message: string) => { throw new ORPCError(codigo, { message }) }

type Tx = Parameters<Parameters<Banco['transaction']>[0]>[0]
type Dele<T> = Omit<T, 'userId' | 'criadoEm'>
const lerRegistro = ({ id, dia, hora, campos, nota, origem, corrige, anulado, ordem }: Dele<typeof registro.$inferSelect>): Registro =>
  ({ id, dia, hora, campos, origem, ordem, ...(nota && { nota }), ...(corrige && { corrige }), ...(anulado && { anulado }) })
const lerFecho = ({ id, dia, papel, ficou, diferente, ordem }: Dele<typeof fechamento.$inferSelect>): Fechamento => ({ id, dia, papel, ficou, diferente, ordem })
const lerLinha = ({ id, dia, desfeita, ordem }: Dele<typeof linha.$inferSelect>): Linha => ({ id, dia, desfeita, ordem })

export async function lerDiario(db: Banco | Tx, userId: string): Promise<Diario> {
  const [registros, fechamentos, linhas] = [
    await db.select().from(registro).where(eq(registro.userId, userId)).orderBy(registro.ordem),
    await db.select().from(fechamento).where(eq(fechamento.userId, userId)).orderBy(fechamento.ordem),
    await db.select().from(linha).where(eq(linha.userId, userId)).orderBy(linha.ordem),
  ]
  return { registros: registros.map(lerRegistro), fechamentos: fechamentos.map(lerFecho), linhas: linhas.map(lerLinha) }
}

/** Uma escrita por vez para cada conta: a ordem de chegada fica igual à ordem gravada. */
const escrever = <T>(db: Banco, userId: string, fazer: (tx: Tx) => Promise<T>) => db.transaction(async (tx) => {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${userId}, 0))`)
  return fazer(tx)
})

const ANO = 366
const dia = z.iso.date()
const conferirDia = (d: string, hoje: string) => {
  if (d > hoje) recusar('BAD_REQUEST', 'Esse dia ainda não chegou.')
  if (d < somar(hoje, -ANO)) recusar('BAD_REQUEST', 'Esse dia tem mais de um ano.')
}
const jpeg = z.base64().startsWith('/9j/').max(4_000_000) // a Vercel recusa pedidos acima de 4,5 MB

const anotar = dela
  .input(z.strictObject({
    id: z.uuid(), // vem do aparelho: tentar de novo não duplica
    dia,
    hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
    campos,
    nota: z.string().trim().max(500).optional(),
    origem: z.enum(['botões', 'frase', 'foto']),
    corrige: z.uuid().optional(),
    anulado: z.boolean().optional(),
  }))
  .handler(({ input, context: { db, userId, hoje } }) => escrever(db, userId, async (tx) => {
    const [repetido] = await tx.select().from(registro).where(eq(registro.id, input.id))
    if (repetido) return repetido.userId === userId ? lerRegistro(repetido) : recusar('CONFLICT', 'Esse registro já existe.')

    const [antigo] = input.corrige ? await tx.select().from(registro).where(eq(registro.id, input.corrige)) : []
    if (input.corrige && antigo?.userId !== userId) recusar('NOT_FOUND', 'Não achei a observação que você quer corrigir.')
    if (input.anulado && !antigo) recusar('BAD_REQUEST', 'Só dá para tirar uma observação que existe.')
    if (antigo) {
      const [outra] = await tx.select({ id: registro.id }).from(registro).where(eq(registro.corrige, antigo.id))
      if (outra) recusar('CONFLICT', 'Essa observação já foi corrigida em outro lugar.')
    } else conferirDia(input.dia, hoje)

    const observado = input.anulado ? antigo!.campos : arrumar(input.campos)
    const [novo] = await tx.insert(registro).values({
      id: input.id, userId, origem: input.origem, corrige: input.corrige, anulado: input.anulado,
      dia: antigo?.dia ?? input.dia, hora: antigo ? antigo.hora : input.hora,
      campos: observado, nota: input.nota || null, codigo: codificar(observado), regras: TABELA.versao,
    }).returning()
    return lerRegistro(novo!)
  }))

const fechar = dela
  .input(z.strictObject({ id: z.uuid(), dia, papel, ficou: z.enum(['app', 'papel']), vista: papel.describe('a sugestão que estava na tela') }))
  .handler(({ input, context: { db, userId, hoje } }) => escrever(db, userId, async (tx) => {
    const [repetido] = await tx.select().from(fechamento).where(eq(fechamento.id, input.id))
    if (repetido) return repetido.userId === userId ? lerFecho(repetido) : recusar('CONFLICT', 'Esse fechamento já existe.')
    conferirDia(input.dia, hoje)
    const d = ficha(await lerDiario(tx, userId), hoje).find((x) => x.dia === input.dia)
    if (!d) return recusar('BAD_REQUEST', 'Esse dia é de antes do começo do diário.')
    if (comparar(input.vista, d.sugestao).length) recusar('CONFLICT', 'O diário mudou em outro lugar. Confira o dia de novo.')
    const [novo] = await tx.insert(fechamento).values({
      id: input.id, userId, dia: input.dia, papel: input.papel, ficou: input.ficou,
      diferente: comparar(input.papel, d.sugestao), sugestao: d.sugestao, regras: TABELA.versao,
    }).returning()
    return lerFecho(novo!)
  }))

const marcarLinha = dela
  .input(z.strictObject({ id: z.uuid(), dia, desfeita: z.boolean() }))
  .handler(({ input, context: { db, userId, hoje } }) => escrever(db, userId, async (tx) => {
    const [repetida] = await tx.select().from(linha).where(eq(linha.id, input.id))
    if (repetida) return repetida.userId === userId ? lerLinha(repetida) : recusar('CONFLICT', 'Essa marca já existe.')
    conferirDia(input.dia, hoje)
    const [nova] = await tx.insert(linha).values({ ...input, userId }).returning()
    return lerLinha(nova!)
  }))

/** Uma linha antiga da ficha de papel, já conferida por ela. Entra inteira ou não entra. Casinha em branco tira o que foi importado antes. */
const importar = dela
  .input(z.strictObject({
    id: z.uuid(),
    /** O primeiro dia da menstruação, quando a linha começa nele. */
    linha: z.strictObject({ dia, desfeita: z.boolean() }).nullable(),
    dias: z.array(z.strictObject({ dia, papel })).min(1).max(CASINHAS),
  }))
  .handler(({ input, context: { db, userId, hoje } }) => escrever(db, userId, async (tx) => {
    const antes = await lerDiario(tx, userId)
    const [repetido] = await tx.select().from(fechamento).where(eq(fechamento.id, input.id))
    if (repetido) return repetido.userId === userId ? antes : recusar('CONFLICT', 'Essa importação já existe.')
    if (new Set(input.dias.map((d) => d.dia)).size !== input.dias.length) recusar('BAD_REQUEST', 'O mesmo dia aparece duas vezes.')
    for (const d of [...input.dias, ...(input.linha ? [input.linha] : [])]) conferirDia(d.dia, hoje)
    for (const { dia } of input.dias) {
      // Corrigir um papel já importado vale sempre: se houver observação, o dia fica aberto e contam os dois.
      if (dia === hoje || (!importadoDe(antes, dia) && (valendo(antes, dia).length || fechoDe(antes, dia)))) recusar('CONFLICT', `O dia ${diaMes(dia)} já é do app. Confira a linha de novo.`)
    }
    if (input.linha && comecos(antes).includes(input.linha.dia) === input.linha.desfeita) await tx.insert(linha).values({ id: randomUUID(), userId, ...input.linha })
    const novos = input.dias.map((d, i) => ({ ...d, id: i ? randomUUID() : input.id, ficou: 'importado' as const, diferente: [], ordem: Number.MAX_SAFE_INTEGER }))
    const agora = await lerDiario(tx, userId)
    const dias = new Map(ficha({ ...agora, fechamentos: [...agora.fechamentos, ...novos] }, hoje).map((d) => [d.dia, d.sugestao]))
    await tx.insert(fechamento).values(novos.map(({ ordem, ...n }) => {
      const sugestao = dias.get(n.dia) ?? { codigo: '', adesivo: null, marca: null }
      return { ...n, userId, sugestao, diferente: comparar(n.papel, sugestao), regras: TABELA.versao }
    }))
    return lerDiario(tx, userId)
  }))

export const rotas = {
  diario: {
    ler: dela.handler(async ({ context: { db, userId, hoje } }) => ({ hoje, diario: await lerDiario(db, userId) })),
    anotar,
    fechar,
    linha: marcarLinha,
    importar,
  },
  frase: {
    // Nada é gravado: a proposta volta para a tela e só vira registro se ela confirmar. Consulta e dúvida são respondidas lá.
    ler: dela.input(z.strictObject({ texto: z.string().trim().min(1).max(500) })).handler(async ({ input, context }) => {
      const { data } = leitura.safeParse(await context.lerFrase(input.texto))
      if (!data) return null
      if (data.tipo !== 'observação') return data
      const { sangue, ...resto } = data.campos
      const perguntarFluxo = sangue === 'não sei'
      return { tipo: data.tipo, campos: arrumar({ ...resto, sangue: perguntarFluxo ? null : sangue }), perguntarFluxo }
    }),
  },
  foto: {
    /** JPEG em base64, já reduzido no aparelho dela. null = não deu para ler. Nada é gravado, e não ver muco vira "não sei", nunca "não". */
    ler: dela.input(z.strictObject({ jpeg })).handler(async ({ input, context }) => {
      const { data } = vista.safeParse(await context.lerFoto(input.jpeg))
      if (!data?.nitida) return null
      const { muco, cor, sangue } = data
      return { campos: arrumar({ ...VAZIA, muco: muco ? 'sim' : 'não sei', cor }), perguntarFluxo: sangue }
    }),
  },
  ficha: {
    /** Copia uma linha da ficha de papel. null = não deu para ler. Nada é gravado: ela confere cada casinha antes. */
    ler: dela.input(z.strictObject({ jpeg })).handler(async ({ input, context }) => {
      const { data } = linhaLida.safeParse(await context.lerFicha(input.jpeg))
      return data?.legivel && data.casinhas.length ? data.casinhas : null
    }),
  },
  lembrete: {
    /** `endereco` é o deste aparelho. `hora` null = desligado nele. */
    ler: dela.input(z.strictObject({ endereco: rotaDoAviso.nullable() })).handler(async ({ input, context: { db, userId, chaveAviso } }) => ({ chave: chaveAviso, hora: input.endereco && await horaDoLembrete(db, userId, input.endereco) })),
    ligar: dela.input(z.strictObject({ endereco: rotaDoAviso, hora: z.union([z.literal(20), z.literal(21), z.literal(22), z.literal(23)]) })).handler(({ input, context: { db, userId } }) => ligar(db, userId, input.endereco, input.hora)),
    desligar: dela.input(z.strictObject({ endereco: rotaDoAviso })).handler(({ input, context: { db, userId } }) => desligar(db, userId, input.endereco)),
  },
}
export type Cliente = RouterClient<typeof rotas>
