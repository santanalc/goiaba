import { Client } from 'eve/client'

const PRAZO = 25_000

/** O que uma ferramenta do agente devolveu em `leitura`, onde quer que o evento a carregue. */
function achar(x: unknown): unknown {
  if (!x || typeof x !== 'object') return
  if ('leitura' in x) return x.leitura
  for (const v of Object.values(x)) { const o = achar(v); if (o) return o }
}

/** Uma frase, uma sessão. O texto livre do modelo é ignorado: só vale o que veio pela ferramenta. */
export async function lerFrase(texto: string, { url, segredo }: { url: string; segredo: string }): Promise<unknown> {
  const agente = new Client({ baseUrl: url, auth: { basic: { username: 'goiaba', password: segredo } } })
  const signal = AbortSignal.timeout(PRAZO)
  const { session, delivery } = await agente.sessions.create({ message: texto, signal })
  try {
    let lido: unknown = null
    for await (const e of delivery.stream({ signal })) {
      if (e.type !== 'call.settled') continue
      const novo = achar(e.data)
      // Se vier mais de uma, o relato dela ganha: perder uma pergunta é menos grave que perder uma observação.
      if (novo && (lido as { tipo?: string } | null)?.tipo !== 'observação') lido = novo
    }
    const { status } = await delivery.result({ signal })
    if (status !== 'completed') throw new Error(`O agente terminou com "${status}".`)
    return lido
  } finally {
    // Encerrar é o que apaga a frase do lado do agente.
    await session.end().catch((e: unknown) => console.error('[goiaba] sessão do agente não encerrou', e instanceof Error ? e.name : ''))
  }
}
