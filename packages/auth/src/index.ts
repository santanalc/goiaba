import { passkey } from '@better-auth/passkey'
import type { Banco } from '@goiaba/db'
import * as tabelas from '@goiaba/db/login'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { emailOTP } from 'better-auth/plugins'

const DIA = 60 * 60 * 24

type Opcoes = { url: string; segredo: string; enviarCodigo: (email: string, codigo: string) => Promise<void> }

/** Só ela tem conta: o login não cria ninguém. A conta nasce em `scripts/local.ts`. */
export function criarLogin(db: Banco, { url, segredo, enviarCodigo }: Opcoes) {
  return betterAuth({
    appName: 'Goiaba',
    baseURL: url,
    secret: segredo,
    trustedOrigins: [url],
    database: drizzleAdapter(db, { provider: 'pg', schema: tabelas }),
    session: { expiresIn: 30 * DIA, updateAge: DIA },
    rateLimit: { enabled: true, storage: 'database' },
    databaseHooks: { user: { create: { before: async () => false } } },
    telemetry: { enabled: false },
    plugins: [
      emailOTP({
        disableSignUp: true,
        otpLength: 6,
        expiresIn: 600,
        allowedAttempts: 3,
        storeOTP: 'hashed',
        sendVerificationOTP: async ({ email, otp, type }) => {
          if (type === 'sign-in') await enviarCodigo(email, otp)
        },
      }),
      passkey({ rpID: new URL(url).hostname, rpName: 'Goiaba', origin: url, authenticatorSelection: { residentKey: 'required', userVerification: 'required' } }),
    ],
  })
}
export type Login = ReturnType<typeof criarLogin>
