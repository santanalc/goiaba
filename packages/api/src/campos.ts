import { ASSUNTOS, IDS_DUVIDAS, type Consulta, type Observacao } from '@goiaba/regras'
import { z } from 'zod'

/** O que ela contou. É o mesmo formato para os botões e para a proposta do agente. */
export const campos = z.strictObject({
  sensacao: z.enum(['seca', 'úmida', 'molhada', 'brilhante', 'não sei']),
  lubrificante: z.boolean().nullable().describe('Se escorregou. null quando ela não disse.'),
  muco: z.enum(['sim', 'não', 'não sei']),
  estica_cm: z.number().min(0).max(30).nullable().describe('Quantos centímetros esticou. null quando ela não disse.'),
  textura: z.enum(['grudento', 'pastoso']).nullable(),
  cor: z.enum(['transparente', 'branco com transparente', 'branco turvo', 'amarelo']).nullable(),
  sangue: z.enum(['H', 'M', 'L', 'VL', 'B']).nullable().describe('H intenso, M moderado, L leve, VL muito leve, B marrom ou preto'),
  dor: z.enum(['AP', 'RAP', 'LAP']).nullable().describe('AP abdominal, RAP lado direito, LAP lado esquerdo'),
  relacao: z.boolean(),
})

/** Sem muco não há elástico, cor nem textura. */
export const arrumar = (o: Observacao): Observacao => (o.muco === 'sim' ? o : { ...o, estica_cm: null, cor: null, textura: null })

const FLUXO = ['H', 'M', 'L', 'VL', 'B', 'não sei'] as const
/** O que o agente devolve. Se ela falou em sangue sem dizer a força, `sangue` vem "não sei" e a tela pergunta. */
export const lida = campos.extend({ sangue: z.enum(FLUXO).nullable().describe('H intenso, M moderado, L leve, VL muito leve, B marrom ou preto. "não sei" quando houve sangue e ela não disse a força. null quando ela não falou em sangue.') })
export type Lida = z.infer<typeof lida>

const assunto = z.enum(ASSUNTOS).describe('"seco" e "ápice" são do dia já fechado. "escorregou" é lubrificação. "sangramento" inclui menstruação.')
/** Uma pergunta sobre o diário, já traduzida. Quem responde é `consultar`, no aparelho dela: o agente não vê o diário. */
// `z.union` e não `discriminatedUnion`: vira `anyOf`, que a API da Anthropic aceita em qualquer modo.
export const consulta: z.ZodType<Consulta> = z.union([
  z.strictObject({
    sobre: z.literal('um dia'),
    quando: z.union([
      z.strictObject({ dias_atras: z.int().min(0).max(366).describe('0 hoje, 1 ontem, 2 anteontem') }),
      z.strictObject({ dia: z.int().min(1).max(31), mes: z.int().min(1).max(12).nullable().describe('null quando ela não disse o mês') }),
    ]),
  }),
  z.strictObject({ sobre: z.literal('última vez'), assunto }),
  z.strictObject({ sobre: z.literal('quantos dias'), assunto, ultimos: z.int().min(1).max(366).nullable().describe('Quantos dias para trás. 7 para "esta semana". null para a linha atual da ficha.') }),
  z.strictObject({ sobre: z.literal('dia da linha') }),
  z.strictObject({ sobre: z.literal('dias abertos') }),
])

/** O que uma foto pode mostrar. Sensação e elástico não aparecem numa imagem, então nem existem aqui. */
export const vista = z.strictObject({
  nitida: z.boolean().describe('false quando está escura, tremida, longe demais ou não mostra papel, tecido nem dedos'),
  muco: z.boolean().describe('Se há muco visível. false quer dizer só que você não o viu.'),
  cor: campos.shape.cor.describe('Cor do muco. null sem muco visível ou quando a luz deixa dúvida.'),
  sangue: z.boolean().describe('Se há algo vermelho, rosado ou marrom que pode ser sangue'),
})

/** O que vale numa casinha da ficha: o que ela copia e o que a foto da ficha pode mostrar. */
export const papel = z.strictObject({
  codigo: z.string().trim().max(40),
  adesivo: z.enum(['vermelho', 'bebê branco', 'verde com bebê', 'verde', 'amarelo']).nullable(),
  marca: z.enum(['P', '1', '2', '3']).nullable(),
})
export const CASINHAS = 35
/** Uma linha da ficha de papel, lida de uma foto. É só cópia: nada aqui interpreta o dia. */
export const linhaLida = z.strictObject({
  legivel: z.boolean().describe('false quando a foto está escura, tremida ou longe demais, não mostra uma linha de casinhas, ou mostra mais de uma linha'),
  casinhas: z.array(z.strictObject({
    data: z.string().max(12).nullable().describe('A data escrita na casinha, como dd/mm. null quando não há ou não dá para ler.'),
    codigo: papel.shape.codigo.describe('O código escrito, letra por letra, com espaço entre as partes. Vazio quando não há.'),
    adesivo: papel.shape.adesivo.describe('null quando não há adesivo'),
    marca: papel.shape.marca.describe('Letra P ou número escrito no adesivo. null quando não há.'),
    certeza: z.boolean().describe('false se qualquer parte da casinha deixou dúvida'),
  })).max(CASINHAS),
})

/** Tudo o que o agente pode devolver. Cada ferramenta dele produz um destes. */
export const leitura = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('observação'), campos: lida }),
  z.strictObject({ tipo: z.literal('consulta'), consulta }),
  z.strictObject({ tipo: z.literal('dúvida'), duvida: z.enum(IDS_DUVIDAS).nullable().describe('null quando nenhuma da lista responde') }),
])
export type Leitura = z.infer<typeof leitura>
