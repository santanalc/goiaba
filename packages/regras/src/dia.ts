import { ler } from './regras.ts'

/** O que ela contou, em campos. 'não sei' é um valor próprio: nunca vira seca. */
export type Observacao = {
  sensacao: 'seca' | 'úmida' | 'molhada' | 'brilhante' | 'não sei'
  lubrificante: boolean | null
  muco: 'sim' | 'não' | 'não sei'
  estica_cm: number | null
  textura: 'grudento' | 'pastoso' | null
  cor: 'transparente' | 'branco com transparente' | 'branco turvo' | 'amarelo' | null
  sangue: 'H' | 'M' | 'L' | 'VL' | 'B' | null
  dor: 'AP' | 'RAP' | 'LAP' | null
  relacao: boolean
}

export const VAZIA: Observacao = {
  sensacao: 'não sei', lubrificante: null, muco: 'não sei', estica_cm: null,
  textura: null, cor: null, sangue: null, dor: null, relacao: false,
}

const SENSACAO = { seca: '0', úmida: '2', molhada: '2W', brilhante: '4' } as const
const COR = { transparente: 'K', 'branco com transparente': 'C/K', 'branco turvo': 'C', amarelo: 'Y' } as const
const TEXTURA = { grudento: 'G', pastoso: 'P' } as const
const FLUXO = ['H', 'M', 'L', 'VL', 'B'] as const // do mais forte ao mais fraco

export function sinal(o: Observacao): string {
  if (o.muco === 'não sei') return ''
  if (o.muco === 'não') {
    if (o.sensacao === 'não sei' || o.lubrificante === null) return ''
    if (!o.lubrificante) return SENSACAO[o.sensacao]
    return { seca: '10DL', úmida: '10DL', molhada: '10WL', brilhante: '10SL' }[o.sensacao]
  }
  if (o.estica_cm === null) return ''
  // A legenda tem vãos (0,5 a 1 cm e 2 a 2,5 cm): aqui vale o lado mais fértil.
  const base = o.estica_cm <= 0.5 ? '6' : o.estica_cm <= 2 ? '8' : '10'
  return base + (o.textura ? TEXTURA[o.textura] : '') + (o.cor ? COR[o.cor] : '') + (o.lubrificante ? 'L' : '')
}

/** Ela viu alguma coisa, mas falta uma resposta que pode mudar o sinal. */
export function faltou(o: Observacao): string[] {
  const viu = o.sensacao !== 'não sei' || o.muco !== 'não sei' || o.lubrificante !== null
  if (!viu || o.sangue === 'H' || o.sangue === 'M') return []
  return [
    o.muco === 'não sei' && 'se havia muco',
    o.muco === 'não' && o.sensacao === 'não sei' && 'a sensação',
    o.muco === 'sim' && o.estica_cm === null && 'quanto esticou',
    o.lubrificante === null && 'se escorregou',
  ].filter((x) => x !== false)
}

/** Uma observação em código. Devolve '' quando não dá para saber, e '' é "sem registro", não "seco". */
export const codificar = (o: Observacao) =>
  [o.sangue, sinal(o), o.dor, o.relacao && 'I'].filter(Boolean).join(' ')

/** Fecha o dia: o sinal mais fértil, quantas vezes apareceu, o sangramento mais forte e o resto. '?' avisa que houve observação pela metade. */
export function fecharDia(dia: Observacao[]): string {
  const sinais = dia.map(sinal).filter(Boolean)
  const vence = sinais.length ? ler(sinais.join(' ')).codigo : ''
  const n = sinais.filter((s) => ler(s).codigo === vence).length
  return [
    FLUXO.find((f) => dia.some((o) => o.sangue === f)),
    vence && `${vence} ${n > 3 ? 'AD' : `x${n}`}`,
    ...new Set(dia.map((o) => o.dor)),
    dia.some((o) => o.relacao) && 'I',
    dia.some((o) => faltou(o).length) && '?',
  ].filter(Boolean).join(' ')
}
