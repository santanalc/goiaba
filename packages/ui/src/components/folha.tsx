'use client'
import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { Botao } from './botao'

/** <dialog> nativo: prende o foco, fecha no Esc e devolve o foco a quem abriu. */
export function Folha({ aberta, aoFechar, titulo, children }: { aberta: boolean; aoFechar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (aberta && !d?.open) d?.showModal()
    if (!aberta && d?.open) d.close()
  }, [aberta])
  return (
    <dialog ref={ref} aria-label={titulo} onClose={aoFechar} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="folha flex-col overflow-hidden rounded-t-xl bg-popover text-popover-foreground shadow-folha md:rounded-xl">
      <header className="flex items-center justify-between gap-3 py-2 pr-2 pl-5">
        <h2 className="text-lg font-bold">{titulo}</h2>
        <Botao variante="texto" tamanho="icone" aria-label="Fechar" onClick={() => ref.current?.close()}><X aria-hidden className="size-6" /></Botao>
      </header>
      {children}
    </dialog>
  )
}
