import type { Leitura, Lida } from '@goiaba/api/campos'
import { VAZIA, type Assunto, type IdDuvida, type Quando } from '@goiaba/regras'

const limpar = (texto: string) => texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const primeiro = <T,>(t: string, regras: [RegExp, T][]) => regras.find(([r]) => r.test(t))?.[1] ?? null

const ASSUNTO: [RegExp, Assunto][] = [
  [/sem registro|nao anotei/, 'sem registro'], [/apice/, 'ápice'], [/sec[ao]/, 'seco'], [/muco/, 'muco'], [/escorreg/, 'escorregou'],
  [/sang|menstru/, 'sangramento'], [/\bdor\b|colica/, 'dor'], [/relac/, 'relação'],
]
const DUVIDA: [RegExp, IdDuvida][] = [
  [/pode\?|fertil hoje|estou fertil|segur/, 'hoje_pode'], [/nao.apice|tipo/, 'tipos_de_muco'], [/apice/, 'apice'], [/amarelo/, 'adesivo_amarelo'],
  [/cont\w+ (mais )?(3|tres)/, 'contar_mais_3'], [/amament/, 'muco_amamentando'], [/instrutora/, 'instrutora'], [/escorreg/, 'escorregar'],
]

/** Escolha por palavras-chave, no lugar do modelo quando MODELO=falso. Serve para testar o app sem chave e sem custo. */
export function lerMensagem(texto: string): Leitura | null {
  const t = limpar(texto)
  if (!t.includes('?')) { const campos = lerFrase(texto); return campos && { tipo: 'observação', campos } }
  const assunto = primeiro(t, ASSUNTO)
  if (/abert/.test(t)) return { tipo: 'consulta', consulta: { sobre: 'dias abertos' } }
  if (/dia da linha/.test(t)) return { tipo: 'consulta', consulta: { sobre: 'dia da linha' } }
  if (/quantos dias/.test(t) && assunto) return { tipo: 'consulta', consulta: { sobre: 'quantos dias', assunto, ultimos: /semana/.test(t) ? 7 : null } }
  if (/quando foi|ultim/.test(t) && assunto) return { tipo: 'consulta', consulta: { sobre: 'última vez', assunto } }
  if (/anotei|registrei/.test(t)) {
    const dia = t.match(/dia (\d+)/)
    const quando: Quando = dia ? { dia: Number(dia[1]), mes: null } : { dias_atras: /anteontem/.test(t) ? 2 : /ontem/.test(t) ? 1 : 0 }
    return { tipo: 'consulta', consulta: { sobre: 'um dia', quando } }
  }
  return { tipo: 'dúvida', duvida: primeiro(t, DUVIDA) }
}

export function lerFrase(texto: string): Lida | null {
  const t = limpar(texto)
  const tem = (r: RegExp) => r.test(t)
  if (tem(/nao (olhei|consegui|reparei)|esqueci de olhar/)) return { ...VAZIA }
  const cm = t.match(/(\d+(?:[.,]\d+)?)\s*(?:cm|cent)/)
  const semMuco = tem(/sem (muco|nada)|nao (tinha|havia|vi) (muco|nada)/)
  const cor: Lida['cor'] = tem(/transparente/) && tem(/branc/) ? 'branco com transparente' : tem(/transparente|clara de ovo/) ? 'transparente' : tem(/branc|leitos/) ? 'branco turvo' : tem(/amarel/) ? 'amarelo' : null
  const muco = semMuco ? 'não' : cm || cor || tem(/\bmuco\b|estic|grud|past/) ? 'sim' : 'não sei'
  const o: Lida = {
    sensacao: tem(/molhad/) ? 'molhada' : tem(/brilh/) ? 'brilhante' : tem(/umid/) ? 'úmida' : tem(/\bsec[ao]\b/) ? 'seca' : 'não sei',
    lubrificante: tem(/nao (escorreg|lubrific)/) ? false : tem(/escorreg|lubrific/) ? true : null,
    muco,
    estica_cm: muco === 'sim' && cm ? Math.min(30, Number(cm[1]!.replace(',', '.'))) : null,
    textura: muco !== 'sim' ? null : tem(/grud/) ? 'grudento' : tem(/past/) ? 'pastoso' : null,
    cor: muco === 'sim' ? cor : null,
    sangue: !tem(/sang|menstru|fluxo/) || tem(/sem sang/) ? null : tem(/marrom/) ? 'B' : tem(/muito leve|pouquinho/) ? 'VL' : tem(/intens|forte/) ? 'H' : tem(/moderad/) ? 'M' : tem(/leve|pouco/) ? 'L' : 'não sei',
    dor: !tem(/\bdor\b|doeu|doendo/) ? null : tem(/direit/) ? 'RAP' : tem(/esquerd/) ? 'LAP' : 'AP',
    relacao: tem(/relac/),
  }
  return JSON.stringify(o) === JSON.stringify(VAZIA) ? null : o
}
