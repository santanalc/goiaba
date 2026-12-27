import { createPrivateKey, createPublicKey, sign } from 'node:crypto'

const b64 = (x: string | Buffer) => Buffer.from(x).toString('base64url')

/** A chave pública, no formato que o navegador pede para aceitar avisos deste servidor. */
export function chavePublica(privada: string) {
  const { x, y } = createPublicKey(abrir(privada)).export({ format: 'jwk' })
  return b64(Buffer.concat([Buffer.from([4]), Buffer.from(x!, 'base64url'), Buffer.from(y!, 'base64url')]))
}
const abrir = (privada: string) => createPrivateKey({ key: Buffer.from(privada, 'base64url'), format: 'der', type: 'pkcs8' })

/**
 * Toca o aparelho sem mandar nada dentro: o texto está em `public/sw.js`, então a Apple só sabe que houve um aviso.
 * Sem conteúdo não há o que cifrar, e a assinatura (VAPID, RFC 8292) cabe aqui sem biblioteca.
 */
export async function avisar(endereco: string, { privada, site, destino = endereco }: { privada: string; site: string; destino?: string }) {
  const parte = (o: object) => b64(JSON.stringify(o))
  const corpo = `${parte({ typ: 'JWT', alg: 'ES256' })}.${parte({ aud: new URL(endereco).origin, exp: Math.floor(Date.now() / 1000) + 3600, sub: site })}`
  const assinatura = b64(sign('sha256', Buffer.from(corpo), { key: abrir(privada), dsaEncoding: 'ieee-p1363' }))
  try {
    const r = await fetch(destino, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000),
      // Se o iPhone estiver desligado, o aviso espera até 1 hora e depois se perde: de manhã ele não serviria.
      headers: { TTL: '3600', Urgency: 'normal', Topic: 'lembrete', Authorization: `vapid t=${corpo}.${assinatura}, k=${chavePublica(privada)}` },
    })
    if (!r.ok) console.error('[goiaba] aviso recusado:', r.status)
    return r.ok ? 'foi' as const : r.status === 404 || r.status === 410 ? 'sumiu' as const : 'falhou' as const
  } catch { return 'falhou' as const }
}
