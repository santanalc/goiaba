import 'server-only'
import { criarLogin } from '@goiaba/auth'
import { abrirBanco } from '@goiaba/db'
import type { Contexto } from '@goiaba/api'
import { diaDeHoje, horaDeAgora } from '@goiaba/regras'
import { mkdir, writeFile } from 'node:fs/promises'
import { headers } from 'next/headers'
import { z } from 'zod'
import { lerFrase } from './agente'
import { avisar, chavePublica } from './aviso'
import { lerFicha, lerFoto } from './foto'

const ambiente = z.object({
  DATABASE_URL: z.string().startsWith('postgres'),
  BETTER_AUTH_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  AGENTE_SEGREDO: z.string().min(32),
  /** Onde o agente atende. Sem ela, é o próprio endereço do app. */
  AGENTE_URL: z.url().optional(),
  /** Só para testes: finge que hoje é outro dia. */
  HOJE_FIXO: z.iso.date().optional(),
  /** Só para testes: finge que são tantas horas. */
  HORA_FIXA: z.coerce.number().int().optional(),
  /** `falso` lê sem IA. */
  MODELO: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  /** Só para testes: um servidor de mentira no lugar da Anthropic. */
  FOTO_URL: z.url().optional(),
  /** Chave privada dos avisos no aparelho. `bun run preparar` cria. */
  AVISO_CHAVE: z.string().min(1),
  /** Só para testes: recebe os avisos no lugar da Apple. */
  AVISO_URL: z.url().optional(),
  /** A Vercel manda este segredo quando chama o lembrete. */
  CRON_SECRET: z.string().min(32),
}).parse(process.env)
if ((ambiente.HOJE_FIXO || ambiente.HORA_FIXA || ambiente.FOTO_URL || ambiente.AVISO_URL) && process.env.VERCEL) throw new Error('HOJE_FIXO, HORA_FIXA, FOTO_URL e AVISO_URL só servem em testes.')

/** Sem provedor de e-mail ainda: nesta máquina o código vai para um arquivo em `.local`. */
async function enviarCodigo(email: string, codigo: string) {
  // ponytail: na Vercel entra o provedor de e-mail que vocês escolherem
  if (process.env.VERCEL) throw new Error('Falta configurar o envio de e-mail.')
  const pasta = process.env.PASTA_EMAILS ?? '../../.local'
  await mkdir(pasta, { recursive: true })
  await writeFile(`${pasta}/codigo.txt`, `${codigo}\n`, { mode: 0o600 })
  console.log(`[goiaba] código de acesso guardado em ${pasta}/codigo.txt`)
}

export const db = abrirBanco(ambiente.DATABASE_URL)
export const login = criarLogin(db, { url: ambiente.BETTER_AUTH_URL, segredo: ambiente.BETTER_AUTH_SECRET, enviarCodigo })
export const hoje = () => ambiente.HOJE_FIXO ?? diaDeHoje()
export const hora = () => ambiente.HORA_FIXA ?? horaDeAgora()
export const segredoDoCron = ambiente.CRON_SECRET
export const tocar = (endereco: string) => avisar(endereco, { privada: ambiente.AVISO_CHAVE, site: ambiente.BETTER_AUTH_URL, destino: ambiente.AVISO_URL })
export const quemE = async () => (await login.api.getSession({ headers: await headers() }))?.user.id ?? null
// Sem IA ninguém olha a foto: ela recebe as perguntas, sem palpite. A chave de verdade nunca vai para o servidor de testes.
const olhos = ambiente.FOTO_URL ? { chave: 'de-prova', url: ambiente.FOTO_URL } : ambiente.MODELO === 'falso' ? null : { chave: ambiente.ANTHROPIC_API_KEY }
const chaveAviso = chavePublica(ambiente.AVISO_CHAVE)
export const contexto = async (): Promise<Contexto> => ({
  db, userId: await quemE(), hoje: hoje(),
  lerFrase: (texto) => lerFrase(texto, { url: ambiente.AGENTE_URL ?? ambiente.BETTER_AUTH_URL, segredo: ambiente.AGENTE_SEGREDO }),
  lerFoto: async (jpeg) => (olhos ? lerFoto(jpeg, olhos) : null),
  lerFicha: async (jpeg) => (olhos ? lerFicha(jpeg, olhos) : null),
  chaveAviso,
})
