import { Check } from 'lucide-react'
import { useId, type ComponentProps, type ReactNode } from 'react'

export const caixa =
  'w-full min-h-12 rounded-md border border-input bg-card px-4 py-2.5 text-foreground aria-invalid:border-destructive aria-invalid:border-2 disabled:opacity-45'

/** Rótulo, ajuda e erro ligados ao campo. O erro diz o que houve e como resolver. */
export function Campo({ rotulo, ajuda, erro, ...props }: ComponentProps<'input'> & { rotulo: string; ajuda?: ReactNode; erro?: string }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">{rotulo}</label>
      <input id={id} aria-invalid={!!erro || undefined} aria-describedby={ajuda || erro ? `${id}-d` : undefined} className={caixa} {...props} />
      {(ajuda || erro) && <p id={`${id}-d`} className={`mt-1.5 text-sm ${erro ? 'font-semibold text-destructive' : 'text-muted-foreground'}`}>{erro ?? ajuda}</p>}
    </div>
  )
}

/** Caixa de marcar com descrição, alvo da linha inteira. */
export function Marcar({ rotulo, ajuda, ...props }: ComponentProps<'input'> & { rotulo: string; ajuda?: string }) {
  return (
    <label className="flex min-h-14 items-center gap-3.5 py-2">
      <input type="checkbox" className="peer size-6 shrink-0 appearance-none rounded-sm border-2 border-input bg-card checked:border-primary checked:bg-primary" {...props} />
      <Check aria-hidden strokeWidth={3.5} className="-ml-[2.375rem] size-6 shrink-0 p-1 text-primary-foreground opacity-0 peer-checked:opacity-100" />
      <span><span className="block font-semibold">{rotulo}</span>{ajuda && <span className="block text-sm text-muted-foreground">{ajuda}</span>}</span>
    </label>
  )
}
