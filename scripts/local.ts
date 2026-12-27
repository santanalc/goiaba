// Prepara o Goiaba nesta máquina: banco só daqui, segredos, tabelas e a conta dela.
//   bun run preparar ela@exemplo.com              conta com diário vazio
//   bun run preparar teste@goiaba.local --ficticio  diário fictício, com o último dia em hoje
import { diaDeHoje } from '@goiaba/regras'
import { execFileSync } from 'node:child_process'
import { generateKeyPairSync, randomBytes } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { abrirBanco, criarConta, migrar, semear, temRegistro } from '../packages/db/src/migrar.ts'

const raiz = join(import.meta.dirname, '..')
const local = join(raiz, '.local')
const dados = join(local, 'pg')
const env = join(raiz, 'apps/web/.env')
const PORTA = 5433
const segredo = () => randomBytes(32).toString('base64url')
// ponytail: o Postgres do Homebrew; em outra máquina, instale com `brew install postgresql@18`
const pg = (programa: string, ...args: string[]) => execFileSync(programa, args, { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, PATH: `/opt/homebrew/bin:${process.env.PATH}`, LC_ALL: 'C' } })

mkdirSync(local, { recursive: true, mode: 0o700 })
if (!existsSync(env)) {
  if (existsSync(dados)) throw new Error(`Existe um banco em ${dados}, mas falta ${env}, que guarda a senha dele. Recupere o arquivo antes de seguir.`)
  const senha = segredo()
  const arquivo = join(local, 'senha')
  writeFileSync(arquivo, senha, { mode: 0o600 })
  pg('initdb', '-D', dados, '-U', 'goiaba', '--auth=scram-sha-256', `--pwfile=${arquivo}`, '--encoding=UTF8')
  rmSync(arquivo)
  writeFileSync(env, `DATABASE_URL=postgres://goiaba:${senha}@127.0.0.1:${PORTA}/postgres
BETTER_AUTH_URL=http://localhost:3001
BETTER_AUTH_SECRET=${segredo()}
AGENTE_SEGREDO=${segredo()}
# "falso" lê frases por palavras-chave, sem IA. Apague a linha e preencha a chave para usar o Haiku.
MODELO=falso
ANTHROPIC_API_KEY=
`, { mode: 0o600 })
}
// Segredos que chegaram depois da primeira versão: entram em quem já tinha o arquivo.
const faltando = Object.entries({
  AVISO_CHAVE: () => generateKeyPairSync('ec', { namedCurve: 'prime256v1' }).privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64url'),
  CRON_SECRET: segredo,
}).filter(([nome]) => !new RegExp(`^${nome}=.`, 'm').test(readFileSync(env, 'utf8')))
if (faltando.length) appendFileSync(env, `\n${faltando.map(([nome, criar]) => `${nome}=${criar()}`).join('\n')}\n`)
try { pg('pg_ctl', '-D', dados, 'status') } catch {
  pg('pg_ctl', '-D', dados, '-l', join(local, 'pg.log'), '-w', '-o', `-p ${PORTA} -c listen_addresses=127.0.0.1 -c unix_socket_directories=''`, 'start')
}

const url = readFileSync(env, 'utf8').match(/^DATABASE_URL=(.+)$/m)![1]!
const db = abrirBanco(process.env.DATABASE_URL ?? url)
await migrar(db)
const email = process.argv.slice(2).find((a) => a.includes('@'))
if (email) {
  const id = await criarConta(db, email)
  if (process.argv.includes('--ficticio')) (await temRegistro(db, id)) ? console.log('O diário já tem registros: não mexi nele.') : await semear(db, id, diaDeHoje())
  console.log(`Conta pronta: ${email}`)
}
console.log(`Banco de pé em 127.0.0.1:${PORTA}.`)
await db.$client.end()
