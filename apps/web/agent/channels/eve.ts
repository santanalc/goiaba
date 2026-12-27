import { httpBasic } from 'eve/channels/auth'
import { defaultEveAuth, eveChannel } from 'eve/channels/eve'

// Só o servidor do app fala com o agente. O navegador passa pela rota `frase.ler`, que confere a sessão dela.
export default eveChannel({
  auth: [httpBasic({ username: 'goiaba', password: process.env.AGENTE_SEGREDO ?? '' })],
  // Título fixo: sem isso o começo da frase viraria título e sobreviveria ao fim da sessão.
  onMessage: (ctx) => ({ auth: defaultEveAuth(ctx), title: 'diário' }),
})
