'use client'
import { comparar, diaMes, porque, traduzir, valendo, type Papel } from '@goiaba/regras'
import { Adesivo, nomeAdesivo } from '@goiaba/ui/adesivo'
import { Botao } from '@goiaba/ui/botao'
import { Aviso, Cartao, Vazio } from '@goiaba/ui/superficie'
import { Plus } from 'lucide-react'
import { notFound, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useDiario } from '@/components/diario'
import { Topo } from '@/components/navegacao'
import { Observacoes } from '@/components/observacoes'
import { CamposPapel, type Copia } from '@/components/papel'

const PASSOS = ['Conferir o dia', 'Copiar do papel', 'Comparar']

export function Fechar({ data }: { data: string }) {
  const { diario, dias, hoje, abrir, fechar, avisar } = useDiario()
  const rota = useRouter()
  const [passo, setPasso] = useState(0)
  const [sentido, setSentido] = useState('') // vazio na chegada: o primeiro passo não desliza
  const ir = (p: number) => { setSentido(p > passo ? 'avanca' : 'volta'); setPasso(p) }
  const [copia, setCopia] = useState<Copia>({ codigo: '' })
  const titulo = useRef<HTMLHeadingElement>(null)
  const [ocupado, setOcupado] = useState<'app' | 'papel' | null>(null)
  const [erro, setErro] = useState('')
  const d = dias.find((x) => x.dia === data)
  // Cada passo começa do topo, com o foco no título. Na chegada não mexe em nada.
  useEffect(() => { if (sentido) { scrollTo(0, 0); titulo.current?.focus({ preventScroll: true }) } }, [passo, sentido])
  if (!d) notFound()
  const n = valendo(diario, data).length
  const { codigo, adesivo, marca } = copia
  const papel: Papel = { codigo: codigo.trim(), adesivo: adesivo ?? null, marca: marca ?? null }
  const diferente = comparar(papel, d.sugestao)
  const completo = (!!papel.codigo || adesivo === null) && adesivo !== undefined && marca !== undefined

  const confirmar = async (ficou: 'app' | 'papel') => {
    setOcupado(ficou)
    setErro('')
    try {
      const f = await fechar({ dia: data, papel, ficou, vista: d.sugestao })
      avisar(f.diferente.length ? 'Dia fechado. A diferença ficou anotada.' : 'Dia fechado. Papel e app iguais.')
      rota.push(data === hoje.dia ? '/' : `/dia/${data}`)
    } catch (e) {
      setErro((e as Error).message)
      setOcupado(null)
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <Topo titulo={data === hoje.dia ? 'Fechar o dia' : `Fechar ${diaMes(data)}`} voltar={data === hoje.dia ? { href: '/', rotulo: 'Hoje' } : { href: `/dia/${data}`, rotulo: diaMes(data) }}>
        Passo {passo + 1} de 3
        <span aria-hidden className="mt-2 grid grid-cols-3 gap-1.5">{PASSOS.map((p, i) => <span key={p} className="h-1.5 overflow-hidden rounded-full bg-border"><span data-cheio={i <= passo || undefined} className="trecho block h-full bg-primary" /></span>)}</span>
      </Topo>
      {/* Corta o deslize na beira da tela sem criar rolagem, para a doca continuar presa. */}
      <div className="-mx-5 overflow-x-clip px-5">
        <div key={passo} className={sentido}>
          <h2 ref={titulo} tabIndex={-1} className="mt-1 mb-3 text-lg font-bold outline-none">{['Faltou alguma observação?', 'O que você pôs no papel?', diferente.length ? 'Papel e app estão diferentes' : 'Papel e app estão iguais'][passo]}</h2>

          {passo === 0 && (
            <>
              <Cartao className="overflow-hidden">
                {n ? <Observacoes dia={data} /> : <Vazio titulo="Nada anotado">Sem observação, o dia fica sem registro. Ele não vira seco.</Vazio>}
                <div className="border-t p-3"><Botao variante="texto" className="w-full" onClick={() => abrir({ dia: data })}><Plus aria-hidden className="size-5" />Anotar mais uma</Botao></div>
              </Cartao>
              <div className="doca mt-5"><Botao tamanho="grande" className="w-full" disabled={!n} onClick={() => ir(1)}>Não faltou nada</Botao></div>
            </>
          )}

          {passo === 1 && (
            <form onSubmit={(e) => { e.preventDefault(); if (completo) ir(2) }}>
              <p className="mb-5 text-sm text-muted-foreground">Nos primeiros 30 dias, preencha a ficha de papel antes. A sugestão do app só aparece no próximo passo, para não influenciar você.</p>
              <CamposPapel valor={copia} aoMudar={setCopia} />
              <div className="doca mt-7">
                {!completo && <p className="mb-2 text-center text-sm text-muted-foreground">Responda os três para comparar.</p>}
                <div className="flex gap-2">
                <Botao variante="contorno" tamanho="grande" className="bg-card!" onClick={() => ir(0)}>Voltar</Botao>
                <Botao type="submit" tamanho="grande" className="flex-1" disabled={!completo}>Ver a sugestão</Botao>
                </div>
              </div>
            </form>
          )}

          {passo === 2 && (
            <>
              <Cartao className="grid grid-cols-2 divide-x">
                {([['No papel', papel, false], ['Sugestão do app', d.sugestao, true]] as const).map(([nome, p, app]) => (
                  <div key={nome} className="flex flex-col items-center gap-3 px-3 py-5 text-center">
                    <h3 className="text-sm font-bold text-muted-foreground">{nome}</h3>
                    <Adesivo tipo={p.adesivo} marca={p.marca} tamanho="g" rascunho={app} />
                    <p className={`numeros mt-1 text-lg font-extrabold break-words ${diferente.includes('código') ? 'underline decoration-primary decoration-2 underline-offset-4' : ''}`}>{p.codigo || 'sem código'}</p>
                    <p className="text-sm text-muted-foreground">{nomeAdesivo(p.adesivo, p.marca)}</p>
                  </div>
                ))}
              </Cartao>
              {diferente.length > 0 && <div className="mt-4"><Aviso>Diferença em: {diferente.join(', ')}. O app guarda as duas versões.</Aviso></div>}
              <h3 className="mt-5 font-bold">Por que o app sugere isso</h3>
              {d.sugestao.codigo && <p className="mt-1 text-sm">{traduzir(d.sugestao.codigo)}.</p>}
              <ul className="mt-1 space-y-1 text-sm">{porque(diario, d).map((p) => <li key={p}>{p}</li>)}</ul>
              <Botao variante="texto" className="mt-3 w-full" onClick={() => ir(0)}>Rever as observações</Botao>
              {/* Os dois botões pesam igual: o app não empurra para a sugestão dele. */}
              <div className="doca mt-2">
                {erro && <div className="mb-2 rounded-md bg-card"><Aviso tom="erro">{erro}</Aviso></div>}
                {diferente.length ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Botao tamanho="grande" variante="contorno" className="border-primary! bg-card! px-3!" ocupado={ocupado === 'papel'} disabled={ocupado === 'app'} onClick={() => confirmar('papel')}>Manter o papel</Botao>
                    <Botao tamanho="grande" variante="contorno" className="border-primary! bg-card! px-3!" ocupado={ocupado === 'app'} disabled={ocupado === 'papel'} onClick={() => confirmar('app')}>Usar a sugestão</Botao>
                  </div>
                ) : <Botao tamanho="grande" className="w-full" ocupado={!!ocupado} onClick={() => confirmar('app')}>{ocupado ? 'Guardando…' : 'Confirmar e fechar o dia'}</Botao>}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
