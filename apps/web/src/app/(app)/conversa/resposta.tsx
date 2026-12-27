'use client'
import { consultar, curta, DUVIDAS } from '@goiaba/regras'
import { botao } from '@goiaba/ui/botao'
import { BookOpen, CalendarSearch } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { useDiario, type Mensagem } from '@/components/diario'
import { Fontes } from '@/components/fontes'
import { Bubble, BubbleContent } from '@/components/ui/bubble'
import { Message, MessageContent } from '@/components/ui/message'
import { Trace, TraceIcon, TraceLine, TraceTitle } from '@/components/ui/trace'

const CABEM = 6 // botões de dia num balão, antes de mandar para a ficha

const Passo = ({ icone, children }: { icone: ReactNode; children: string }) => <Trace className="-my-1"><TraceLine><TraceIcon>{icone}</TraceIcon><TraceTitle>{children}</TraceTitle></TraceLine></Trace>
const Texto = ({ titulo, linhas }: { titulo: string; linhas: string[] }) => <><b className="block">{titulo}</b>{linhas.map((l) => <span key={l} className="mt-1.5 block">{l}</span>)}</>
const verDuvidas = <Link href="/duvidas" className={botao({ variante: 'texto', className: '-ml-3 self-start px-3!' })}>Ver todas as dúvidas</Link>

/** Fala do agente: balão claro à esquerda, com o que ele fez antes e o que ele pede depois. */
export const Fala = ({ children, antes, depois }: { children: ReactNode; antes?: ReactNode; depois?: ReactNode }) => (
  <Message className="entra">
    <MessageContent>
      {antes}
      <Bubble variant="secondary" className="max-w-[85%]"><BubbleContent><span className="sr-only">Goiaba: </span>{children}</BubbleContent></Bubble>
      {depois}
    </MessageContent>
  </Message>
)

/** Consulta ou dúvida. A IA só escolheu qual: o texto sai dos registros dela ou da lista com fonte. */
export function Resposta({ m }: { m: Mensagem }) {
  const { diario } = useDiario()
  if (m.consulta) {
    const { titulo, linhas, dias } = consultar(m.consulta.pedido, diario, m.consulta.hoje)
    return (
      <Fala antes={<Passo icone={<CalendarSearch />}>Procurou no diário</Passo>} depois={dias.length > 0 && (
        <nav aria-label="Dias desta resposta" className="flex max-w-md flex-wrap gap-2">
          {dias.slice(-CABEM).map((d) => <Link key={d} href={`/dia/${d}`} className={botao({ variante: 'contorno', className: 'numeros bg-card px-4!' })}><span className="sr-only">Abrir dia </span>{curta(d)}</Link>)}
          {dias.length > CABEM && <Link href="/ficha" className={botao({ variante: 'texto', className: 'px-3!' })}>Ver os {dias.length} na ficha</Link>}
        </nav>
      )}><Texto titulo={titulo} linhas={linhas} /></Fala>
    )
  }
  if (!m.duvida) return <Fala depois={verDuvidas}>Ainda não sei responder essa, e prefiro não inventar. Veja as dúvidas que já têm resposta, ou leve a pergunta para uma instrutora.</Fala>
  const { pergunta, resposta, fontes } = DUVIDAS[m.duvida]
  return <Fala antes={<Passo icone={<BookOpen />}>Procurou nas dúvidas</Passo>} depois={<div className="flex flex-col"><Fontes fontes={fontes} />{verDuvidas}</div>}><Texto titulo={pergunta} linhas={resposta} /></Fala>
}
