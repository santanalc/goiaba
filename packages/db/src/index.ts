import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

export * from './esquema.ts'
export const abrirBanco = (url: string) => drizzle(new Pool({ connectionString: url, max: 5 }))
export type Banco = ReturnType<typeof abrirBanco>
