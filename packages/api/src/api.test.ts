import assert from 'node:assert/strict'
import { randomUUID as uuid } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { fechamento, linha, registro } from '@goiaba/db'
import { abrirBanco, apagarDiario, criarConta, migrar, semear } from '@goiaba/db/migrar'
import { ficha, VAZIA } from '@goiaba/regras'
import { FICTICIO, HOJE_FICTICIO as HOJE } from '@goiaba/regras/ficticio'
import { createRouterClient } from '@orpc/server'
import { eq, sql } from 'drizzle-orm'
import { rotas, type Contexto } from './index.ts'

// Precisa do banco local de pé: bun run preparar
const url = new URL(readFileSync(new URL('../../../apps/web/.env', import.meta.url), 'utf8').match(/^DATABASE_URL=(.+)$/m)![1]!)
const raiz = abrirBanco(url.href)
await raiz.execute(sql`drop database if exists goiaba_api with (force)`)
await raiz.execute(sql`create database goiaba_api`)
url.pathname = '/goiaba_api'
const db = abrirBanco(url.href)
after(async () => {
  await db.$client.end()
  await raiz.execute(sql`drop database goiaba_api`)
  await raiz.$client.end()
})

let ela: string, outra: string
const como = (userId: string | null, mais: Partial<Contexto> = {}) => createRouterClient(rotas, { context: { db, userId, hoje: HOJE, lerFrase: async () => null, lerFoto: async () => null, ...mais } })
const seca = { ...VAZIA, sensacao: 'seca', muco: 'não', lubrificante: false } as const
const nova = (mais = {}) => ({ id: uuid(), dia: HOJE, hora: '08:00', campos: { ...seca }, origem: 'botões' as const, ...mais })
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]).toString('base64')
const erro = (code: string) => (e: { code?: string }) => { assert.equal(e.code, code); return true }

before(async () => {
  await migrar(db)
  ela = await criarConta(db, 'teste@goiaba.local')
  outra = await criarConta(db, 'outra@goiaba.local')
})

test('sem sessão, nenhuma rota responde', async () => {
  const c = como(null)
  for (const f of [
    () => c.diario.ler(), () => c.diario.anotar(nova()), () => c.diario.linha({ id: uuid(), dia: HOJE, desfeita: false }),
    () => c.diario.fechar({ id: uuid(), dia: HOJE, ficou: 'app', papel: { codigo: '', adesivo: null, marca: null }, vista: { codigo: '', adesivo: null, marca: null } }),
    () => c.frase.ler({ texto: 'seca' }), () => c.foto.ler({ jpeg: JPEG }),
  ]) await assert.rejects(f, erro('UNAUTHORIZED'))
})

test('anotar grava com o código e a versão das regras, e repetir o envio não duplica', async () => {
  const n = nova()
  const a = await como(ela).diario.anotar(n)
  assert.deepEqual(await como(ela).diario.anotar(n), a)
  const no = await db.select().from(registro).where(eq(registro.id, n.id))
  assert.equal(no.length, 1)
  assert.equal(no[0]!.codigo, '0')
  assert.equal(no[0]!.regras, '1')
})

test('“não olhei” é guardado sem código, nunca como seco', async () => {
  const r = await como(ela).diario.anotar(nova({ campos: VAZIA }))
  const [no] = await db.select().from(registro).where(eq(registro.id, r.id))
  assert.equal(no!.codigo, '')
  assert.equal(no!.campos.sensacao, 'não sei')
})

test('sem muco não guarda elástico, cor nem textura', async () => {
  const r = await como(ela).diario.anotar(nova({ campos: { ...VAZIA, muco: 'não sei', estica_cm: 4, cor: 'transparente', textura: 'grudento' } }))
  assert.deepEqual([r.campos.estica_cm, r.campos.cor, r.campos.textura], [null, null, null])
})

test('recusa dia futuro, dia velho demais, hora errada e campo inventado', async () => {
  const c = como(ela).diario
  await assert.rejects(c.anotar(nova({ dia: '2026-07-15' })), erro('BAD_REQUEST'))
  await assert.rejects(c.anotar(nova({ dia: '2020-01-01' })), erro('BAD_REQUEST'))
  await assert.rejects(c.anotar(nova({ dia: '2026-02-30' })), erro('BAD_REQUEST'))
  await assert.rejects(c.anotar(nova({ hora: '25:00' })), erro('BAD_REQUEST'))
  await assert.rejects(c.anotar(nova({ campos: { ...seca, seguro: true } })), erro('BAD_REQUEST'))
})

test('corrigir cria outro registro, mantém dia e hora e guarda o antigo', async () => {
  const c = como(ela).diario
  const a = await c.anotar(nova({ dia: '2026-07-10', hora: '09:30' }))
  const b = await c.anotar(nova({ corrige: a.id, dia: '2026-07-01', hora: '22:00', campos: { ...seca, sensacao: 'úmida' } }))
  assert.deepEqual([b.dia, b.hora, b.corrige], ['2026-07-10', '09:30', a.id])
  const { diario } = await c.ler()
  assert.ok(diario.registros.some((r) => r.id === a.id && r.campos.sensacao === 'seca'))
  await assert.rejects(c.anotar(nova({ corrige: a.id })), erro('CONFLICT'))
  const tirada = await c.anotar(nova({ corrige: b.id, anulado: true, campos: VAZIA }))
  assert.equal(tirada.campos.sensacao, 'úmida') // tirar não muda o que ela tinha contado
  await assert.rejects(c.anotar(nova({ anulado: true })), erro('BAD_REQUEST'))
})

test('uma conta não vê nem corrige o diário da outra', async () => {
  const n = nova()
  await como(ela).diario.anotar(n)
  assert.equal((await como(outra).diario.ler()).diario.registros.length, 0)
  await assert.rejects(como(outra).diario.anotar(nova({ corrige: n.id })), erro('NOT_FOUND'))
  await assert.rejects(como(outra).diario.anotar(n), erro('CONFLICT'))
})

test('o banco recusa mudar ou apagar uma linha solta', async () => {
  await como(ela).diario.linha({ id: uuid(), dia: '2026-07-01', desfeita: false })
  for (const t of [registro, linha]) {
    await assert.rejects(db.update(t).set({ dia: '2026-01-01' }))
    await assert.rejects(db.delete(t))
  }
})

test('fechar confere a sugestão de novo no servidor', async () => {
  await apagarDiario(db, ela)
  await semear(db, ela)
  const c = como(ela).diario
  const { diario } = await c.ler()
  assert.deepEqual(ficha(diario, HOJE), ficha(FICTICIO, HOJE)) // o banco devolve o mesmo diário
  const hoje = ficha(diario, HOJE).at(-1)!
  const papel = { ...hoje.sugestao, codigo: '0AD' }
  const f = { id: uuid(), dia: HOJE, papel, ficou: 'papel' as const, vista: hoje.sugestao }
  await assert.rejects(c.fechar({ ...f, vista: { ...hoje.sugestao, codigo: '0 x1' } }), erro('CONFLICT'))
  const a = await c.fechar(f)
  assert.deepEqual(a.diferente, ['código'])
  assert.deepEqual(await c.fechar(f), a)
  const [no] = await db.select().from(fechamento).where(eq(fechamento.id, a.id))
  assert.deepEqual(no!.sugestao, hoje.sugestao)
  assert.equal(ficha((await c.ler()).diario, HOJE).at(-1)!.codigo, '0AD')
  await c.anotar(nova()) // observação depois do fechamento reabre o dia
  assert.equal(ficha((await c.ler()).diario, HOJE).at(-1)!.aberto, true)
})

test('duas correções ao mesmo tempo: só uma entra', async () => {
  const a = await como(ela).diario.anotar(nova())
  const r = await Promise.allSettled([1, 2, 3].map(() => como(ela).diario.anotar(nova({ corrige: a.id }))))
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1)
})

test('ler uma frase nunca grava, e resposta fora do formato vira nada', async () => {
  const contar = () => db.$count(registro)
  const antes = await contar()
  const ler = (x: unknown) => como(ela, { lerFrase: async () => x }).frase.ler({ texto: 'x' })
  const obs = (campos: object) => ler({ tipo: 'observação', campos })
  assert.deepEqual(await obs(seca), { tipo: 'observação', campos: seca, perguntarFluxo: false })
  assert.deepEqual(await obs({ ...VAZIA, sangue: 'não sei' }), { tipo: 'observação', campos: VAZIA, perguntarFluxo: true })
  const consulta = { tipo: 'consulta', consulta: { sobre: 'última vez', assunto: 'muco' } }
  assert.deepEqual(await ler(consulta), consulta)
  assert.deepEqual(await ler({ tipo: 'dúvida', duvida: 'apice' }), { tipo: 'dúvida', duvida: 'apice' })
  for (const ruim of [
    { tipo: 'observação', campos: { ...seca, muco: 'talvez' } },
    { tipo: 'consulta', consulta: { sobre: 'última vez', assunto: 'dias seguros' } },
    { tipo: 'consulta', consulta: { sobre: 'um dia', quando: { dias_atras: -1 } } },
    { tipo: 'dúvida', duvida: 'apice', texto: 'resposta escrita pela IA' },
    { tipo: 'dúvida', duvida: 'inventada' },
    'texto solto', null,
  ]) assert.equal(await ler(ruim), null)
  assert.equal(await contar(), antes)
})

test('ler uma foto nunca grava, e não ver muco nunca vira “sem muco”', async () => {
  const antes = await db.$count(registro)
  const ler = (x: unknown) => como(ela, { lerFoto: async () => x }).foto.ler({ jpeg: JPEG })
  const viu = { nitida: true, muco: true, cor: 'branco turvo', sangue: false }
  assert.deepEqual(await ler(viu), { campos: { ...VAZIA, muco: 'sim', cor: 'branco turvo' }, perguntarFluxo: false })
  // Sem muco à vista: tudo continua “não sei”, e uma cor solta não entra.
  assert.deepEqual(await ler({ ...viu, muco: false }), { campos: VAZIA, perguntarFluxo: false })
  assert.deepEqual(await ler({ ...viu, muco: false, cor: null, sangue: true }), { campos: VAZIA, perguntarFluxo: true })
  for (const ruim of [
    { ...viu, nitida: false }, // o que ele achou numa foto ruim não vale
    { ...viu, cor: 'verde' },
    { ...viu, sensacao: 'seca' },
    { ...viu, estica_cm: 3 },
    'seguro', null,
  ]) assert.equal(await ler(ruim), null)
  assert.equal(await db.$count(registro), antes)
})

test('só entra um JPEG, e de tamanho razoável', async () => {
  let chamadas = 0
  const c = como(ela, { lerFoto: async () => { chamadas++; return null } }).foto
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0]).toString('base64')
  for (const jpeg of ['', png, '/9j/ não é base64', JPEG + 'A'.repeat(3_000_000)]) await assert.rejects(c.ler({ jpeg }), erro('BAD_REQUEST'))
  assert.equal(chamadas, 0)
})
