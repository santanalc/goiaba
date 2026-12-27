import { VAZIA, type Observacao } from './dia.ts'
import { comparar, ficha, somar, type Diario, type Papel, type Registro } from './diario.ts'

// Diário fictício, para testes e para o banco local. Nenhum dado aqui é real.
export const HOJE_FICTICIO = '2026-07-14'
const COMECO = ['2026-05-28', '2026-07-01']
const ob = (o: Partial<Observacao>): Observacao => ({ ...VAZIA, lubrificante: false, ...o })
const EX: Record<string, Observacao> = {
  0: ob({ sensacao: 'seca', muco: 'não' }),
  2: ob({ sensacao: 'úmida', muco: 'não' }),
  4: ob({ sensacao: 'brilhante', muco: 'não' }),
  6: ob({ sensacao: 'úmida', muco: 'sim', estica_cm: 0.5, cor: 'branco turvo', textura: 'pastoso' }),
  8: ob({ sensacao: 'úmida', muco: 'sim', estica_cm: 1, cor: 'branco turvo' }),
  9: ob({ sensacao: 'molhada', muco: 'sim', estica_cm: 2, cor: 'branco com transparente' }),
  10: ob({ sensacao: 'molhada', muco: 'sim', estica_cm: 4, cor: 'transparente', lubrificante: true }),
  M: ob({ sangue: 'M', lubrificante: null }),
  L: ob({ sangue: 'L', sensacao: 'úmida', muco: 'não' }),
  V: ob({ sangue: 'VL', sensacao: 'seca', muco: 'não' }),
  d: ob({ sensacao: 'seca', muco: 'não', dor: 'LAP' }),
  r: ob({ sensacao: 'seca', muco: 'não', relacao: true }),
  n: VAZIA,
}
const HORAS = ['07:20', '11:05', '15:40', '21:30']
// Um item por dia, desde 28 de maio; cada pedaço é uma observação; '-' é dia sem registro.
const PASSADO = [
  'M M', 'M', 'L L', 'V 0', '0 0', '0 r', '0 2', '-', '0 0', '2 0', '6 0', '6 6', '8 6', '9 8', '10 9', '10 10', '10 d', '8 0', '0 0', '0 r', '0 0', '0 2', 'n', '0 0', '0 0', '2 2', '0 0', '0 r', '0 0', '0 0', '0 0', '2 0', '0 0', '0 0',
  'M M', 'M', 'L 6', 'V 0', '0 0', '-', '0 r', '6 6', '8 0', '10 9', '10 d', '0 0', '2 0',
]
const registros: Registro[] = [...PASSADO, '0 8 n'].flatMap((linha, i) =>
  linha === '-' ? [] : linha.split(' ').map((k, j): Registro => ({ id: `f${i}-${j}`, dia: somar(COMECO[0]!, i), hora: HORAS[j]!, campos: EX[k]!, origem: j % 2 ? 'frase' : 'botões', ordem: i * 10 + j })),
)
// Uma correção já feita, para a história aparecer no dia 9 de julho.
registros.push({ id: 'c1', dia: '2026-07-09', hora: '11:05', campos: EX[2]!, origem: 'botões', corrige: 'f42-1', ordem: 500 })
registros.find((r) => r.id === 'f41-0')!.nota = 'Noite mal dormida.'

const linhas = COMECO.map((dia, i) => ({ id: `l${i}`, dia, desfeita: false, ordem: 600 + i }))
export const FICTICIO: Diario = {
  registros, linhas,
  fechamentos: ficha({ registros, linhas, fechamentos: [] }, HOJE_FICTICIO).filter((d) => d.dia < HOJE_FICTICIO && d.aberto).map((d, i) => {
    const papel: Papel = d.dia === '2026-07-08' ? { ...d.sugestao, codigo: '6PC x1' } : d.sugestao
    return { id: `e${i}`, dia: d.dia, papel, ficou: 'app', diferente: comparar(papel, d.sugestao), ordem: 1000 + i }
  }),
}
