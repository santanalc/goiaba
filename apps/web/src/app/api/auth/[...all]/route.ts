import { toNextJsHandler } from 'better-auth/next-js'
import { login } from '@/servidor/servicos'

export const { GET, POST } = toNextJsHandler(login)
