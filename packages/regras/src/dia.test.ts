import assert from 'node:assert/strict'
import { test } from 'node:test'
import { codificar, fecharDia, fichar, VAZIA, type Observacao } from './index.ts'

const muco: Observacao = { ...VAZIA, sensacao: 'úmida', muco: 'sim', estica_cm: 1, cor: 'branco com transparente', lubrificante: false }
const seca: Observacao = { ...VAZIA, sensacao: 'seca', muco: 'não', lubrificante: false }
const apice: Observacao = { ...muco, estica_cm: 3, cor: 'transparente', lubrificante: true }

test('campos viram código sem IA', () => {
  assert.equal(codificar(muco), '8C/K')
  assert.equal(codificar(apice), '10KL')
  assert.equal(codificar({ ...muco, textura: 'pastoso', cor: 'branco turvo' }), '8PC')
  assert.equal(codificar({ ...seca, sangue: 'VL', dor: 'RAP', relacao: true }), 'VL 0 RAP I')
})
test("'não sei' nunca vira seca", () => {
  assert.equal(codificar(VAZIA), '')
  assert.equal(codificar({ ...seca, muco: 'não sei' }), '')
  assert.equal(codificar({ ...seca, sensacao: 'não sei' }), '')
  assert.equal(codificar({ ...muco, estica_cm: null }), '')
  assert.equal(fecharDia([VAZIA]), '')
  assert.equal(fichar([fecharDia([])])[0]!.adesivo, null)
})
test('fecha o dia com o mais fértil, a contagem e o fluxo mais forte', () => {
  assert.equal(fecharDia([seca, muco, apice, apice]), '10KL x2')
  assert.equal(fecharDia([{ ...seca, sangue: 'VL' }, { ...VAZIA, sangue: 'M' }, { ...seca, dor: 'AP' }]), 'M 0 x2 AP')
  assert.equal(fecharDia([VAZIA, { ...VAZIA, sangue: 'H' }]), 'H')
})

test('observação pela metade nunca deixa o dia verde', () => {
  const adesivo = (...d: Observacao[]) => fichar([fecharDia(d)])[0]!.adesivo
  assert.equal(adesivo(seca), 'verde')
  for (const duvida of [
    { ...muco, estica_cm: null },            // tinha muco, não sabe quanto esticou
    { ...seca, lubrificante: null },         // não sabe se escorregou
    { ...seca, muco: 'não sei' as const },
    { ...seca, sensacao: 'não sei' as const },
  ]) {
    assert.equal(adesivo(duvida), null)
    assert.equal(adesivo(seca, duvida), null)
  }
  // muco visto continua branco, e a dúvida conta como o lado mais fértil
  const semSaber = { ...muco, cor: 'branco turvo' as const, lubrificante: null }
  assert.deepEqual(fichar([fecharDia([semSaber]), fecharDia([seca])]).map((d) => [d.codigo, d.adesivo, d.marca]),
    [['8C x1', 'bebê branco', null], ['0 x1', 'verde com bebê', '1']])
  // o que já é ápice não muda, e só dor ou "não olhei" não é observação pela metade
  assert.equal(fecharDia([apice, { ...muco, estica_cm: null }]).startsWith('10KL x1'), true)
  assert.equal(adesivo(seca, VAZIA, { ...VAZIA, dor: 'AP' }), 'verde')
})
test('a contagem diz de que dia veio', () =>
  assert.deepEqual(fichar(['10KL x1', '0 x1', '0 x1', '0 x1', '0 x1']).map((d) => d.origem), [null, 0, 0, 0, null]))
