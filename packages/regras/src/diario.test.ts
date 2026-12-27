// Rodar: bun test packages/regras
import { expect, test } from 'bun:test'
import { lerFrase } from '../../../apps/web/agent/lib/leitor-falso.ts'
import { anteriores, anulados, comecos, descrever, fechoDe, fechosAntigos, ficha, porque, somar, traduzir, valendo, VAZIO, type Diario } from './diario.ts'
import { VAZIA, type Observacao } from './dia.ts'
import { FICTICIO as INICIAL, HOJE_FICTICIO as HOJE } from './ficticio.ts'

const dia = (d: Diario, data: string) => ficha(d, HOJE).find((x) => x.dia === data)!
const linha = (dia: string, ordem: number, desfeita = false) => ({ id: `${ordem}`, dia, ordem, desfeita })

test('dia sem registro fica sem adesivo, no anel e na ficha', () => {
  const d = dia(INICIAL, '2026-07-06')
  expect([d.adesivo, d.sinal, d.fechado]).toEqual([null, null, false])
})
test('corrigir guarda o antigo e só o novo vale; duas correções não contam em dobro', () => {
  const alvo = valendo(INICIAL, HOJE)[0]!
  const a = { ...alvo, id: 'a', corrige: alvo.id }
  const b = { ...alvo, id: 'b', corrige: 'a' }
  const depois = { ...INICIAL, registros: [...INICIAL.registros, a, b] }
  expect(valendo(depois, HOJE).map((r) => r.id)).toContain('b')
  expect(valendo(depois, HOJE)).toHaveLength(valendo(INICIAL, HOJE).length)
  expect(depois.registros).toContain(alvo)
})
test('observação que chega depois reabre o dia e esconde código, adesivo e sinal; o fechamento antigo fica', () => {
  const alvo = valendo(INICIAL, '2026-07-08')[0]!
  const reaberto = { ...INICIAL, registros: [...INICIAL.registros, { ...alvo, id: 'n', corrige: alvo.id, ordem: 5000 }] }
  const d = dia(reaberto, '2026-07-08')
  expect([d.codigo, d.adesivo, d.marca, d.sinal, d.aberto]).toEqual(['', null, null, 'aberto', true])
  expect(d.sugestao.codigo).toBe('6PC x2')
  expect(fechosAntigos(reaberto, '2026-07-08')[0]!.diferente).toEqual(['código'])
  // fechar de novo vale, e o primeiro continua no histórico
  const fecho = { ...fechoDe(INICIAL, '2026-07-08')!, id: 'de-novo', ordem: 5001 }
  const fechado = { ...reaberto, fechamentos: [...reaberto.fechamentos, fecho] }
  expect(fechoDe(fechado, '2026-07-08')).toBe(fecho)
  expect(fechosAntigos(fechado, '2026-07-08')).toHaveLength(1)
})
test('a linha começa onde ela marcou, vira sozinha em 35 dias e pode ser desfeita', () => {
  expect(ficha(VAZIO, HOJE).map((d) => [d.dia, d.n])).toEqual([[HOJE, 1]])
  // no primeiro uso, ela diz em que dia da linha do papel está
  expect(ficha({ ...VAZIO, linhas: [linha(somar(HOJE, -13), 1)] }, HOJE).at(-1)).toMatchObject({ n: 14, linha: 0 })
  expect(ficha({ ...VAZIO, linhas: [linha(somar(HOJE, -35), 1)] }, HOJE).at(-1)).toMatchObject({ n: 1, linha: 1 })
  const desfeita = { ...INICIAL, linhas: [...INICIAL.linhas, linha('2026-07-01', 900, true)] }
  expect(comecos(desfeita)).toEqual(['2026-05-28'])
  expect(comecos({ ...desfeita, linhas: [...desfeita.linhas, linha('2026-07-01', 901)] })).toEqual(['2026-05-28', '2026-07-01'])
})
test('sangramento sem linha nova conta mais 3 e o motivo explica', () => {
  const semLinha = { ...INICIAL, linhas: INICIAL.linhas.slice(0, 1) }
  expect(dia(semLinha, '2026-07-05').sugestao).toMatchObject({ adesivo: 'verde com bebê', marca: '1' })
  expect(porque(semLinha, dia(semLinha, '2026-07-05')).join(' ')).toContain('4 de julho, dia de sangramento incomum')
  expect(porque(semLinha, dia(semLinha, '2026-07-01')).join(' ')).toContain('incomum')
  expect(dia(INICIAL, '2026-07-05').sugestao).toMatchObject({ adesivo: 'verde', marca: null })
})
test('observação sem hora fica por último e o motivo não inventa hora', () => {
  const alvo = valendo(INICIAL, HOJE)[0]!
  const d: Diario = { ...VAZIO, registros: [{ ...alvo, id: 's', hora: null, campos: { ...alvo.campos, lubrificante: null }, ordem: 1 }, { ...alvo, ordem: 2 }] }
  expect(valendo(d, HOJE).map((r) => r.hora)).toEqual(['07:20', null])
  expect(porque(d, dia(d, HOJE)).join(' ')).toContain('Numa observação sem hora faltou dizer se escorregou')
})
test('desfazer uma anulação cria outro registro e guarda os dois passos', () => {
  const alvo = valendo(INICIAL, HOJE)[0]!
  const anulado = { ...alvo, id: 'x1', corrige: alvo.id, anulado: true }
  const semEla: Diario = { ...INICIAL, registros: [...INICIAL.registros, anulado] }
  expect(valendo(semEla, HOJE).length).toBe(2)
  expect(anulados(semEla, HOJE).length).toBe(1)
  const volta: Diario = { ...semEla, registros: [...semEla.registros, { ...alvo, id: 'x2', corrige: 'x1' }] }
  expect(valendo(volta, HOJE).map((r) => r.id)).toContain('x2')
  expect(valendo(volta, HOJE).length).toBe(3)
  expect(anulados(volta, HOJE)).toEqual([])
  expect(anteriores(volta, volta.registros.at(-1)!).map((r) => r.id)).toEqual(['x1', alvo.id])
})
test('o motivo diz de onde vem a contagem e o que faltou responder', () => {
  expect(porque(INICIAL, dia(INICIAL, '2026-07-12')).join(' ')).toContain('desde 11 de julho, último dia de muco tipo ápice')
  expect(porque(INICIAL, dia(INICIAL, '2026-07-07')).join(' ')).toContain('6 de julho, que ficou sem registro')
  const alvo = valendo(INICIAL, HOJE)[0]!
  const so = { ...VAZIO, registros: [{ ...alvo, campos: { ...alvo.campos, lubrificante: null } }] }
  expect(dia(so, HOJE).sugestao.adesivo).toBeNull()
  expect(porque(so, dia(so, HOJE)).join(' ')).toContain('Às 07:20 faltou dizer se escorregou')
  expect(descrever(so.registros[0]!.campos)).toBe('Seca, sem muco, não sei se escorregou')
})
test('frase vira campos; o que não foi dito fica não sei', () => {
  expect(lerFrase('estava úmida, muco branco que esticou 1 cm')).toMatchObject({ sensacao: 'úmida', muco: 'sim', cor: 'branco turvo', estica_cm: 1, lubrificante: null })
  expect(lerFrase('Estava seca')).toMatchObject({ sensacao: 'seca', muco: 'não sei' })
  expect(descrever(lerFrase('não consegui olhar')!)).toBe('Não olhei')
  expect(lerFrase('bom dia')).toBeNull()
})
test('códigos em palavras', () => {
  expect(traduzir('8PC x1')).toBe('Muco que estica de 1 a 2 cm, pastoso, branco turvo, uma vez')
  expect(traduzir('10DL x2')).toBe('Úmido e lubrificante, duas vezes')
  expect(traduzir('')).toBe('Sem registro')
})
test('nenhum texto gerado usa palavra proibida', () => {
  const textos = ficha(INICIAL, HOJE).flatMap((d) => [...porque(INICIAL, d), traduzir(d.codigo)]).join(' ')
  expect(textos).not.toMatch(/segur[oa]|inf[ée]rtil|hoje pode/i)
  expect(somar('2026-06-30', 1)).toBe('2026-07-01')
})

test('a explicação aponta a observação que venceu, não uma cujo código cabe dentro do dela', () => {
  const o = (x: Partial<Observacao>): Observacao => ({ ...VAZIA, sensacao: 'seca', lubrificante: false, muco: 'não', ...x })
  const d = (...campos: Observacao[]): Diario => ({ ...VAZIO, registros: campos.map((c, i) => ({ id: `${i}`, dia: HOJE, hora: `1${i}:00`, criado: '', campos: c })) as Diario['registros'] })
  const texto = (x: Diario) => porque(x, dia(x, HOJE)).join(' ')
  // '0' cabe em '10WL'
  expect(texto(d(o({}), o({ sensacao: 'molhada', lubrificante: true })))).toContain('fértil do dia foi às 11:00: molhada')
  // dor anotada sem olhar não é sinal
  expect(texto(d({ ...VAZIA, dor: 'AP' }, o({ sensacao: 'úmida' })))).toContain('fértil do dia foi às 11:00: úmida')
})
