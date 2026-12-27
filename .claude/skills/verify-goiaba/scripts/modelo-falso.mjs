// Um servidor de mentira no lugar da Anthropic e da Apple: guarda o pedido que o app faria e devolve a resposta combinada.
import { createServer } from 'node:http'
import { PORTA } from './goiaba.mjs'

/**
 * Um só para todas as jornadas, que rodam juntas. `m.foto` é a observação e `m.ficha` a linha de papel: cada uma tem os seus
 * `pedidos` e a sua `resposta`, que é o que o modelo "viu", ou 'recusa', ou 'queda'. `m.avisos` são os toques que iriam para a Apple.
 */
export async function ligarModelo() {
  const m = { foto: { pedidos: [], resposta: null }, ficha: { pedidos: [], resposta: null }, avisos: [], aviso: 201 }
  const s = createServer(async (req, res) => {
    const partes = []
    for await (const p of req) partes.push(p)
    const corpo = Buffer.concat(partes).toString()
    if (req.url === '/aviso') { m.avisos.push({ cabecalhos: req.headers, corpo }); return res.writeHead(m.aviso).end() }
    const qual = corpo.includes('ficha de papel') ? m.ficha : m.foto
    qual.pedidos.push({ rota: req.url, chave: req.headers.authorization, corpo })
    const queda = qual.resposta === 'queda', recusa = qual.resposta === 'recusa'
    res.writeHead(queda ? 500 : 200, { 'content-type': 'application/json' }).end(JSON.stringify(queda
      ? { type: 'error', error: { type: 'api_error', message: 'queda combinada' } }
      : { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 }, stop_reason: recusa ? 'refusal' : 'end_turn',
        content: recusa ? [] : [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text: JSON.stringify(qual.resposta) }] }))
  })
  await new Promise((ok, erro) => s.once('error', erro).listen(PORTA.modelo, '127.0.0.1', ok))
  m.desligar = () => new Promise((ok) => { s.close(ok); s.closeAllConnections() })
  return m
}

/** Um JPEG com um bloco EXIF que leva `marca`, no lugar onde a câmera poria o GPS. */
export const comExif = (jpeg, marca) => {
  const exif = Buffer.from(`Exif\0\0MM\0*\0\0\0\x08\0\0${marca}`, 'latin1')
  return Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xe1, (exif.length + 2) >> 8, (exif.length + 2) & 255]), exif, jpeg.subarray(2)])
}
/** Largura e altura escritas no próprio JPEG. */
export const medidas = (b) => {
  for (let i = 2; i < b.length;) {
    if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]
    i += 2 + b.readUInt16BE(i + 2)
  }
}
