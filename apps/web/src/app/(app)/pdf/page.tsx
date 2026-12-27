'use client'
import { curta, diaMes, traduzir, valendo } from '@goiaba/regras'
import { Adesivo } from '@goiaba/ui/adesivo'
import { Botao } from '@goiaba/ui/botao'
import { Campo, Marcar } from '@goiaba/ui/campo'
import { Cartao } from '@goiaba/ui/superficie'
import { FileDown } from 'lucide-react'
import { useState } from 'react'
import { useDiario } from '@/components/diario'
import { Topo } from '@/components/navegacao'

const ano = (d: string) => d.slice(0, 4)

export default function Pdf() {
  const { diario, dias, hoje } = useDiario()
  const primeiro = dias[0]!.dia
  const [de, setDe] = useState(dias.find((d) => d.linha === hoje.linha)!.dia)
  const [ate, setAte] = useState(hoje.dia)
  const [relacoes, setRelacoes] = useState(false)
  const [notas, setNotas] = useState(false)
  const invertido = !!de && !!ate && de > ate
  const lista = invertido || !de || !ate ? [] : dias.filter((d) => d.dia >= de && d.dia <= ate)
  const semRelacao = (c: string) => (relacoes ? c : c.split(' ').filter((p) => p !== 'I').join(' '))

  return (
    <div className="lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-10">
      <div className="nao-imprime">
        <Topo titulo="PDF da ficha" voltar={{ href: '/ficha', rotulo: 'Ficha' }}>Escolha o período e confira o que vai sair.</Topo>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="De" type="date" min={primeiro} max={hoje.dia} value={de} onChange={(e) => setDe(e.target.value)} />
          <Campo rotulo="Até" type="date" min={primeiro} max={hoje.dia} value={ate} onChange={(e) => setAte(e.target.value)} />
        </div>
        {invertido && <p role="alert" className="mt-2 text-sm font-semibold text-destructive">A data final vem antes da inicial. Troque uma das duas.</p>}
        <div className="mt-4 divide-y border-y">
          <Marcar rotulo="Incluir relações" ajuda="Desmarcado, nenhum sinal delas aparece." checked={relacoes} onChange={(e) => setRelacoes(e.target.checked)} />
          <Marcar rotulo="Incluir notas pessoais" ajuda="São as suas anotações livres." checked={notas} onChange={(e) => setNotas(e.target.checked)} />
        </div>
        <Botao tamanho="grande" className="mt-5 w-full" disabled={!lista.length} onClick={() => window.print()}><FileDown aria-hidden className="size-5" />Gerar PDF de {lista.length} {lista.length === 1 ? 'dia' : 'dias'}</Botao>
      </div>

      <Cartao className="imprime mt-8 p-5 lg:mt-8" aria-label="Prévia do PDF">
        <h2 className="text-lg font-bold">Ficha de observações</h2>
        <p className="text-sm text-muted-foreground">{lista.length ? `${diaMes(lista[0]!.dia)}${ano(lista[0]!.dia) === ano(lista.at(-1)!.dia) ? '' : ` de ${ano(lista[0]!.dia)}`} a ${diaMes(lista.at(-1)!.dia)} de ${ano(lista.at(-1)!.dia)}` : 'Nenhum dia no período'}</p>
        <table className="numeros mt-4 w-full text-left text-sm">
          <thead className="text-muted-foreground"><tr><th scope="col" className="py-2 pr-3 font-semibold">Dia</th><th scope="col" className="py-2 pr-4 font-semibold">Adesivo</th><th scope="col" className="py-2 font-semibold">Código e sentido</th></tr></thead>
          <tbody className="divide-y">
            {lista.map((d) => {
              const c = semRelacao(d.codigo)
              const nota = notas && valendo(diario, d.dia).map((r) => r.nota).filter(Boolean).join(' ')
              return (
                <tr key={d.dia} className="break-inside-avoid border-t align-top">
                  <td className="py-2.5 pr-3 whitespace-nowrap">{curta(d.dia)}<span className="block text-xs text-muted-foreground">dia {d.n}</span></td>
                  <td className="py-2.5 pr-4"><Adesivo tipo={d.adesivo} marca={d.marca} tamanho="p" /></td>
                  <td className="py-2.5">{d.fechado ? <><b>{c}</b><span className="block text-muted-foreground">{traduzir(c)}</span></> : <span className="text-muted-foreground">{d.aberto ? 'Dia aberto' : 'Sem registro'}</span>}{nota && <span className="block">Nota: {nota}</span>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Cartao>
    </div>
  )
}
