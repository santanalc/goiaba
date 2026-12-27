'use client'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { anteriores, anulados, descrever, valendo, type Registro } from '@goiaba/regras'
import { useDiario } from './diario'

const Hora = ({ r }: { r: Registro }) => (r.hora ? <time className="numeros w-12 shrink-0 text-sm text-muted-foreground">{r.hora}</time> : <span className="w-12 shrink-0 text-sm leading-tight text-muted-foreground">sem hora</span>)

/** Observações do dia, com o histórico de correções embaixo de cada uma. Tocar abre a correção. */
export function Observacoes({ dia }: { dia: string }) {
  const { diario, abrir } = useDiario()
  const fora = anulados(diario, dia)
  // Só anima o que ela anotar ou corrigir com a lista na tela; voltar para a aba não repete nada.
  const [antes] = useState(() => new Set(valendo(diario, dia).map((r) => r.id)))
  return (
    <ul className="divide-y">
      {valendo(diario, dia).map((r) => (
        <li key={r.id} className={antes.has(r.id) ? undefined : 'entra'}>
          <button type="button" onClick={() => abrir({ dia, corrige: r })} className="aperta flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-muted">
            <Hora r={r} />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-pretty">{descrever(r.campos)}</span>
              {r.nota && <span className="block text-sm text-muted-foreground">{r.nota}</span>}
              {/* Anular copia os campos, então o registro logo antes dela diria o mesmo duas vezes. */}
              {anteriores(diario, r).map((a, i, l) => l[i - 1]?.anulado ? null : <span key={a.id} className="block text-sm text-muted-foreground">{a.anulado ? 'Foi anulada e restaurada' : <>Antes: <s>{descrever(a.campos).toLowerCase()}</s></>}</span>)}
            </span>
            <span className="sr-only">Corrigir</span>
            <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
          </button>
        </li>
      ))}
      {fora.map((r) => (
        <li key={r.id} className="flex min-h-12 items-center gap-3 px-4 py-2 text-sm text-muted-foreground">
          <Hora r={r} /><span>Anulada: <s>{descrever(r.campos).toLowerCase()}</s></span>
        </li>
      ))}
    </ul>
  )
}
