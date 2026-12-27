import { codificar, somar, TABELA, type Diario } from '@goiaba/regras'
import { FICTICIO, HOJE_FICTICIO } from '@goiaba/regras/ficticio'
import { eq, sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { createHash, randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { abrirBanco, fechamento, linha, registro, type Banco } from './index.ts'
import { user } from './login.ts'

export const migrar = (db: Banco) => migrate(db, { migrationsFolder: fileURLToPath(new URL('../migracoes', import.meta.url)) })

/** Única porta de criação de conta: pela linha de comando, nunca pelo app. */
export async function criarConta(db: Banco, email: string) {
  const endereco = email.trim().toLowerCase()
  await db.insert(user).values({ id: randomUUID(), name: 'Goiaba', email: endereco, emailVerified: true }).onConflictDoNothing()
  const [dela] = await db.select().from(user).where(eq(user.email, endereco))
  return dela!.id
}

/** Apaga o diário inteiro de uma conta. É o único caminho que passa pelo gatilho. */
export const apagarDiario = (db: Banco, userId: string) => db.transaction(async (tx) => {
  await tx.execute(sql`set local goiaba.apagar = 'sim'`)
  // de uma vez só: as correções apontam para registros da mesma tabela
  for (const t of [registro, fechamento, linha]) await tx.delete(t).where(eq(t.userId, userId))
})

/** Grava o diário fictício, com o último dia em `hoje`. */
export async function semear(db: Banco, userId: string, hoje = HOJE_FICTICIO, diario: Diario = FICTICIO) {
  const salto = Math.round((Date.parse(hoje) - Date.parse(HOJE_FICTICIO)) / 864e5)
  const id = (x: string) => createHash('sha256').update(userId + x).digest('hex').replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12}).*/, '$1-$2-4$3-8$4-$5')
  const base = (x: { id: string; dia: string; ordem: number }) => ({ id: id(x.id), userId, dia: somar(x.dia, salto), ordem: x.ordem })
  await db.transaction(async (tx) => {
    await tx.insert(registro).values(diario.registros.map((r) => ({ ...base(r), hora: r.hora, campos: r.campos, nota: r.nota, origem: r.origem, corrige: r.corrige && id(r.corrige), anulado: r.anulado, codigo: codificar(r.campos), regras: TABELA.versao })))
    await tx.insert(linha).values(diario.linhas.map((l) => ({ ...base(l), desfeita: l.desfeita })))
    await tx.insert(fechamento).values(diario.fechamentos.map((f) => ({ ...base(f), papel: f.papel, ficou: f.ficou, diferente: f.diferente, sugestao: f.papel, regras: TABELA.versao })))
    await tx.execute(sql`select setval('ordem', greatest((select last_value from ordem), 5000))`)
  })
}

export const temRegistro = async (db: Banco, userId: string) => (await db.$count(registro, eq(registro.userId, userId))) > 0
export { abrirBanco }
