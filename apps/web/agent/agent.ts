import { defineAgent } from 'eve'
import { mockModel } from 'eve/evals'
import { anthropic } from 'eve/models/anthropic'
import { lerMensagem } from './lib/leitor-falso.ts'

const falso = process.env.MODELO === 'falso'
if (falso && process.env.VERCEL) throw new Error('MODELO=falso só serve nesta máquina.')

export default defineAgent({
  model: falso
    ? mockModel(({ lastUserMessage }) => {
        const l = lerMensagem(lastUserMessage ?? '')
        if (!l) return 'sem observação'
        if (l.tipo === 'observação') return { toolCalls: [{ name: 'propor', input: l.campos }] }
        const { tipo, ...input } = l
        return { toolCalls: [{ name: tipo === 'consulta' ? 'consultar' : 'explicar', input }] }
      })
    : anthropic('claude-haiku-5-5'),
  defaultTools: false,
  // A conversa dura uma frase. O app encerra a sessão ao receber a resposta; o prazo é a rede de segurança.
  limits: { sessionTimeoutMs: 10 * 60 * 1000 },
  experimental: { workflow: { retention: 0 } },
})
