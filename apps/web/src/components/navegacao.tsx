'use client'
import { CalendarDays, ChevronLeft, Grid3x3, MessageCircle, SlidersHorizontal } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Marca } from './marca'

const ABAS = [
  { href: '/', rotulo: 'Hoje', Icone: CalendarDays, tambem: ['/fechar'] },
  { href: '/conversa', rotulo: 'Conversa', Icone: MessageCircle, tambem: [] },
  { href: '/ficha', rotulo: 'Ficha', Icone: Grid3x3, tambem: ['/dia', '/pdf', '/importar'] },
  { href: '/ajustes', rotulo: 'Ajustes', Icone: SlidersHorizontal, tambem: ['/duvidas'] },
]

/** Barra embaixo no celular, coluna à esquerda a partir de 768 px. */
export function Navegacao() {
  const rota = usePathname()
  return (
    <nav aria-label="Principal" className="nao-imprime fixed inset-x-0 bottom-0 z-20 border-t bg-card pb-[env(safe-area-inset-bottom)] md:sticky md:inset-auto md:top-0 md:h-dvh md:border-t-0 md:border-r md:px-3 md:py-6">
      <p className="mb-6 hidden items-center gap-2.5 px-3 text-lg font-extrabold md:flex md:max-lg:justify-center md:max-lg:px-0"><Marca className="size-8" /><span className="max-lg:sr-only">Goiaba</span></p>
      <ul className="grid h-16 grid-cols-4 md:h-auto md:grid-cols-1 md:gap-1">
        {ABAS.map(({ href, rotulo, Icone, tambem }) => {
          const aqui = href === '/' ? rota === '/' || rota.startsWith('/fechar') : [href, ...tambem].some((h) => rota.startsWith(h))
          return (
            <li key={href}>
              <Link href={href} aria-current={aqui ? 'page' : undefined} data-controle
                className="aperta flex h-full flex-col items-center justify-center gap-0.5 text-xs font-bold text-muted-foreground hover:text-foreground aria-[current=page]:text-primary md:h-14 md:rounded-md md:hover:bg-muted md:aria-[current=page]:bg-accent md:aria-[current=page]:text-accent-foreground lg:h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-sm">
                <Icone aria-hidden className="size-6 lg:size-5" strokeWidth={aqui ? 2.4 : 2} />{rotulo}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/** Cabeçalho comum das telas. `voltar` aparece nas telas de segundo nível. */
export function Topo({ titulo, children, voltar, acao }: { titulo: string; children?: React.ReactNode; voltar?: { href: string; rotulo: string }; acao?: React.ReactNode }) {
  return (
    <header className="pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-4 md:pt-8">
      {voltar && <Link href={voltar.href} className="nao-imprime -ml-1 inline-flex min-h-11 items-center gap-1 pr-3 text-sm font-bold text-primary"><ChevronLeft aria-hidden className="size-5" strokeWidth={2.5} />{voltar.rotulo}</Link>}
      <div className="flex items-center justify-between gap-4 max-[24rem]:flex-wrap">
        <h1 className="text-2xl font-extrabold tracking-tight">{titulo}</h1>{acao}
      </div>
      {children && <div className="mt-1 text-sm text-muted-foreground">{children}</div>}
    </header>
  )
}
