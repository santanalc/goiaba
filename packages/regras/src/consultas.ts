import type { Observacao } from './dia.ts'
import { codigoImportado, comecos, contradiz, descrever, diaMes, ficha, importadoDe, longa, naoOlhou, somar, traduzir, valendo, type DiaFicha, type Diario } from './diario.ts'
import { ler } from './regras.ts'

// Perguntas sobre o diário. O agente só escolhe a pergunta; a resposta sai daqui, dos registros dela.
export const ASSUNTOS = ['seco', 'muco', 'escorregou', 'sangramento', 'dor', 'relação', 'ápice', 'sem registro'] as const
export type Assunto = (typeof ASSUNTOS)[number]
/** `mes` null = o mais recente que já passou */
export type Quando = { dias_atras: number } | { dia: number; mes: number | null }
export type Consulta =
  | { sobre: 'um dia'; quando: Quando }
  | { sobre: 'última vez'; assunto: Assunto }
  /** `ultimos` null = desde o último começo que ela marcou */
  | { sobre: 'quantos dias'; assunto: Assunto; ultimos: number | null }
  | { sobre: 'dia da linha' }
  | { sobre: 'dias abertos' }
export type Resposta = { titulo: string; linhas: string[]; /** dias citados, do mais antigo ao mais novo */ dias: string[] }

type Olhar = (d: DiaFicha, diario: Diario, hoje: string) => boolean | null
/** Uma ida ou o código fechado que diz sim basta. Para dizer não, todas as idas precisam ter respondido. */
const nasObservacoes = (ver: (c: Observacao) => boolean | null, noCodigo: RegExp): Olhar => (d, diario) => {
  const vistas = valendo(diario, d.dia).map((r) => (naoOlhou(r.campos) ? null : ver(r.campos)))
  const papel = importadoDe(diario, d.dia) // continua contando quando ela anota por cima
  if (vistas.includes(true) || `${d.codigo} ${papel?.codigo ?? ''}`.toUpperCase().split(/\s+/).some((p) => noCodigo.test(p))) return true
  if (papel) { // só um código inteiro, com o sinal do dia, serve para dizer não
    const { tipo } = ler(codigoImportado(papel))
    vistas.push(tipo && tipo !== 'dúvida' && !contradiz(papel) ? false : null)
  }
  return !vistas.length || vistas.includes(null) ? null : false
}

function lerFechado(d: DiaFicha) {
  try { return ler(d.importado ? codigoImportado(d) : d.codigo) } catch { return null } // o código do papel pode estar fora da tabela
}
/** Só dia fechado responde: antes disso o app não mostra a sugestão. */
const secou: Olhar = (d) => {
  const lido = d.fechado ? lerFechado(d) : null
  return !lido || lido.semRegistro || lido.tipo === 'dúvida' ? null : lido.tipo === 'seco' && !lido.vermelho
}
/** O P só aparece três dias depois. Até lá, um dia que pode ser ápice é "não dá para saber". */
const temP: Olhar = (d, _, hoje) => {
  if (!d.fechado) return null
  if (d.marca === 'P') return true
  const tipo = lerFechado(d)?.tipo
  return d.dia >= somar(hoje, -3) && tipo !== 'seco' && tipo !== 'não-ápice' ? null : false
}

/** true, false ou null. null é "não dá para saber" e nunca conta como não. */
const VER: Record<Assunto, { um: string; varios: string; ver: Olhar; fechado?: true }> = {
  seco: { um: 'fechado como seco', varios: 'fechados como secos', fechado: true, ver: secou },
  ápice: { um: 'marcado com P', varios: 'marcados com P', fechado: true, ver: temP },
  muco: { um: 'com muco', varios: 'com muco', ver: nasObservacoes((c) => (c.muco === 'não sei' ? null : c.muco === 'sim'), /^(6|8|10)(?![DSW]L)/) },
  escorregou: { um: 'em que escorregou', varios: 'em que escorregou', ver: nasObservacoes((c) => c.lubrificante, /^\d.*L/) },
  // Estes três ela só anota quando acontecem, por isso a resposta fala em "anotado".
  sangramento: { um: 'com sangramento anotado', varios: 'com sangramento anotado', ver: nasObservacoes((c) => c.sangue !== null, /^(H|M|L|VL|B)$|^\d.*[BR]/) },
  dor: { um: 'com dor anotada', varios: 'com dor anotada', ver: nasObservacoes((c) => c.dor !== null, /^[RL]?AP$/) },
  relação: { um: 'com relação anotada', varios: 'com relação anotada', ver: nasObservacoes((c) => c.relacao, /^I$/) },
  'sem registro': { um: 'sem registro', varios: 'sem registro', ver: (d, diario) => !d.fechado && !d.aberto && !valendo(diario, d.dia).length },
}

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
const juntar = (p: string[]) => new Intl.ListFormat('pt-BR').format(p)
const haDias = (n: number) => (n === 0 ? 'hoje' : n === 1 ? 'ontem' : `há ${n} dias`)
const comAno = (texto: string, dia: string, hoje: string) => (dia.slice(0, 4) === hoje.slice(0, 4) ? texto : `${texto} de ${dia.slice(0, 4)}`)

/** Os dias que não dão para saber, com o motivo de cada um. */
function lacunas(dias: DiaFicha[], diario: Diario, assunto: Assunto, hoje: string): string {
  const semResposta = dias.filter((d) => VER[assunto].ver(d, diario, hoje) === null)
  const abertos = semResposta.filter((d) => d.aberto && (VER[assunto].fechado || !valendo(diario, d.dia).length))
  const semRegistro = semResposta.filter((d) => !d.aberto && !d.fechado)
  const resto = semResposta.length - abertos.length - semRegistro.length
  return juntar([
    semRegistro.length && contar(semRegistro.length, 'dia sem registro', 'dias sem registro'),
    abertos.length && contar(abertos.length, 'dia ainda aberto', 'dias ainda abertos'),
    resto && (assunto === 'ápice' ? contar(resto, 'dia recente demais', 'dias recentes demais') : contar(resto, 'dia sem essa resposta', 'dias sem essa resposta')),
  ].filter((x): x is string => !!x))
}

/** O que muda a leitura da resposta, além das lacunas. `dias` é o trecho que ficou sem um sim. */
function avisos(dias: DiaFicha[], diario: Diario, assunto: Assunto, hoje: string): string[] {
  const ver = (a: Assunto, d: DiaFicha) => VER[a].ver(d, diario, hoje)
  const deslizou = assunto === 'muco' ? dias.filter((d) => ver('escorregou', d) && !ver('muco', d)).length : 0
  const ultimo = dias.at(-1)
  return [
    deslizou > 0 && `Em ${contar(deslizou, 'dia', 'dias')} escorregou sem muco no papel, e isso também é do tipo ápice.`,
    ultimo?.dia === hoje && ultimo.aberto && ver(assunto, ultimo) === false && assunto !== 'sem registro' && 'O dia de hoje ainda está aberto.',
  ].filter((x): x is string => !!x)
}

/** O dia mais recente que combina, dentro de um ano. ponytail: não entende dia da semana; ela diz a data. */
export function acharDia(q: Quando, hoje: string): string | null {
  if ('dias_atras' in q) return somar(hoje, -q.dias_atras)
  for (let i = 0, d = hoje; i <= 366; d = somar(hoje, -++i)) {
    if (Number(d.slice(8)) === q.dia && (q.mes === null || Number(d.slice(5, 7)) === q.mes)) return d
  }
  return null
}

export function consultar(c: Consulta, diario: Diario, hoje: string): Resposta {
  const dias = ficha(diario, hoje)
  const marcados = comecos(diario).filter((d) => d <= hoje)
  const data = (dia: string) => comAno(diaMes(dia), dia, hoje)

  if (c.sobre === 'um dia') {
    const dia = acharDia(c.quando, hoje)
    if (!dia) return { titulo: 'Não achei essa data no último ano.', linhas: [], dias: [] }
    const d = dias.find((x) => x.dia === dia)
    const titulo = `${comAno(longa(dia).replace(/^./, (l) => l.toUpperCase()), dia, hoje)}.`
    if (!d) return { titulo, linhas: ['É de antes do começo do diário.'], dias: [] }
    const obs = valendo(diario, dia)
    const papel = importadoDe(diario, dia)
    const noPapel = papel && (papel.codigo ? `Na ficha de papel estava ${papel.codigo}: ${traduzir(papel.codigo).toLowerCase()}.` : 'Na ficha de papel não havia código.')
    return {
      titulo, dias: [dia],
      linhas: [
        ...obs.map((r) => `${r.hora ?? 'Sem hora'}: ${descrever(r.campos).toLowerCase()}.`),
        ...(noPapel ? [noPapel] : []),
        ...(d.importado ? [] : d.fechado ? [d.codigo ? `Você fechou com ${d.codigo}: ${traduzir(d.codigo).toLowerCase()}.` : 'Você fechou sem código.']
          : obs.length ? ['O dia ainda está aberto.']
          : dia === hoje ? ['Ainda não há nada anotado hoje.']
          : ['Ficou sem registro. Isso não quer dizer que foi seco.']),
      ],
    }
  }

  if (c.sobre === 'dia da linha') {
    const { n, linha } = dias.at(-1)!
    const comeco = somar(hoje, 1 - n)
    return {
      titulo: `Hoje é o dia ${n} da linha.`, dias: [comeco],
      linhas: [
        `Ela começou em ${data(comeco)}.`,
        ...(linha > 0 && !marcados.includes(comeco) ? ['A ficha passa sozinha para outra linha a cada 35 dias.'] : []),
        ...(marcados.length ? [] : ['Você ainda não marcou o começo de nenhuma linha.']),
      ],
    }
  }

  if (c.sobre === 'dias abertos') {
    const abertos = dias.filter((d) => d.aberto && d.dia !== hoje).map((d) => d.dia)
    return { titulo: abertos.length ? `${contar(abertos.length, 'dia espera', 'dias esperam')} você conferir com o papel.` : 'Nenhum dia anterior está aberto.', linhas: [], dias: abertos }
  }

  const { assunto } = c
  const { um, varios } = VER[assunto]
  const sim = (d: DiaFicha) => VER[assunto].ver(d, diario, hoje) === true

  if (c.sobre === 'última vez') {
    const i = dias.findLastIndex(sim)
    const depois = dias.slice(i + 1)
    const fora = lacunas(depois, diario, assunto, hoje)
    const linhas = [...(fora ? [`${i < 0 ? 'Não' : 'Depois dele, não'} dá para saber de ${fora}.`] : []), ...avisos(depois, diario, assunto, hoje)]
    if (assunto === 'sangramento') linhas.push(`Conta qualquer sangramento, não só menstruação.${marcados.length ? ` A última linha que você marcou começou em ${data(marcados.at(-1)!)}.` : ''}`)
    if (i < 0) return { titulo: `Não achei nenhum dia ${um} no diário.`, linhas, dias: [] }
    const { dia } = dias[i]!
    return { titulo: `O último dia ${um} foi ${data(dia)}, ${haDias(dias.length - 1 - i)}.`, linhas, dias: [dia] }
  }

  // Sem número de dias, conta desde o começo que ela marcou. A linha que vira sozinha em 35 dias não zera a conta.
  const desde = marcados.at(-1) ?? dias[0]!.dia
  const trecho = c.ultimos ? dias.slice(-c.ultimos) : dias.filter((d) => d.dia >= desde)
  const onde = c.ultimos ? `nos últimos ${contar(trecho.length, 'dia', 'dias')}` : `desde ${data(desde)}, começo ${marcados.length ? 'da linha' : 'do diário'}`
  const sims = trecho.filter(sim).map((d) => d.dia)
  const fora = lacunas(trecho, diario, assunto, hoje)
  return {
    titulo: `${sims.length ? contar(sims.length, `dia ${um}`, `dias ${varios}`) : `Não achei nenhum dia ${um}`} ${onde}.`,
    linhas: [...(fora ? [`Fora da conta: ${fora}.`] : []), ...avisos(trecho, diario, assunto, hoje)],
    dias: sims,
  }
}
