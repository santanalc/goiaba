// Rodar: node regras.test.ts   (exemplos inventados, sem dados reais)
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fichar, ler, TABELA } from './regras.ts'

const resumo = (dias: string[], linhas?: number[]) =>
  fichar(dias, linhas).map((d) => `${d.adesivo ?? 'sem adesivo'}${d.marca ? ` ${d.marca}` : ''}`)

test('lê todos os códigos da tabela', () => {
  for (const base of [...Object.keys(TABELA.seco), '10DL', '10SL', '10WL'])
    assert.deepEqual(ler(`${base} AD`), { ...ler(`${base}AD`), codigo: `${base} AD`, falta: [] })
  for (const n of ['6', '8', '10'])
    for (const cor of Object.keys(TABELA.cor)) assert.deepEqual(ler(`${n}G${cor}L x2`).falta, [])
  assert.throws(() => ler('7C x1'), /fora da tabela/)
  assert.throws(() => ler('6C x4'), /fora da tabela/)
})

test('põe as letras na ordem da ficha', () => assert.equal(ler('10cg ad').codigo, '10GC AD'))

test('avisa o que falta em vez de completar sozinho', () => {
  assert.deepEqual(ler('6G x3').falta, ['a cor do muco'])
  assert.deepEqual(ler('L').falta, ['se havia muco'])
  assert.deepEqual(ler('4').falta, ['quantas vezes'])
  assert.deepEqual(ler('').falta, ['o sinal do dia'])
  assert.deepEqual(ler('H').falta, [])
})

test('vence o sinal mais fértil, mesmo visto uma vez só', () =>
  assert.equal(ler('0AD 6Y x1').codigo, '6Y x1'))

test('muco nunca fica verde', () => {
  for (const c of ['6G x1', '6C x1', '8PY x2', '10K AD', '10SL x1'])
    assert.equal(fichar([c])[0].adesivo, 'bebê branco')
  assert.equal(fichar(['6R x1'])[0].adesivo, 'vermelho')
})

test('Ápice e contagem 1-2-3', () => {
  assert.deepEqual(resumo(['0AD', '10KL AD', '6C x1', '0AD', '4AD', '0AD']), [
    'verde', 'bebê branco P', 'bebê branco 1', 'verde com bebê 2', 'verde com bebê 3', 'verde',
  ])
  // ainda não passaram três dias: sem P
  assert.deepEqual(resumo(['10KL AD', '0AD']), ['bebê branco', 'verde com bebê 1'])
  // o muco tipo ápice voltou: a contagem recomeça e o P muda de dia
  assert.deepEqual(resumo(['8K x1', '0AD', '8K x1', '0AD', '0AD', '0AD', '0AD']), [
    'bebê branco', 'verde com bebê 1', 'bebê branco P',
    'verde com bebê 1', 'verde com bebê 2', 'verde com bebê 3', 'verde',
  ])
})

test('três dias de muco não-ápice também abrem contagem', () => {
  assert.deepEqual(resumo(['6C x1', '6C x1', '0AD']), ['bebê branco', 'bebê branco', 'verde'])
  // a contagem só começa quando a sequência acaba
  assert.deepEqual(resumo(['6C x1', '6C x1', '6C x1', '6C x1', '0AD']), [
    'bebê branco', 'bebê branco', 'bebê branco', 'bebê branco', 'verde com bebê 1',
  ])
})

test('sangramento incomum conta mais 3; o da menstruação, não', () => {
  const dias = ['M', '0AD', '0AD', '0AD', '0AD']
  // ninguém disse que era menstruação: na dúvida, conta
  assert.deepEqual(resumo(dias), ['vermelho', 'verde com bebê 1', 'verde com bebê 2', 'verde com bebê 3', 'verde'])
  // ela começou a linha no primeiro dia do fluxo
  assert.deepEqual(resumo(dias, [0]), ['vermelho', 'verde', 'verde', 'verde', 'verde'])
  // o fluxo que segue é o mesmo; o que volta depois é incomum
  assert.deepEqual(resumo(['M', 'VL 0AD', '0AD', 'B 0AD', '0AD'], [0]), ['vermelho', 'vermelho', 'verde', 'vermelho', 'verde com bebê 1'])
  // um dia sem registro no meio corta a certeza
  assert.deepEqual(resumo(['M', '', 'L 0AD', '0AD'], [0]).at(-1), 'verde com bebê 1')
  // muco marrom ou vermelho também é sangramento
  assert.deepEqual(resumo(['6B x1', '0AD']), ['vermelho', 'verde com bebê 1'])
  assert.deepEqual(fichar(dias).map((d) => d.incomum), [true, false, false, false, false])
})
test('AD é o dia todo, como na legenda oficial', () => assert.equal(TABELA.vezes.AD, 'o dia todo'))

test('dia sem registro nunca vira seco e reabre a contagem', () =>
  assert.deepEqual(resumo(['0AD', '', '0AD', '0AD', '0AD', '0AD']), [
    'verde', 'sem adesivo', 'verde com bebê 1', 'verde com bebê 2', 'verde com bebê 3', 'verde',
  ]))

test('com dois sangramentos no mesmo texto vale o mais forte', () => assert.equal(ler('VL 0 x1 M 2 x1').codigo, 'M 2 x1'))

test('só dor ou relação anotada não é sinal: fica sem adesivo', () => {
  for (const c of ['AP', 'I']) {
    assert.equal(fichar([c])[0].adesivo, null)
    assert.deepEqual(ler(c).falta, ['o sinal do dia'])
  }
})
