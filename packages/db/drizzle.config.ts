import { defineConfig } from 'drizzle-kit'

export default defineConfig({ dialect: 'postgresql', schema: ['./src/login.ts', './src/esquema.ts'], out: './migracoes' })
