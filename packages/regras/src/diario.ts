import { faltou, fecharDia, sinal, type Observacao } from './dia.ts'
import { fichar, ler, TABELA, tolerar, type Marca } from './regras.ts'

// O diário inteiro em funções puras: a tela e o servidor fazem a mesma conta.
export type TipoAdesivo = 'vermelho' | 'bebê branco' | 'verde com bebê' | 'verde' | 'amarelo'
export type Sinal = 'sangue' | 'seco' | 'não-ápice' | 'ápice' | 'aberto' | null

/** Um registro nunca muda: corrigir cria outro, que aponta para o antigo em `corrige`. */
export type Registro = {
  id: string
  dia: string
  /** null = anotou depois e não lembra a hora */
  hora: string | null
  campos: Observacao
  nota?: string
  origem: 'botões' | 'frase' | 'foto'
  corrige?: string
  anulado?: boolean
  /** ordem de chegada no banco, a mesma fila para registros, fechamentos e linhas */
  ordem: number
}
export type Papel = { codigo: string; adesivo: TipoAdesivo | null; marca: Marca | null }
/** `ficou` 'importado' = veio de uma linha antiga da ficha de papel, sem observação nem comparação no app. */
export type Fechamento = { id: string; dia: string; papel: Papel; ficou: 'app' | 'papel' | 'importado'; diferente: string[]; ordem: number }
/** Ela começou uma linha da ficha neste dia. `desfeita` cancela a marca anterior do mesmo dia. */
export type Linha = { id: string; dia: string; desfeita: boolean; ordem: number }
export type Diario = { registros: Registro[]; fechamentos: Fechamento[]; linhas: Linha[] }
export const VAZIO: Diario = { registros: [], fechamentos: [], linhas: [] }

// ---------- datas ----------
/** O dia de hoje em Brasília. ponytail: fuso fixo, porque só ela usa e mora no Brasil. */
export const diaDeHoje = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date())
export const horaDeAgora = () => Number(new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' }).format(new Date()))
const utc = (d: string) => new Date(`${d}T00:00:00Z`)
export const somar = (d: string, n: number) => new Date(utc(d).getTime() + n * 864e5).toISOString().slice(0, 10)
const fmt = (o: Intl.DateTimeFormatOptions) => (d: string) => new Intl.DateTimeFormat('pt-BR', { ...o, timeZone: 'UTC' }).format(utc(d))
export const diaMes = fmt({ day: 'numeric', month: 'long' })
export const curta = fmt({ day: '2-digit', month: '2-digit' })
export const longa = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
export const intervalo = (de: string, ate: string) => {
  const dias: string[] = []
  for (let d = de; d <= ate; d = somar(d, 1)) dias.push(d)
  return dias
}

// ---------- leituras ----------
/** Registros que valem no dia: sem os que foram corrigidos e sem os anulados. */
export function valendo(diario: Diario, dia: string) {
  const trocados = new Set(diario.registros.map((r) => r.corrige))
  return diario.registros
    .filter((r) => r.dia === dia && !trocados.has(r.id) && !r.anulado)
    .sort((a, b) => (a.hora ?? '99').localeCompare(b.hora ?? '99') || a.ordem - b.ordem)
}
/** O caminho de um registro até o primeiro, do mais novo ao mais antigo. */
export function anteriores(diario: Diario, r: Registro): Registro[] {
  const antes = diario.registros.find((x) => x.id === r.corrige)
  return antes ? [antes, ...anteriores(diario, antes)] : []
}
/** Anuladas que continuam fora. A que foi restaurada volta para `valendo` e guarda os passos no histórico dela. */
export function anulados(diario: Diario, dia: string) {
  const trocados = new Set(diario.registros.map((r) => r.corrige))
  return diario.registros.filter((r) => r.dia === dia && r.anulado && !trocados.has(r.id))
}

/** Dias em que ela começou uma linha da ficha. A última marca de cada dia é a que vale. */
export function comecos(diario: Diario): string[] {
  const ultima = new Map([...diario.linhas].sort((a, b) => a.ordem - b.ordem).map((l) => [l.dia, l]))
  return [...ultima.values()].filter((l) => !l.desfeita).map((l) => l.dia).sort()
}

export type DiaFicha = {
  dia: string
  /** posição na linha, a partir de 1 */
  n: number
  linha: number
  codigo: string
  adesivo: TipoAdesivo | null
  marca: Marca | null
  falta: string[]
  sinal: Sinal
  /** sangramento que não é o do começo da linha */
  incomum: boolean
  fechado: boolean
  /** tem observação e ainda não foi fechado */
  aberto: boolean
  /** o que vale veio da ficha de papel importada */
  importado: boolean
  /** dia que abriu a contagem */
  origem: string | null
  /** o que as regras sugerem, mesmo quando ela ficou com o papel */
  sugestao: Papel
}

const fechos = (diario: Diario, dia: string) => diario.fechamentos.filter((f) => f.dia === dia).sort((a, b) => b.ordem - a.ordem)
const emBranco = (p: Papel) => !p.codigo && !p.adesivo && !p.marca
/** O que veio do papel neste dia. Ela pode ter corrigido: vale o último, e um último em branco tira o dia. */
export function importadoDe(diario: Diario, dia: string): Papel | undefined {
  const f = fechos(diario, dia).find((x) => x.ficou === 'importado')
  return f && !emBranco(f.papel) ? f.papel : undefined
}
/** O adesivo diz mais que o código: sangue que o código não tem, ou bebê branco e amarelo num dia seco ou sem sinal. */
export function contradiz(p: Papel): boolean {
  const { tipo, vermelho, semRegistro } = ler(tolerar(p.codigo))
  return (p.adesivo === 'vermelho' && !vermelho) || ((p.adesivo === 'bebê branco' || p.adesivo === 'amarelo') && (tipo === 'seco' || semRegistro))
}
/** O papel importado como texto para as contas. O que se contradiz fica como dúvida, nunca como seco. */
export const codigoImportado = (p: Papel) => `${tolerar(p.codigo)}${contradiz(p) ? ' ?' : ''}`.trim()
/** A marca que o papel põe na contagem. Verde com bebê sem número conta do começo. */
const marcaImportada = (p?: Papel): Marca | null => p?.marca ?? (p?.adesivo === 'verde com bebê' ? '1' : null)
/** Tudo o que se sabe do dia, em código: o que ela anotou e o que veio do papel. */
function codigoDoDia(diario: Diario, dia: string): string {
  const p = importadoDe(diario, dia)
  return [p && codigoImportado(p), fecharDia(valendo(diario, dia).map((r) => r.campos))].filter(Boolean).join(' ')
}

/** O fechamento que vale. Uma observação que chega depois reabre o dia. O papel importado só vale sozinho, sem observação. */
export function fechoDe(diario: Diario, dia: string): Fechamento | undefined {
  const todos = fechos(diario, dia)
  const f = todos[0]
  if (f && f.ficou !== 'importado' && !diario.registros.some((r) => r.dia === dia && r.ordem > f.ordem)) return f
  const papel = todos.find((x) => x.ficou === 'importado')
  return papel && !emBranco(papel.papel) && !valendo(diario, dia).length ? papel : undefined
}
/** Fechamentos que já não valem, do mais novo ao mais antigo. */
export const fechosAntigos = (diario: Diario, dia: string) => fechos(diario, dia).filter((f) => f !== fechoDe(diario, dia))

const QUADRINHOS = 35 // uma linha da ficha de papel
/** A ficha inteira. Dia aberto não mostra código, adesivo nem sinal: só depois de fechar. A sugestão fica em `sugestao`. */
export function ficha(diario: Diario, hoje: string): DiaFicha[] {
  const inicios = comecos(diario).filter((d) => d <= hoje)
  const primeiro = [...inicios, ...diario.registros.map((r) => r.dia), ...diario.fechamentos.map((f) => f.dia).filter((d) => importadoDe(diario, d)), hoje].sort()[0]!
  const dias = intervalo(primeiro, hoje)
  let linha = -1
  let n = QUADRINHOS
  const codigos = dias.map((d) => codigoDoDia(diario, d))
  return fichar(codigos, inicios.map((d) => dias.indexOf(d)), dias.map((d) => marcaImportada(importadoDe(diario, d)))).map((f, i) => {
    const dia = dias[i]!
    if (n === QUADRINHOS || inicios.includes(dia)) { linha++; n = 0 }
    n++
    const fecho = fechoDe(diario, dia)
    const aberto = !fecho && (dia === hoje || valendo(diario, dia).length > 0)
    const sugestao: Papel = { codigo: f.codigo, adesivo: f.adesivo, marca: f.marca }
    const { tipo, semRegistro, vermelho } = ler(codigos[i]!)
    return {
      dia, linha, n, falta: f.falta, incomum: f.incomum, fechado: !!fecho, aberto, importado: fecho?.ficou === 'importado', sugestao,
      origem: f.origem === null ? null : dias[f.origem]!,
      ...(!fecho ? { codigo: '', adesivo: null, marca: null } : fecho.ficou === 'app' ? sugestao : fecho.papel),
      sinal: aberto ? 'aberto' : !fecho || semRegistro ? null : vermelho ? 'sangue' : tipo === 'seco' ? 'seco' : tipo === 'não-ápice' ? 'não-ápice' : 'ápice',
    }
  })
}

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export const naoOlhou = (o: Observacao) => !o.sangue && !o.dor && !o.relacao && o.sensacao === 'não sei' && o.muco === 'não sei' && o.lubrificante === null

/** A faixa da ficha, para ela conferir o que vai valer. */
export const faixa = (cm: number) => (cm <= 0.5 ? 'até 0,5 cm' : cm <= 2 ? 'de 1 a 2 cm' : '2,5 cm ou mais')

/** Uma observação em palavras. O que ela não soube aparece como não sabido. */
export function descrever(o: Observacao): string {
  if (naoOlhou(o)) return 'Não olhei'
  const p = [
    o.sangue && (o.sangue === 'B' ? 'sangramento marrom' : TABELA.sangramento[o.sangue]),
    o.sensacao !== 'não sei' && o.sensacao,
    o.lubrificante && 'escorregou',
    o.muco === 'não' && 'sem muco',
    o.muco === 'sim' && (o.cor ? `muco ${o.cor}` : 'muco, cor não sei'),
    o.muco === 'sim' && o.textura,
    o.muco === 'sim' && (o.estica_cm === null ? 'não sei quanto esticou' : `estica ${faixa(o.estica_cm)}`),
    o.muco === 'não sei' && 'não sei se havia muco',
    faltou(o).includes('se escorregou') && 'não sei se escorregou',
    o.dor && TABELA.outros[o.dor],
    o.relacao && 'relação',
  ].filter(Boolean)
  return maiuscula(p.join(', '))
}

/** Um código da ficha em palavras: '8C x1' → muco que estica de 1 a 2 cm, branco turvo, uma vez. */
export function traduzir(codigo: string): string {
  if (!codigo) return 'Sem registro'
  const nomes: Record<string, string> = { ...TABELA.sangramento, ...TABELA.outros, ...TABELA.seco }
  return maiuscula(codigo.split(' ').map((p) => {
    if (nomes[p]) return nomes[p]
    const vezes = TABELA.vezes[p.toUpperCase() as keyof typeof TABELA.vezes]
    if (vezes) return vezes
    if (p in TABELA.muco && p.length > 2) return TABELA.muco[p as keyof typeof TABELA.muco]
    const m = p.match(/^(10|8|6)([GP]*)(C\/K|[BCKRY])?(L?)$/)
    if (!m) return p
    return ['muco que ' + TABELA.muco[m[1] as '6'], ...[...m[2]!].map((t) => TABELA.textura[t as 'G']), m[3] && TABELA.cor[m[3] as 'C'], m[4] && 'lubrificante'].filter(Boolean).join(', ')
  }).join(', '))
}

/** O código sem a relação, para o PDF. Uma parte que a tabela não conhece pode esconder uma: vira '?'. */
export const semRelacao = (codigo: string) =>
  codigo.split(/\s+/).filter((p) => p.toUpperCase() !== 'I').map((p) => (p.toUpperCase() in TABELA.vezes ? p : tolerar(p) === '?' ? '?' : p)).join(' ')

const quando = (r: Registro) => (r.hora ? `Às ${r.hora}` : 'Numa observação sem hora')

/** O motivo da sugestão, em frases curtas e sem dizer o que ela pode fazer. */
export function porque(diario: Diario, d: DiaFicha): string[] {
  const obs = valendo(diario, d.dia)
  const { adesivo, marca, codigo } = d.sugestao
  const metade = obs.flatMap((r) => (faltou(r.campos).length ? [`${quando(r)} faltou dizer ${faltou(r.campos).join(' e ')}.`] : []))
  if (!codigo) return [...metade, metade.length ? 'Sem essa resposta o dia fica sem adesivo. Se você lembrar, corrija a observação.' : 'Nenhuma observação do dia diz o sinal. Dia sem registro fica sem adesivo e nunca vira seco.']
  const { tipo, vermelho } = ler(codigo)
  const semOlhar = obs.filter((r) => naoOlhou(r.campos)).length
  const vence = obs.find((r) => { const s = sinal(r.campos); return s && codigo.split(' ').includes(s) })
  return [
    !vence && importadoDe(diario, d.dia) && 'O sinal do dia veio da ficha de papel que você importou.',
    vermelho && 'Houve sangramento, então o adesivo é vermelho.',
    d.incomum && 'Nenhuma linha da ficha começou com este sangramento, então ele conta como incomum e pede mais 3 dias.',
    !vermelho && vence && `O sinal mais fértil do dia foi ${vence.hora ? `às ${vence.hora}` : 'numa observação sem hora'}: ${descrever(vence.campos).toLowerCase()}.`,
    tipo === 'ápice' && 'Muco transparente, que estica 2,5 cm ou mais, ou lubrificante é do tipo ápice.',
    tipo === 'não-ápice' && 'É muco do tipo não-ápice.',
    ...metade,
    tipo === 'dúvida' && 'Falta informação, e na dúvida vale o lado mais fértil.',
    marca && marca !== 'P' && `É o dia ${marca} da contagem de 3. ${causa(diario, d.origem)}`,
    marca === 'P' && 'Foi o último dia de muco tipo ápice antes de três dias sem ele.',
    adesivo === 'verde' && 'Não houve muco e não há contagem aberta.',
    semOlhar > 0 && `${semOlhar === 1 ? 'Uma ida ficou' : `${semOlhar} idas ficaram`} como “não olhei” e não entrou na conta.`,
  ].filter((x): x is string => !!x)
}

/** Por que a contagem abriu, com a data. */
function causa(diario: Diario, dia: string | null): string {
  if (!dia) return 'Ela segue o número que estava na ficha de papel.'
  const codigo = codigoDoDia(diario, dia)
  if (!codigo && !valendo(diario, dia).length) return `Ela conta desde ${diaMes(dia)}, que ficou sem registro.`
  if (!fechoDe(diario, dia)) return `Ela conta desde ${diaMes(dia)}, que ainda está aberto.`
  const { tipo, vermelho } = ler(codigo)
  return tipo === 'ápice' ? `Ela conta desde ${diaMes(dia)}, último dia de muco tipo ápice.`
    : importadoDe(diario, dia)?.marca === 'P' ? `Ela conta desde ${diaMes(dia)}, marcado com P na ficha de papel.`
    : vermelho ? `Ela conta desde ${diaMes(dia)}, dia de sangramento incomum.`
    : tipo === 'dúvida' ? `Ela conta desde ${diaMes(dia)}, em que faltou informação.`
    : `Ela conta desde ${diaMes(dia)}, último de três dias ou mais de muco.`
}

/** O que parece engano ao copiar uma casinha do papel. Não diz o que as regras dariam, só pede para olhar de novo. */
export function estranhar(p: Papel): string | null {
  if (emBranco(p)) return null
  const texto = tolerar(p.codigo)
  if (texto.includes('?')) return 'Este código não está na legenda.'
  if (!p.codigo) return 'Tem adesivo, mas está sem código.'
  if (!p.adesivo) return 'Tem código, mas está sem adesivo.'
  const { tipo, vermelho, semRegistro } = ler(texto)
  if (semRegistro) return 'Falta o sinal do dia no código.'
  if (p.marca === 'P' && tipo !== 'ápice' && tipo !== 'dúvida') return 'A marca P não combina com este código.'
  if (p.adesivo === 'verde com bebê' && !p.marca) return 'Falta o número da contagem no adesivo.'
  if (p.adesivo === 'amarelo') return contradiz(p) ? 'O código e o adesivo não combinam.' : null // no resto, quem decide o amarelo é a instrutora
  const combina = vermelho ? p.adesivo === 'vermelho' : tipo === 'seco' ? p.adesivo === 'verde' || p.adesivo === 'verde com bebê' : p.adesivo === 'bebê branco'
  return combina ? null : 'O código e o adesivo não combinam.'
}

/** Onde o papel e as regras não batem. */
export function comparar(papel: Papel, app: Papel): string[] {
  const limpo = (s: string) => s.toUpperCase().replace(/\s+/g, '')
  return [
    limpo(papel.codigo) !== limpo(app.codigo) && 'código',
    papel.adesivo !== app.adesivo && 'adesivo',
    papel.marca !== app.marca && 'contagem',
  ].filter((x): x is string => !!x)
}
