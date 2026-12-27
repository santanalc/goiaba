// Tabela de códigos da ficha e as contas que saem dela.
// Conferida com a legenda oficial em dezembro de 2026: https://saintpaulvi.com/PDF/CrMS_App_Copyright.pdf
// Nenhuma instrutora revisou. Na dúvida, vale o lado mais fértil (instrução H da legenda).
// Textos resumidos para uso particular: publicar exige licença do Saint Paul VI Institute.
// Mudou uma conta ou um código? Mude a versão: ela fica gravada em cada registro.

export const TABELA = {
  versao: '2',
  sangramento: {
    H: 'fluxo intenso',
    M: 'fluxo moderado',
    L: 'fluxo leve',
    VL: 'fluxo muito leve',
    B: 'marrom ou preto',
  },
  seco: { '0': 'seco', '2': 'úmido', '2W': 'molhado', '4': 'brilhante' },
  muco: {
    '6': 'estica até 0,5 cm',
    '8': 'estica de 1 a 2 cm',
    '10': 'estica 2,5 cm ou mais',
    '10DL': 'úmido e lubrificante',
    '10SL': 'brilhante e lubrificante',
    '10WL': 'molhado e lubrificante',
  },
  textura: { G: 'grudento', P: 'pastoso' },
  cor: {
    B: 'marrom ou preto',
    C: 'branco turvo',
    'C/K': 'branco com transparente',
    K: 'transparente',
    R: 'vermelho',
    Y: 'amarelo',
  },
  lubrificante: { L: 'lubrificante' },
  vezes: { X1: 'uma vez', X2: 'duas vezes', X3: 'três vezes', AD: 'o dia todo' },
  outros: {
    AP: 'dor abdominal',
    RAP: 'dor do lado direito',
    LAP: 'dor do lado esquerdo',
    I: 'relação',
    AEM: 'autoexame da mama',
  },
}

const SINAIS = ['0', '2', '2W', '4', '6', '8', '10', '10DL', '10SL', '10WL'] // do menos ao mais fértil
const LETRAS = ['G', 'P', 'B', 'C', 'C/K', 'K', 'R', 'Y', 'L'] // ordem de escrita: textura, cor, L
const PESO = { seco: 0, 'não-ápice': 1, dúvida: 2, ápice: 3 }

type Tipo = keyof typeof PESO
export type Marca = 'P' | '1' | '2' | '3'
type Adesivo = 'vermelho' | 'bebê branco' | 'verde com bebê' | 'verde'

function lerSinal(parte: string) {
  const m = parte.match(/^(?:(10[DSW]L|2W|0|2|4)|(6|8|10)((?:C\/K|[BCGKLPRY])*))(X[123]|AD)?$/)
  if (!m) throw new Error(`Código fora da tabela: ${parte}`)
  const base = (m[1] ?? m[2])!
  const achadas: string[] = m[3]?.match(/C\/K|[A-Z]/g) ?? []
  const letras = LETRAS.filter((l) => achadas.includes(l))
  const semCor = m[2] !== undefined && !letras.some((l) => l in TABELA.cor)
  const tipo: Tipo =
    base in TABELA.seco ? 'seco'
    : base.startsWith('10') || letras.some((l) => ['K', 'C/K', 'L'].includes(l)) ? 'ápice'
    : semCor ? 'dúvida' // sem a cor, pode ser transparente
    : 'não-ápice'
  return { base, letras, vezes: m[4], semCor, tipo }
}

const separar = (texto: string) => texto.toUpperCase().replace(/\s+(?=(?:X\d+|AD)(?:\s|$))/g, '').split(/\s+/).filter(Boolean)

/** O papel pode trazer rabisco ou código que a tabela não tem. Cada parte assim vira '?', que nunca fecha como seco. */
export const tolerar = (texto: string) => separar(texto).map((p) => { try { ler(p); return p } catch { return '?' } }).join(' ')

/**
 * Lê o que foi anotado num dia ('VL 0AD', '10KL AD', '6Y x1 0AD') e fica com o sinal mais fértil.
 * '?' é uma observação pela metade: ela pode ser mais fértil que o resto, então o dia não fecha como seco.
 */
export function ler(texto: string) {
  const partes = separar(texto)
  const sangue = Object.keys(TABELA.sangramento).find((s) => partes.includes(s)) // a tabela vai do mais forte ao mais fraco
  const outros = partes.filter((p) => p in TABELA.outros)
  const lido = partes
    .filter((p) => p !== '?' && !(p in TABELA.sangramento) && !outros.includes(p))
    .map(lerSinal)
    .sort((a, b) => PESO[b.tipo] - PESO[a.tipo] || SINAIS.indexOf(b.base) - SINAIS.indexOf(a.base))
    .at(0)

  const metade = partes.includes('?') && lido?.tipo !== 'ápice'
  const sinal = metade && lido?.tipo === 'seco' ? undefined : lido

  const soFluxo = !metade && !sinal && (sangue === 'H' || sangue === 'M')
  const falta: string[] = []
  if (!sinal && !soFluxo) falta.push(sangue ? 'se havia muco' : 'o sinal do dia')
  if (metade && sinal) falta.push('uma observação pela metade')
  if (sinal?.semCor) falta.push('a cor do muco')
  if (sinal && !sinal.vezes) falta.push('quantas vezes')

  return {
    codigo: [
      sangue,
      sinal && sinal.base + sinal.letras.join(''),
      sinal?.vezes?.replace('X', 'x'),
      ...outros,
    ].filter(Boolean).join(' '),
    tipo: metade ? 'dúvida' as const : sinal?.tipo ?? (soFluxo ? null : 'dúvida'),
    vermelho: sangue !== undefined || !!sinal?.letras.some((l) => l === 'B' || l === 'R'),
    semRegistro: !sinal && !sangue,
    falta,
  }
}

/**
 * Adesivo e marca (P, 1, 2, 3) de dias seguidos. Dia sem registro entra como ''.
 * O P só aparece depois de três dias registrados sem muco tipo ápice.
 *
 * `linhas` são as posições em que ela começou uma linha nova por causa da menstruação. O sangramento que
 * começa ali e segue sem falhar é o fluxo; qualquer outro é incomum e abre contagem de 3 (D-6).
 *
 * `marcas` são as que ela copiou da ficha de papel. O papel pode saber de um dia que o app não conhece, então
 * a marca abre ou estica a contagem e nunca encurta a das regras.
 *
 * Fora daqui: adesivo amarelo (K), que o app nunca sugere, e ápice duplo (G).
 * ponytail: três dias de muco não-ápice abrem contagem em qualquer fase; a legenda pede só antes do ápice.
 * Erra para o lado mais fértil. Separar as fases se os 30 dias com o papel mostrarem diferença.
 */
export function fichar(dias: string[], linhas: number[] = [], marcas: (Marca | null)[] = []) {
  const lidos = dias.map(ler)
  const apice = lidos.map((d) => d.tipo === 'ápice' || d.tipo === 'dúvida')
  let desde = Infinity // dias desde o último muco que abre contagem
  let seguidos = 0 // dias seguidos de não-ápice fora da contagem
  let fluxo = false // sangramento que começou junto com a linha
  let doPapel = false // a contagem atual segue um número do papel: o dia que a abriu pode estar fora do app

  return lidos.map(({ codigo, tipo, vermelho, semRegistro, falta }, i) => {
    desde++
    seguidos = tipo === 'não-ápice' && (seguidos > 0 || desde > 3) ? seguidos + 1 : 0
    fluxo = vermelho && (fluxo || linhas.includes(i))
    const incomum = vermelho && !fluxo
    if (apice[i] || seguidos >= 3 || incomum || marcas[i] === 'P') { desde = 0; doPapel = false }
    const numero = Number(marcas[i] ?? NaN) // P também dá NaN
    if (numero < desde) { desde = numero; doPapel = true }
    const contando = desde >= 1 && desde <= 3

    const adesivo: Adesivo | null =
      vermelho ? 'vermelho'
      : semRegistro ? null
      : tipo !== 'seco' ? 'bebê branco'
      : contando ? 'verde com bebê'
      : 'verde'
    const marca: Marca | null =
      contando ? (String(desde) as Marca)
      : tipo === 'ápice' && [1, 2, 3].every((n) => apice[i + n] === false) ? 'P'
      : null
    /** posição do dia que abriu a contagem; null também quando só o papel sabe */
    const origem = contando && !doPapel ? i - desde : null
    return { codigo, adesivo, marca, falta, origem, incomum }
  })
}
