import { Baby, Droplet, Minus, Pencil } from 'lucide-react'

export type TipoAdesivo = 'vermelho' | 'bebê branco' | 'verde com bebê' | 'verde' | 'amarelo'

const VISUAL = {
  vermelho: { classe: 'bg-adesivo-vermelho text-white', Icone: Droplet },
  'bebê branco': { classe: 'bg-adesivo-branco text-[#2b2330] ring-1 ring-inset ring-[#9a8aa0]', Icone: Baby },
  'verde com bebê': { classe: 'bg-adesivo-verde text-white', Icone: Baby },
  verde: { classe: 'bg-adesivo-verde text-white', Icone: Minus },
  amarelo: { classe: 'bg-adesivo-amarelo text-[#2b2330]', Icone: Pencil },
}
const TAMANHO = {
  p: { caixa: 'size-9 rounded-sm', icone: 'size-5', marca: 'text-xs min-w-5 h-5 -right-1.5 -top-1.5' },
  m: { caixa: 'size-12 rounded-md', icone: 'size-6', marca: 'text-xs min-w-5.5 h-5.5 -right-1.5 -top-1.5' },
  g: { caixa: 'size-20 rounded-lg', icone: 'size-10', marca: 'text-base min-w-7 h-7 -right-2 -top-2' },
}

export const nomeAdesivo = (a: TipoAdesivo | null, marca?: string | null) =>
  `${a ? `adesivo ${a}` : 'sem adesivo'}${marca ? `, ${marca === 'P' ? 'dia ápice' : `contagem ${marca}`}` : ''}`

/** Cor, símbolo e nome juntos: nunca depende só da cor. Sem adesivo aparece como "?", nunca como verde. */
export function Adesivo({ tipo, marca, tamanho = 'm', rascunho }: {
  tipo: TipoAdesivo | null
  marca?: string | null
  tamanho?: keyof typeof TAMANHO
  /** sugestão que ela ainda não confirmou */
  rascunho?: boolean
}) {
  const t = TAMANHO[tamanho]
  const v = tipo && VISUAL[tipo]
  return (
    <span role="img" aria-label={`${nomeAdesivo(tipo, marca)}${rascunho ? ', sugestão' : ''}`}
      className={`relative inline-grid shrink-0 place-items-center ${t.caixa} ${v ? v.classe : 'border-2 border-dashed border-input text-muted-foreground'} ${rascunho ? 'outline-2 outline-dashed outline-offset-3 outline-input' : ''}`}>
      {v ? <v.Icone aria-hidden className={t.icone} strokeWidth={2.25} /> : <span aria-hidden className="font-bold">?</span>}
      {marca && <span aria-hidden className={`numeros absolute grid place-items-center rounded-full bg-[#2b2330] px-1 leading-none font-bold text-white ring-[1.5px] ring-white ${t.marca}`}>{marca}</span>}
    </span>
  )
}
