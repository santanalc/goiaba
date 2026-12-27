import type { ComponentProps } from 'react'

const base =
  'aperta inline-flex items-center justify-center gap-2 rounded-full font-semibold text-center disabled:opacity-45 disabled:cursor-not-allowed aria-busy:pointer-events-none'
const VARIANTE = {
  principal: 'bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_12%)]',
  suave: 'bg-muted text-foreground hover:bg-[color-mix(in_oklab,var(--muted),var(--foreground)_7%)]',
  contorno: 'border border-input bg-transparent text-foreground hover:bg-muted',
  texto: 'text-primary hover:bg-accent',
}
const TAMANHO = {
  grande: 'min-h-14 px-6 text-base',
  medio: 'min-h-12 px-5 text-sm',
  icone: 'size-12 shrink-0',
}

export type EstiloBotao = { variante?: keyof typeof VARIANTE; tamanho?: keyof typeof TAMANHO; className?: string }

/** Classe do botão, para usar também em links. */
export const botao = ({ variante = 'principal', tamanho = 'medio', className = '' }: EstiloBotao = {}) =>
  `${base} ${VARIANTE[variante]} ${TAMANHO[tamanho]} ${className}`

export function Botao({ variante, tamanho, className, ocupado, children, ...props }: ComponentProps<'button'> & EstiloBotao & { ocupado?: boolean }) {
  return (
    <button type="button" aria-busy={ocupado || undefined} className={botao({ variante, tamanho, className })} {...props}>
      {ocupado && <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent [animation-duration:.6s]" />}
      {children}
    </button>
  )
}
