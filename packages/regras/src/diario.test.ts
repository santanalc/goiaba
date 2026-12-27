// Rodar: bun test packages/regras
import { expect, test } from 'bun:test'
import { lerFrase } from '../../../apps/web/agent/lib/leitor-falso.ts'
import { consultar } from './consultas.ts'
import { anteriores, anulados, comecos, descrever, estranhar, fechoDe, fechosAntigos, ficha, porque, somar, traduzir, valendo, VAZIO, type Diario, type Fechamento, type Papel, semRelacao } from './diario.ts'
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

// ---------- linha importada da ficha de papel ----------
const PAPEL = (codigo: string, adesivo: Papel['adesivo'] = null, marca: Papel['marca'] = null): Papel => ({ codigo, adesivo, marca })
let n = 0
const importado = (dia: string, papel: Papel, ordem = 2000 + n): Fechamento => ({ id: `i${n++}`, dia, papel, ficou: 'importado', diferente: [], ordem })
const doPapel = (...dias: Papel[]): Diario => ({ ...VAZIO, fechamentos: dias.map((p, i) => importado(somar('2026-06-01', i), p)) })

test('dia importado mostra o papel e entra na contagem dos seguintes', () => {
  const d = doPapel(PAPEL('10KL x1', 'bebê branco', 'P'), PAPEL('0 AD', 'verde com bebê', '1'), PAPEL('0 AD', 'verde com bebê', '2'))
  expect(ficha(d, HOJE)[0]!.dia).toBe('2026-06-01')
  expect(dia(d, '2026-06-01')).toMatchObject({ codigo: '10KL x1', adesivo: 'bebê branco', marca: 'P', sinal: 'ápice', fechado: true, importado: true })
  const depois = { ...d, registros: [{ id: 'r', dia: '2026-06-04', hora: '08:00', campos: { ...VAZIA, sensacao: 'seca', muco: 'não', lubrificante: false } as Observacao, origem: 'botões' as const, ordem: 1 }] }
  expect(dia(depois, '2026-06-04').sugestao).toEqual({ codigo: '0 x1', adesivo: 'verde com bebê', marca: '3' })
  expect(porque(depois, dia(depois, '2026-06-04')).join(' ')).toContain('Ela conta desde 1 de junho, último dia de muco tipo ápice.')
})
test('código ilegível ou contraditório nunca vira seco', () => {
  for (const p of [PAPEL('0 rabisco', 'verde'), PAPEL('0 AD', 'bebê branco'), PAPEL('VL 0 AD', 'bebê branco'), PAPEL('0 AD', 'vermelho'), PAPEL('0 AD', 'amarelo'), PAPEL('', 'verde')]) {
    const d = dia(doPapel(p), '2026-06-01')
    expect([d.codigo, d.adesivo]).toEqual([p.codigo, p.adesivo]) // na ficha fica o que está no papel
    expect(d.sinal).not.toBe('seco')
    expect(dia(doPapel(p, PAPEL('0 AD', 'verde')), '2026-06-02').sugestao.marca).toBe('1') // e abre contagem
    expect(consultar({ sobre: 'quantos dias', assunto: 'seco', ultimos: null }, doPapel(p), HOJE).dias).toEqual([])
  }
})
test('corrigir o importado guarda o antigo; em branco ele sai e o dia volta a ser sem registro', () => {
  const d = doPapel(PAPEL('0 AD', 'verde'))
  const corrigido = { ...d, fechamentos: [...d.fechamentos, importado('2026-06-01', PAPEL('6C x1', 'bebê branco'), 9000)] }
  expect(dia(corrigido, '2026-06-01').codigo).toBe('6C x1')
  expect(fechosAntigos(corrigido, '2026-06-01').map((f) => f.papel.codigo)).toEqual(['0 AD'])
  const tirado = { ...corrigido, fechamentos: [...corrigido.fechamentos, importado('2026-06-01', PAPEL(''), 9001)] }
  expect(ficha(tirado, HOJE).map((x) => x.dia)).toEqual([HOJE])
  const comLinha = { ...tirado, linhas: [linha('2026-06-01', 1)] }
  expect(dia(comLinha, '2026-06-01')).toMatchObject({ fechado: false, aberto: false, adesivo: null, sinal: null })
})
test('observação num dia importado soma ao papel: vale o mais fértil dos dois', () => {
  const seca = { ...VAZIA, sensacao: 'seca', muco: 'não', lubrificante: false } as Observacao
  const d = { ...doPapel(PAPEL('L 10K x1', 'vermelho')), registros: [{ id: 'r', dia: '2026-06-01', hora: null, campos: { ...seca, sangue: 'VL' as const }, origem: 'botões' as const, ordem: 9000 }] }
  expect(dia(d, '2026-06-01')).toMatchObject({ aberto: true, codigo: '', sugestao: { codigo: 'L 10K x1', adesivo: 'vermelho' } })
})
test('consultas contam o papel, e o que o código não diz fica fora da conta', () => {
  const d = doPapel(PAPEL('M', 'vermelho'), PAPEL('0 AD', 'verde'), PAPEL('6C x2 I', 'bebê branco'), PAPEL('?', 'verde'))
  expect(consultar({ sobre: 'última vez', assunto: 'muco' }, d, HOJE).dias).toEqual(['2026-06-03'])
  expect(consultar({ sobre: 'um dia', quando: { dia: 3, mes: 6 } }, d, HOJE).linhas[0]).toStartWith('Na ficha de papel estava 6C x2 I')
  const r = consultar({ sobre: 'quantos dias', assunto: 'muco', ultimos: 44 }, d, HOJE)
  expect(r.dias).toEqual(['2026-06-03'])
  expect(r.linhas[0]).toContain('2 dias sem essa resposta') // o M sozinho e o ilegível
})
test('estranhar aponta engano de cópia sem dizer o que as regras dariam', () => {
  for (const p of [PAPEL(''), PAPEL('0 AD', 'verde'), PAPEL('0AD', 'verde com bebê', '1'), PAPEL('VL 0AD', 'vermelho'), PAPEL('6PC x1', 'bebê branco'), PAPEL('6c x1', 'amarelo')]) expect(estranhar(p)).toBeNull()
  for (const p of [PAPEL('0 AD'), PAPEL('', 'verde'), PAPEL('O AD', 'verde'), PAPEL('0 AD', 'bebê branco'), PAPEL('10KL x1', 'verde'), PAPEL('L 0 x1', 'verde'), PAPEL('0 x1', 'vermelho'), PAPEL('I', 'verde'), PAPEL('0 AD', 'amarelo'), PAPEL('0 AD', 'verde com bebê'), PAPEL('6C x1', 'bebê branco', 'P')]) expect(estranhar(p)).toBeTruthy()
})

const SECA: Observacao = { ...VAZIA, sensacao: 'seca', muco: 'não', lubrificante: false }
const anotada = (dia: string, campos: Observacao, ordem = 9000, mais = {}): Diario['registros'][number] => ({ id: `r${ordem}`, dia, hora: '08:00', campos, origem: 'botões', ordem, ...mais })
const comObs = (d: Diario, ...registros: Diario['registros']): Diario => ({ ...d, registros })
test('a contagem do papel continua no app mesmo sem o dia que a abriu', () => {
  const segue = (dias: number, ...p: Papel[]) => dia(comObs(doPapel(...p), anotada(somar('2026-06-01', dias), SECA)), somar('2026-06-01', dias)).sugestao
  expect(segue(2, PAPEL('0 AD', 'verde com bebê', '1'), PAPEL('0 AD', 'verde com bebê', '2'))).toMatchObject({ adesivo: 'verde com bebê', marca: '3' })
  expect(segue(1, PAPEL('6C x1', 'bebê branco', 'P'))).toMatchObject({ adesivo: 'verde com bebê', marca: '1' })
  expect(segue(1, PAPEL('0 AD', 'verde com bebê'))).toMatchObject({ adesivo: 'verde com bebê', marca: '2' })
  // o número do papel não encurta o que as regras contam
  expect(segue(2, PAPEL('10KL x1', 'bebê branco', 'P'), PAPEL('0 AD', 'verde com bebê', '3'))).toMatchObject({ marca: '2' })
  const d = comObs(doPapel(PAPEL('0 AD', 'verde com bebê', '2')), anotada('2026-06-02', SECA))
  expect(porque(d, dia(d, '2026-06-02')).join(' ')).toContain('É o dia 3 da contagem de 3. Ela segue o número que estava na ficha de papel.')
})
test('adesivo sem código não deixa a observação seca fechar como seca', () => {
  for (const p of [PAPEL('', 'bebê branco'), PAPEL('I', 'vermelho'), PAPEL('AP', 'amarelo')])
    expect(dia(comObs(doPapel(p), anotada('2026-06-01', SECA)), '2026-06-01').sugestao.adesivo).toBeNull()
})
test('anotar por cima do papel não apaga o que ele diz', () => {
  const d = comObs(doPapel(PAPEL('10KL AD', 'bebê branco', 'P')), anotada('2026-06-01', SECA))
  for (const assunto of ['muco', 'escorregou'] as const) expect(consultar({ sobre: 'última vez', assunto }, d, HOJE).dias).toEqual(['2026-06-01'])
  expect(consultar({ sobre: 'um dia', quando: { dia: 1, mes: 6 } }, d, HOJE).linhas).toEqual(['08:00: seca, sem muco.', expect.stringContaining('Na ficha de papel estava 10KL AD'), 'O dia ainda está aberto.'])
  const duvida = comObs(doPapel(PAPEL('0 AD', 'vermelho')), anotada('2026-06-01', SECA))
  for (const assunto of ['muco', 'sangramento'] as const) expect(consultar({ sobre: 'quantos dias', assunto, ultimos: 44 }, duvida, HOJE).linhas[0]).toContain('1 dia sem essa resposta')
})
test('anular a observação devolve o dia ao papel, mesmo depois de fechado', () => {
  const r = anotada('2026-06-01', SECA), anulada = anotada('2026-06-01', SECA, 9002, { corrige: r.id, anulado: true })
  const d = comObs(doPapel(PAPEL('10KL AD', 'bebê branco', 'P')), r, anulada)
  const fechado: Diario = { ...d, fechamentos: [...d.fechamentos, { id: 'f', dia: '2026-06-01', papel: PAPEL('10KL AD', 'bebê branco'), ficou: 'app', diferente: [], ordem: 9001 }] }
  for (const x of [d, fechado]) expect(dia(x, '2026-06-01')).toMatchObject({ codigo: '10KL AD', marca: 'P', importado: true, fechado: true })
})
test('corrigir o papel de um dia com observação deixa o dia aberto e conta os dois', () => {
  const d = comObs(doPapel(PAPEL('0 AD', 'verde')), anotada('2026-06-01', SECA))
  const corrigido = { ...d, fechamentos: [...d.fechamentos, importado('2026-06-01', PAPEL('8C x1', 'bebê branco'), 9500)] }
  expect(dia(corrigido, '2026-06-01')).toMatchObject({ aberto: true, codigo: '', sugestao: { codigo: '8C x1' } })
})
test('o código do PDF sai sem relação, escrita como for', () => {
  for (const c of ['0 AD I', '0 AD i', '0 AD\tI']) expect(semRelacao(c)).toBe('0 AD')
  expect(semRelacao('0AD/I')).toBe('?')
  expect(semRelacao('VL 10KL x2 LAP I')).toBe('VL 10KL x2 LAP')
})
// Nenhuma combinação de código, adesivo e marca pode sair menos fértil do que o papel, nem quando ela anota "seca" por cima ou no dia seguinte.
test('o papel nunca perde para as regras: todas as combinações', () => {
  for (const codigo of ['', '0 AD', '2 x1', '6C x1', '10KL AD', 'M', 'VL 0 AD', 'VL', 'I', 'AP', '0 I', '?', 'xx'])
    for (const adesivo of ['vermelho', 'bebê branco', 'verde com bebê', 'verde', 'amarelo', null] as const)
      for (const marca of ['P', '1', '2', '3', null] as const) {
        const p = PAPEL(codigo, adesivo, marca), onde = `${codigo}|${adesivo}|${marca}`
        const d = comObs(doPapel(p), anotada('2026-06-02', SECA)), porCima = comObs(doPapel(p), anotada('2026-06-01', SECA))
        const seguinte = dia(d, '2026-06-02').sugestao
        const fertil = adesivo === 'bebê branco' || adesivo === 'vermelho' || adesivo === 'amarelo'
        if (fertil) {
          expect([onde, dia(d, '2026-06-01').sinal]).not.toEqual([onde, 'seco'])
          expect([onde, dia(porCima, '2026-06-01').sugestao.adesivo]).not.toEqual([onde, 'verde'])
          expect([onde, consultar({ sobre: 'quantos dias', assunto: 'seco', ultimos: 44 }, d, HOJE).dias.includes('2026-06-01')]).toEqual([onde, false])
        }
        if (marca === 'P' || marca === '1' || marca === '2' || adesivo === 'verde com bebê' && marca !== '3') expect([onde, seguinte.adesivo]).toEqual([onde, 'verde com bebê'])
      }
})
