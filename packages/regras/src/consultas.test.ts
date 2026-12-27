// Rodar: bun test packages/regras
import { expect, test } from 'bun:test'
import { acharDia, ASSUNTOS, consultar, type Consulta } from './consultas.ts'
import { VAZIA, type Observacao } from './dia.ts'
import { ficha, somar, VAZIO, type Diario } from './diario.ts'
import { DUVIDAS } from './duvidas.ts'
import { FICTICIO, HOJE_FICTICIO as HOJE } from './ficticio.ts'

const pedir = (c: Consulta, d: Diario = FICTICIO) => consultar(c, d, HOJE)
const SECA: Observacao = { ...VAZIA, sensacao: 'seca', muco: 'não', lubrificante: false }
/** Um diário com uma observação por dia, contando de trás para a frente a partir de hoje. */
const comDias = (...dias: (Partial<Observacao> | null)[]): Diario => ({
  ...VAZIO,
  registros: dias.flatMap((o, i) => (o ? [{ id: `r${i}`, dia: somar(HOJE, -i), hora: '08:00', campos: { ...SECA, ...o }, origem: 'botões' as const, ordem: 100 - i }] : [])),
})
const fechar = (d: Diario, ...datas: string[]): Diario => ({
  ...d, fechamentos: datas.map((dia, i) => ({ id: `f${i}`, dia, ficou: 'app', diferente: [], ordem: 900 + i, papel: ficha(d, HOJE).find((x) => x.dia === dia)!.sugestao })),
})

test('a data que ela diz vira o dia mais recente que já passou', () => {
  expect(acharDia({ dias_atras: 1 }, '2026-07-01')).toBe('2026-06-30')
  expect(acharDia({ dia: 14, mes: null }, '2026-07-14')).toBe('2026-07-14')
  expect(acharDia({ dia: 30, mes: null }, '2026-07-14')).toBe('2026-06-30')
  expect(acharDia({ dia: 25, mes: 12 }, '2026-07-14')).toBe('2025-12-25')
  expect(acharDia({ dia: 31, mes: 2 }, '2026-07-14')).toBeNull()
})
test('dia fechado mostra as observações e o código; dia sem registro não vira seco', () => {
  const fechado = pedir({ sobre: 'um dia', quando: { dia: 10, mes: 7 } })
  expect(fechado.titulo).toBe('Sexta-feira, 10 de julho.')
  expect(fechado.linhas.at(-1)).toStartWith('Você fechou com 10KL')
  expect(fechado.dias).toEqual(['2026-07-10'])
  expect(pedir({ sobre: 'um dia', quando: { dia: 6, mes: 7 } }).linhas).toEqual(['Ficou sem registro. Isso não quer dizer que foi seco.'])
  expect(pedir({ sobre: 'um dia', quando: { dia: 1, mes: 1 } })).toMatchObject({ linhas: ['É de antes do começo do diário.'], dias: [] })
})
test('dia aberto conta o que ela disse, mas não entrega código nem adesivo', () => {
  const d = comDias({}, { muco: 'sim', estica_cm: 1, cor: 'branco turvo' })
  expect(pedir({ sobre: 'um dia', quando: { dias_atras: 1 } }, d).linhas).toEqual(['08:00: seca, muco branco turvo, estica de 1 a 2 cm.', 'O dia ainda está aberto.'])
  expect(pedir({ sobre: 'última vez', assunto: 'seco' }, d)).toMatchObject({ titulo: 'Não achei nenhum dia fechado como seco no diário.', linhas: ['Não dá para saber de 2 dias ainda abertos.'], dias: [] })
})
test('não saber nunca conta como não: a resposta diz quantos dias ficaram de fora', () => {
  // hoje sem muco, ontem não sabe, anteontem sem registro, antes disso com muco
  const d = comDias({}, { muco: 'não sei' }, null, { muco: 'sim', estica_cm: 1 })
  expect(pedir({ sobre: 'quantos dias', assunto: 'muco', ultimos: 7 }, d)).toEqual({
    titulo: '1 dia com muco nos últimos 4 dias.', linhas: ['Fora da conta: 1 dia sem registro e 1 dia sem essa resposta.', 'O dia de hoje ainda está aberto.'], dias: [somar(HOJE, -3)],
  })
  expect(pedir({ sobre: 'última vez', assunto: 'muco' }, d).linhas).toEqual(['Depois dele, não dá para saber de 1 dia sem registro e 1 dia sem essa resposta.', 'O dia de hoje ainda está aberto.'])
  // uma ida que não respondeu não apaga a outra que disse sim
  const duas = { ...d, registros: [...d.registros, { ...d.registros[1]!, id: 'x', hora: '09:00', campos: { ...SECA, muco: 'sim' as const } }] }
  expect(pedir({ sobre: 'última vez', assunto: 'muco' }, duas).dias).toEqual([somar(HOJE, -1)])
})
test('seco só conta dia fechado, e o papel vale mais que a sugestão', () => {
  const ontem = somar(HOJE, -1), antes = somar(HOJE, -2)
  const d = fechar(comDias({}, {}, {}), ontem, antes)
  expect(pedir({ sobre: 'quantos dias', assunto: 'seco', ultimos: null }, d)).toEqual({ titulo: '2 dias fechados como secos desde 12 de julho, começo do diário.', linhas: ['Fora da conta: 1 dia ainda aberto.'], dias: [antes, ontem] })
  const papel = (codigo: string) => ({ ...d, fechamentos: d.fechamentos.map((f) => (f.dia === ontem ? { ...f, ficou: 'papel' as const, papel: { codigo, adesivo: null, marca: null } } : f)) })
  expect(pedir({ sobre: 'última vez', assunto: 'seco' }, papel('8C x1')).dias).toEqual([antes])
  expect(pedir({ sobre: 'última vez', assunto: 'seco' }, papel('rabisco')).linhas).toEqual(['Depois dele, não dá para saber de 1 dia ainda aberto e 1 dia sem essa resposta.'])
  expect(pedir({ sobre: 'última vez', assunto: 'seco' }, papel('VL 0AD')).dias).toEqual([antes])
})
test('o código que ela copiou do papel vale mesmo quando as observações dizem outra coisa', () => {
  const ontem = somar(HOJE, -1)
  const com = (codigo: string) => { const d = fechar(comDias({}, {}), ontem); return { ...d, fechamentos: [{ ...d.fechamentos[0]!, ficou: 'papel' as const, papel: { codigo, adesivo: null, marca: null } }] } }
  const achou = (codigo: string, assunto: (typeof ASSUNTOS)[number]) => pedir({ sobre: 'última vez', assunto }, com(codigo)).dias.length === 1
  expect([achou('10KL x2', 'muco'), achou('10KL x2', 'escorregou'), achou('VL 0AD', 'sangramento'), achou('0AD LAP I', 'dor'), achou('0AD I', 'relação')]).toEqual([true, true, true, true, true])
  // 10DL escorrega sem muco, e o L de fluxo leve não é o L de lubrificante
  expect([achou('10DL x1', 'muco'), achou('10DL x1', 'escorregou'), achou('L 0AD', 'escorregou'), achou('0AD', 'sangramento')]).toEqual([false, true, false, false])
})
test('“não olhei” não responde nada, nem sobre sangue, dor ou relação', () => {
  const d = comDias(VAZIA, VAZIA)
  for (const assunto of ['muco', 'escorregou', 'sangramento', 'dor', 'relação'] as const) expect(pedir({ sobre: 'última vez', assunto }, d).linhas[0]).toBe('Não dá para saber de 2 dias sem essa resposta.')
})
test('dia que escorregou sem muco aparece na resposta sobre muco', () => {
  const d = comDias({}, { lubrificante: true, sensacao: 'úmida' }, { muco: 'sim', estica_cm: 1 })
  expect(pedir({ sobre: 'última vez', assunto: 'muco' }, d).linhas[0]).toBe('Em 1 dia escorregou sem muco no papel, e isso também é do tipo ápice.')
})
test('ápice de poucos dias atrás ainda não dá para saber', () => {
  const d = comDias({}, { muco: 'sim', estica_cm: 4, cor: 'transparente' }, {})
  expect(pedir({ sobre: 'última vez', assunto: 'ápice' }, fechar(d, HOJE, somar(HOJE, -1), somar(HOJE, -2)))).toMatchObject({ dias: [], linhas: ['Não dá para saber de 1 dia recente demais.'] })
})
test('sangramento avisa que não é só menstruação e diz o começo marcado', () => {
  expect(pedir({ sobre: 'última vez', assunto: 'sangramento' }).linhas).toContain('Conta qualquer sangramento, não só menstruação. A última linha que você marcou começou em 1 de julho.')
})
test('a virada dos 35 dias não zera a conta, e data de outro ano mostra o ano', () => {
  const d = comDias(...Array.from({ length: 40 }, (_, i) => (i > 30 ? { muco: 'sim' as const, estica_cm: 1 } : {})))
  expect(pedir({ sobre: 'quantos dias', assunto: 'muco', ultimos: null }, d).titulo).toBe('9 dias com muco desde 5 de junho, começo do diário.')
  expect(pedir({ sobre: 'dia da linha' }, d)).toMatchObject({ titulo: 'Hoje é o dia 5 da linha.', linhas: ['Ela começou em 10 de julho.', 'A ficha passa sozinha para outra linha a cada 35 dias.', 'Você ainda não marcou o começo de nenhuma linha.'] })
  expect(pedir({ sobre: 'um dia', quando: { dia: 25, mes: 12 } }).titulo).toBe('Quinta-feira, 25 de dezembro de 2025.')
})
test('linha, dias abertos e dias sem registro', () => {
  expect(pedir({ sobre: 'dia da linha' })).toEqual({ titulo: 'Hoje é o dia 14 da linha.', linhas: ['Ela começou em 1 de julho.'], dias: ['2026-07-01'] })
  expect(pedir({ sobre: 'dias abertos' }).titulo).toBe('Nenhum dia anterior está aberto.')
  expect(pedir({ sobre: 'dias abertos' }, comDias({}, {}, null, {})).dias).toEqual([somar(HOJE, -3), somar(HOJE, -1)])
  expect(pedir({ sobre: 'quantos dias', assunto: 'sem registro', ultimos: null }).dias).toEqual(['2026-07-06'])
})
test('diário vazio responde tudo sem quebrar', () => {
  for (const assunto of ASSUNTOS) {
    expect(pedir({ sobre: 'última vez', assunto }, VAZIO).dias).toEqual([])
    expect(pedir({ sobre: 'quantos dias', assunto, ultimos: null }, VAZIO).dias).toEqual([])
  }
  expect(pedir({ sobre: 'um dia', quando: { dias_atras: 0 } }, VAZIO).linhas).toEqual(['Ainda não há nada anotado hoje.'])
})
test('nenhuma resposta libera ou promete nada', () => {
  const consultas: Consulta[] = [
    { sobre: 'dia da linha' }, { sobre: 'dias abertos' }, ...Array.from({ length: 48 }, (_, i): Consulta => ({ sobre: 'um dia', quando: { dias_atras: i } })),
    ...ASSUNTOS.flatMap((assunto): Consulta[] => [{ sobre: 'última vez', assunto }, { sobre: 'quantos dias', assunto, ultimos: null }, { sobre: 'quantos dias', assunto, ultimos: 40 }]),
  ]
  const textos = [...consultas.flatMap((c) => { const r = pedir(c); return [r.titulo, ...r.linhas] }), ...Object.values(DUVIDAS).flatMap((d) => [d.pergunta, ...d.resposta])]
  for (const t of textos) expect(t).not.toMatch(/segur[oa]|inf[ée]rtil|liberad|pode ter|hoje pode|sem risco|exclusiva/i)
})
test('toda dúvida tem resposta e fonte que abre em https', () => {
  for (const d of Object.values(DUVIDAS)) {
    expect(d.resposta.length).toBeGreaterThan(0)
    expect(d.fontes.length).toBeGreaterThan(0)
    for (const f of d.fontes) expect(new URL(f.url).protocol).toBe('https:')
  }
})
