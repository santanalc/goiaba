import type { Observacao, Papel } from '@goiaba/regras'
import { sql } from 'drizzle-orm'
import { boolean, check, date, index, integer, jsonb, pgSequence, pgTable, smallint, text, timestamp, unique, uuid, type AnyPgColumn } from 'drizzle-orm/pg-core'
import { user } from './login.ts'

// O diário só cresce. Corrigir, desfazer e fechar de novo criam linhas; um gatilho no banco
// recusa UPDATE e DELETE (veja migracoes/0001_so_cresce.sql).

/** Uma fila só para as três tabelas: é ela que diz se a observação chegou depois do fechamento. */
export const ordem = pgSequence('ordem')
const comuns = {
  id: uuid().primaryKey(),
  userId: text('user_id').notNull().references(() => user.id),
  dia: date({ mode: 'string' }).notNull(),
  ordem: integer().notNull().default(sql`nextval('ordem')`),
  criadoEm: timestamp('criado_em', { withTimezone: true }).notNull().defaultNow(),
}

export const registro = pgTable('registro', {
  ...comuns,
  hora: text(),
  campos: jsonb().$type<Observacao>().notNull(),
  nota: text(),
  origem: text({ enum: ['botões', 'frase', 'foto'] }).notNull(),
  corrige: uuid().references((): AnyPgColumn => registro.id),
  anulado: boolean().notNull().default(false),
  codigo: text().notNull(),
  regras: text().notNull(),
}, (t) => [
  index('registro_dela').on(t.userId, t.dia),
  unique('registro_corrige_uma_vez').on(t.corrige),
  check('registro_hora', sql`${t.hora} ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`),
  check('registro_anula_algo', sql`not ${t.anulado} or ${t.corrige} is not null`),
])

export const fechamento = pgTable('fechamento', {
  ...comuns,
  papel: jsonb().$type<Papel>().notNull(),
  ficou: text({ enum: ['app', 'papel', 'importado'] }).notNull(),
  diferente: jsonb().$type<string[]>().notNull(),
  /** o que as regras disseram naquela hora */
  sugestao: jsonb().$type<Papel>().notNull(),
  regras: text().notNull(),
}, (t) => [index('fechamento_dela').on(t.userId, t.dia)])

export const linha = pgTable('linha', {
  ...comuns,
  desfeita: boolean().notNull(),
}, (t) => [index('linha_dela').on(t.userId, t.dia)])

/** Um aparelho dela que pediu o lembrete. Não é diário: muda e some à vontade. */
export const lembrete = pgTable('lembrete', {
  /** endereço que o iPhone deu para receber avisos */
  endereco: text().primaryKey(),
  userId: text('user_id').notNull().references(() => user.id),
  /** hora de Brasília, de 20 a 23 */
  hora: smallint().notNull(),
  /** último dia em que já cuidamos dele */
  enviado: date({ mode: 'string' }),
})
