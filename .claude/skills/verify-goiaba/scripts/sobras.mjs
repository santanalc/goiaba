// node sobras.mjs <texto> → sim | não. Procura um texto em tudo o que o agente guardou, abrindo base64 e compressão. Prova que a frase dela não sobra.
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { promisify } from 'node:util'
import zlib from 'node:zlib'
import { COPIA } from './goiaba.mjs'

const FORMAS = ['zstdDecompressSync', 'gunzipSync', 'inflateSync', 'inflateRawSync']
const abrir = (b, n = 0) => {
  const t = [b]
  if (n < 2) for (const f of FORMAS) for (const o of [0, 4, 5, 8]) try { const x = zlib[f](b.subarray(o)); if (x.length) t.push(...abrir(x, n + 1)) } catch {}
  return t
}
function* pedacos(v) {
  if (typeof v === 'string') {
    yield Buffer.from(v)
    if (v.length > 12 && /^[\w+/=-]+$/.test(v)) yield* abrir(Buffer.from(v, 'base64'))
    else if (/^[{[]/.test(v)) try { yield* pedacos(JSON.parse(v)) } catch {}
  } else if (v instanceof Uint8Array) for (const b of abrir(Buffer.from(v))) {
    yield b
    for (const m of b.toString('latin1').match(/[\w+/=-]{40,}/g) ?? []) yield* abrir(Buffer.from(m, 'base64'))
  } else if (v && typeof v === 'object') for (const x of Object.values(v)) yield* pedacos(x)
}
/** Em outro processo: a busca ocupa a CPU por segundos, e aqui ela pararia todas as jornadas juntas. */
export const sobrou = async (alvo) => (await promisify(execFile)(process.execPath, [import.meta.filename, alvo])).stdout.trim() === 'sim'

function procurar(alvo) {
  const db = new DatabaseSync(join(COPIA, 'apps/web/.eve/.workflow-data/world.db'), { readOnly: true })
  try {
    for (const { name } of db.prepare("select name from sqlite_master where type='table'").all())
      for (const linha of db.prepare(`select * from "${name}"`).all()) for (const b of pedacos({ ...linha })) if (b.includes(alvo)) return true
    return false
  } finally { db.close() }
}
if (process.argv[1] === import.meta.filename) console.log(procurar(process.argv[2]) ? 'sim' : 'não')
