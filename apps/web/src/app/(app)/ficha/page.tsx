'use client'
import { curta, diaMes, longa, traduzir } from '@goiaba/regras'
import { Adesivo } from '@goiaba/ui/adesivo'
import { botao } from '@goiaba/ui/botao'
import { Cartao, Vazio } from '@goiaba/ui/superficie'
import { ChevronRight, FileDown, Images } from 'lucide-react'
import Link from 'next/link'
import { useDiario } from '@/components/diario'
import { Topo } from '@/components/navegacao'

export default function Ficha() {
  const { diario, dias, hoje } = useDiario()
  if (!diario.registros.length && !dias.some((d) => d.fechado)) return (
    <>
      <Topo titulo="Ficha" />
      <Cartao className="mx-auto max-w-xl"><Vazio imagem="/ilustracoes/ficha-vazia.webp" titulo="Sua ficha começa hoje" acao={<div className="flex flex-wrap justify-center gap-2"><Link href="/" className={botao()}>Anotar a primeira</Link><Link href="/importar" className={botao({ variante: 'contorno' })}>Trazer do papel</Link></div>}>Cada dia fechado vira um quadrinho aqui, com o código e o adesivo.</Vazio></Cartao>
    </>
  )
  return (
    <>
      <Topo titulo="Ficha" acao={<Link href="/pdf" className={botao({ variante: 'suave' })}><FileDown aria-hidden className="size-5" />PDF</Link>}>Toque em um dia para ver o motivo ou corrigir.</Topo>
      {Array.from({ length: hoje.linha + 1 }, (_, k) => hoje.linha - k).map((l) => {
        const linha = dias.filter((d) => d.linha === l)
        return (
          <section key={l} aria-labelledby={`l${l}`} className="mt-4 mb-10">
            <h2 id={`l${l}`} className="mb-3 text-lg font-bold">{l === hoje.linha ? `Desde ${diaMes(linha[0]!.dia)}` : `${diaMes(linha[0]!.dia)} a ${diaMes(linha.at(-1)!.dia)}`}</h2>
            <ol className="grid grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-x-1 gap-y-2 sm:grid-cols-7 sm:gap-2">
              {linha.map((d) => {
                const { aberto } = d
                return (
                  <li key={d.dia}>
                    <Link href={`/dia/${d.dia}`} aria-label={`${longa(d.dia)}: ${aberto ? 'dia aberto' : traduzir(d.codigo)}`}
                      className={`aperta flex h-full min-h-28 flex-col items-center gap-1.5 rounded-md px-0.5 pt-2 pb-2.5 hover:bg-muted sm:bg-card sm:shadow-cartao ${d.dia === hoje.dia ? 'outline-2 -outline-offset-2 outline-primary' : ''}`}>
                      <span className="numeros text-xs text-muted-foreground"><b className="text-foreground">{d.n}</b> {curta(d.dia)}</span>
                      <Adesivo tipo={d.adesivo} marca={d.marca} />
                      <span className="numeros text-center text-xs leading-tight font-bold break-words">{aberto ? 'aberto' : d.codigo || '?'}</span>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
      <Link href="/importar" className="aperta flex min-h-14 items-center gap-3 rounded-xl bg-card px-5 font-semibold shadow-cartao hover:bg-muted"><Images aria-hidden className="size-5 text-muted-foreground" />Trazer linhas antigas do papel<ChevronRight aria-hidden className="ml-auto size-5 text-muted-foreground" /></Link>
    </>
  )
}
