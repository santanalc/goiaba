import type { Fonte } from '@goiaba/regras'
import { ExternalLink } from 'lucide-react'
import { Trace, TraceIcon, TraceLine, TraceTitle } from './ui/trace'

/** De onde saiu a resposta. Abre fora do app. */
export const Fontes = ({ fontes }: { fontes: readonly Fonte[] }) => (
  <Trace className="gap-0">
    {fontes.map((f) => (
      <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="flex min-h-11 items-center">
        <TraceLine><TraceIcon><ExternalLink /></TraceIcon><TraceTitle className="whitespace-normal"><span className="sr-only">Fonte: </span>{f.nome}<span className="sr-only">, abre fora do app</span></TraceTitle></TraceLine>
      </a>
    ))}
  </Trace>
)
