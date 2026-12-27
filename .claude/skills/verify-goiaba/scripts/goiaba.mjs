#!/usr/bin/env node
// Sobe, confere, prova e derruba uma cópia descartável do Goiaba. Nunca toca no app da porta 3001 nem no banco dele.
//   node goiaba.mjs subir | doutor | provar [jornada…] | descer [--tudo]
import { execFileSync, spawn } from 'node:child_process'
import { createHash, generateKeyPairSync } from 'node:crypto'
import { closeSync, existsSync, globSync, mkdirSync, openSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const RAIZ = join(import.meta.dirname, '../../../..')
export const BASE = join(homedir(), '.cache/goiaba-prova') // fora do repositório: o Next e o Tailwind se confundem com uma cópia aninhada
export const COPIA = join(BASE, 'app')
export const PROVAS = join(RAIZ, '.local/provas')
export const PORTA = { app: 3002, agente: 4284, banco: 5434, modelo: 4285 } // `modelo` faz o papel da Anthropic e da Apple, e só abre durante `provar`
export const U = `http://localhost:${PORTA.app}`
export const HOJE = '2026-07-14' // o último dia do diário fictício
export const BANCO = `postgres://goiaba@127.0.0.1:${PORTA.banco}/postgres`
export const SEGREDO = 'so-para-provas-nesta-maquina-0000000000' // instância só de loopback, com dados inventados
export const HORA = 21 // 14/07 às nove da noite, para o lembrete
export const CODIGO = join(BASE, 'emails/codigo.txt')
export const LOG = join(BASE, 'app.log')
/** Uma por instância: o app assina os avisos com ela e a jornada confere a assinatura. */
const AVISO_CHAVE = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64url')
const ESTADO = join(BASE, 'estado.json'), PG = join(BASE, 'pg')

const ambiente = {
  ...process.env, PATH: `/opt/homebrew/bin:${process.env.PATH}`, LC_ALL: 'C',
  DATABASE_URL: BANCO, BETTER_AUTH_URL: U, BETTER_AUTH_SECRET: SEGREDO, AGENTE_SEGREDO: SEGREDO,
  AGENTE_URL: `http://127.0.0.1:${PORTA.agente}`, EVE_NEXT_PRODUCTION_PORT: String(PORTA.agente),
  HOJE_FIXO: HOJE, PASTA_EMAILS: join(BASE, 'emails'), MODELO: 'falso', ANTHROPIC_API_KEY: '', FOTO_URL: `http://127.0.0.1:${PORTA.modelo}`,
  AVISO_CHAVE, CRON_SECRET: SEGREDO, HORA_FIXA: String(HORA), AVISO_URL: `http://127.0.0.1:${PORTA.modelo}/aviso`,
  NEXT_TELEMETRY_DISABLED: '1', EVE_TELEMETRY_DISABLED: '1',
}
const roda = (cmd, args, o) => execFileSync(cmd, args, { encoding: 'utf8', env: ambiente, stdio: ['ignore', 'pipe', 'pipe'], ...o })
const tenta = (f, senao) => { try { return f() } catch { return senao } }
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const dono = (porta) => Number(tenta(() => roda('lsof', ['-nP', `-iTCP:${porta}`, '-sTCP:LISTEN', '-t']), '').split('\n')[0]) || null
const vivo = (pid) => tenta(() => (process.kill(pid, 0), true), false)
const estado = () => tenta(() => JSON.parse(readFileSync(ESTADO, 'utf8')), null)
/** Processos que rodam arquivos desta cópia: o caminho é só dela, então nada do usuário entra aqui. */
const daCopia = () => roda('ps', ['-axo', 'pid=,command=']).split('\n').filter((l) => l.includes(COPIA + '/')).map((l) => Number(l.trim().split(' ')[0])).filter((p) => p !== process.pid)
/** Uma soma do código: diz se o que está no ar é o que está no repositório. */
const impressao = (raiz) => {
  const h = createHash('sha256')
  const fora = /(^|\/)(node_modules|\.next|\.output|\.eve|\.impeccable|\.env|next-env\.d\.ts|[^/]*\.tsbuildinfo)(\/|$)/
  for (const f of globSync(['apps/**/*', 'packages/**/*', 'package.json', 'bun.lock'], { cwd: raiz, exclude: (n) => fora.test(typeof n === 'string' ? n : n.name) }).sort())
    if (!fora.test(f) && statSync(join(raiz, f)).isFile()) h.update(f).update(readFileSync(join(raiz, f)))
  return h.digest('hex').slice(0, 12)
}
export const abrir = async () => (await import(join(RAIZ, 'packages/db/src/migrar.ts')))

async function descer(tudo) {
  const e = estado()
  if (e?.grupo) tenta(() => process.kill(-e.grupo, 'SIGTERM'))
  for (let i = 0; i < 10 && daCopia().length; i++) await espera(200)
  // Derrubar só o Next pode deixar o agente órfão, girando a 100% de CPU sem porta aberta.
  for (const p of daCopia()) tenta(() => process.kill(p, 'SIGKILL'))
  if (existsSync(PG)) tenta(() => roda('pg_ctl', ['-D', PG, '-m', 'fast', '-w', 'stop']))
  // O que o agente guardou também sai: acumulado de várias rodadas, deixa a busca de sobras lenta.
  for (const x of [PG, ESTADO, join(BASE, 'emails'), LOG, join(COPIA, 'apps/web/.eve/.workflow-data'), ...(tudo ? [BASE] : [])]) rmSync(x, { recursive: true, force: true })
  await espera(200)
  const sobrou = daCopia()
  if (sobrou.length) throw new Error(`Ainda há processos da cópia: ${sobrou.join(', ')}`)
}

async function subir() {
  const e = estado()
  if (e && vivo(e.grupo) && e.impressao === impressao(RAIZ)) return console.log(`Já está de pé em ${U}, com o código atual.`)
  if (e || existsSync(PG)) await descer()
  for (const [n, p] of Object.entries(PORTA)) if (dono(p)) throw new Error(`A porta ${p} (${n}) já é do processo ${dono(p)}, que não é desta prova. Não mexi nele.`)
  mkdirSync(join(BASE, 'emails'), { recursive: true, mode: 0o700 })

  console.log('1/4 copiando o código')
  roda('rsync', ['-a', '--delete', ...['node_modules', '.next', '.output', '.eve', '.env', '.local', '.claude', '.impeccable'].flatMap((x) => ['--exclude', x]), `${RAIZ}/`, `${COPIA}/`])
  const codigo = impressao(COPIA), marca = join(COPIA, 'apps/web/.next/prova')
  roda('bun', ['install', '--frozen-lockfile'], { cwd: COPIA })
  if (tenta(() => readFileSync(marca, 'utf8'), '') === codigo) console.log('2/4 build já é desse código')
  else {
    console.log('2/4 construindo')
    try { roda('bun', ['run', 'build'], { cwd: COPIA, maxBuffer: 1e8 }) } catch (x) { throw new Error(`O build falhou:\n${(x.stdout + x.stderr).slice(-3000)}`) }
    writeFileSync(marca, codigo)
  }

  console.log('3/4 banco novo, tabelas')
  roda('initdb', ['-D', PG, '-U', 'goiaba', '--auth=trust', '--encoding=UTF8'])
  roda('pg_ctl', ['-D', PG, '-l', join(BASE, 'pg.log'), '-w', '-o', `-p ${PORTA.banco} -c listen_addresses=127.0.0.1 -c unix_socket_directories=''`, 'start'], { stdio: 'ignore' })
  const { abrirBanco, migrar } = await abrir()
  const db = abrirBanco(BANCO)
  await migrar(db)
  await db.$client.end()

  console.log('4/4 ligando app e agente')
  const log = openSync(LOG, 'w')
  const app = spawn(join(COPIA, 'apps/web/node_modules/.bin/next'), ['start', '--port', String(PORTA.app), '--hostname', 'localhost'], { cwd: join(COPIA, 'apps/web'), env: ambiente, stdio: ['ignore', log, log], detached: true })
  app.unref()
  closeSync(log)
  writeFileSync(ESTADO, JSON.stringify({ grupo: app.pid, impressao: codigo }))
  for (let i = 0; ; i++) {
    const de = await fetch(U + '/entrar').then((r) => r.ok, () => false)
    if (de && dono(PORTA.agente)) break
    if (i > 120 || !vivo(app.pid)) throw new Error(`O app não respondeu. Fim do registro:\n${readFileSync(LOG, 'utf8').slice(-2000)}`)
    await espera(250)
  }
  await doutor()
}

/** Só lê. Responde: vale a pena usar esta instância? */
async function doutor() {
  const e = estado()
  if (!e) throw new Error('Não há prova de pé. Rode: subir')
  const grupo = (pid) => pid && Number(tenta(() => roda('ps', ['-o', 'pgid=', '-p', String(pid)]), ''))
  const { abrirBanco } = await abrir()
  const db = abrirBanco(BANCO)
  const conta = async (q) => Number((await db.execute(q).catch(() => ({ rows: [{}] }))).rows[0].n)
  const semSessao = await fetch(U + '/api/rpc/diario/ler', { method: 'POST', headers: { 'content-type': 'application/json', origin: U }, body: '{}' }).then((r) => r.status, () => 0)
  const agente = (h) => fetch(ambiente.AGENTE_URL + '/eve/v1/session', { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: '{}' }).then((r) => r.status, () => 0)
  const itens = [
    ['app na porta ' + PORTA.app, grupo(dono(PORTA.app)) === e.grupo],
    ['agente na porta ' + PORTA.agente, grupo(dono(PORTA.agente)) === e.grupo],
    ['build é do código atual', e.impressao === impressao(RAIZ)],
    ['tabelas e gatilhos no banco descartável', (await conta(`select count(*) n from pg_trigger where not tgisinternal`)) > 0 && (await conta(`select count(*) n from information_schema.tables where table_schema='public'`)) >= 8],
    ['sem sessão a API responde 401', semSessao === 401],
    ['agente recusa quem não tem o segredo', (await agente({})) === 401],
    ['agente aceita o segredo do app', ![0, 401, 403].includes(await agente({ authorization: 'Basic ' + btoa('goiaba:' + SEGREDO) }))],
  ]
  await db.$client.end()
  for (const [n, v] of itens) console.log(v ? 'ok    ' : 'FALHOU', n)
  if (itens.some(([, v]) => !v)) throw new Error('Instância ruim. Rode: descer, depois subir.')
  console.log(`Pronto: ${U} (hoje é ${HOJE}, leitor de frases sem IA)`)
}

if (process.argv[1] === import.meta.filename) {
  const [cmd, ...resto] = process.argv.slice(2)
  const feitos = {
    subir, doutor,
    descer: async () => { await descer(resto.includes('--tudo')); console.log(`Derrubado. Provas guardadas em ${PROVAS}`) },
    provar: async () => { await doutor(); process.exitCode = await (await import('./jornadas.mjs')).provar(resto) },
  }
  if (!feitos[cmd]) { console.error('Uso: goiaba.mjs subir | doutor | provar [jornada…] | descer [--tudo]'); process.exit(2) }
  // Sem await: jornadas.mjs importa este arquivo e esperaria por ele para sempre.
  feitos[cmd]().catch((x) => { console.error(x.message); process.exitCode = 1 })
}
