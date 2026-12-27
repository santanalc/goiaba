import { DUVIDAS } from '@goiaba/regras'
import { Cartao } from '@goiaba/ui/superficie'
import { ChevronDown } from 'lucide-react'
import { Fontes } from '@/components/fontes'
import { Topo } from '@/components/navegacao'

export default function Duvidas() {
  return (
    <div className="mx-auto max-w-2xl">
      <Topo titulo="Dúvidas" voltar={{ href: '/ajustes', rotulo: 'Ajustes' }}>Resumos do método, cada um com a fonte. Nenhuma instrutora revisou estes textos.</Topo>
      <Cartao className="divide-y overflow-hidden">
        {Object.entries(DUVIDAS).map(([id, { pergunta, resposta, fontes }]) => (
          <details key={id} className="desdobra group">
            <summary className="flex min-h-14 items-center gap-3 px-5 py-3 font-semibold hover:bg-muted">
              <span className="flex-1">{pergunta}</span><ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" />
            </summary>
            <div className="space-y-2 px-5 pb-3">
              {resposta.map((r) => <p key={r}>{r}</p>)}
              <Fontes fontes={fontes} />
            </div>
          </details>
        ))}
      </Cartao>
    </div>
  )
}
