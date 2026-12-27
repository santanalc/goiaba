'use client'
import { comparar, diaMes, porque, traduzir, valendo, type Marca, type Papel } from '@goiaba/regras'
import { Adesivo, nomeAdesivo, type TipoAdesivo } from '@goiaba/ui/adesivo'
import { Botao } from '@goiaba/ui/botao'
import { Campo } from '@goiaba/ui/campo'
import { Escolha } from '@goiaba/ui/escolha'
import { Aviso, Cartao, Vazio } from '@goiaba/ui/superficie'
import { Plus } from 'lucide-react'
import { notFound, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useDiario } from '@/components/diario'
import { Topo } from '@/components/navegacao'
import { Observacoes } from '@/components/observacoes'

const ADESIVOS: TipoAdesivo[] = ['vermelho', 'bebê branco', 'verde com bebê', 'verde', 'amarelo']
const PASSOS = ['Conferir o dia', 'Copiar do papel', 'Comparar']

export function Fechar({ data }: { data: string }) {
  const { diario, dias, hoje, abrir, fechar, avisar } = useDiario()
  const rota = useRouter()
  const [passo, setPasso] = useState(0)
  const [sentido, setSentido] = useState('') // vazio na chegada: o primeiro passo não desliza
  const ir = (p: number) => { setSentido(p > passo ? 'avanca' : 'volta'); setPasso(p) }
  const [codigo, setCodigo] = useState('')
  const [adesivo, setAdesivo] = useState<TipoAdesivo | null | undefined>()
  const [marca, setMarca] = useState<Marca | null | undefined>()
  const titulo = useRef<HTMLHeadingElement>(null)
  const [ocupado, setOcupado] = useState<'app' | 'papel' | null>(null)
  const [erro, setErro] = useState('')
  const d = dias.find((x) => x.dia === data)
  // Cada passo começa do topo, com o foco no título. Na chegada não mexe em nada.
  useEffect(() => { if (sentido) { scrollTo(0, 0); titulo.current?.focus({ preventScroll: true }) } }, [passo, sentido])
  if (!d) notFound()
  const n = valendo(diario, data).length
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
              <div className="space-y-6">
                <Campo rotulo="Código" placeholder="Ex.: 8C x1" value={codigo} onChange={(e) => setCodigo(e.target.value)} autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} maxLength={40} ajuda="Copie como está no papel. Se lá ficou em branco, deixe em branco e escolha “nenhum”." />
                <fieldset>
                  <legend className="font-bold">Adesivo</legend>
                  <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {[...ADESIVOS, null].map((a) => (
                      <label key={a ?? 'nenhum'} className="aperta relative flex min-h-24 flex-col items-center justify-center gap-2 rounded-lg border border-border bg-card p-2 text-center text-xs font-semibold select-none has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-checked:ring-1 has-checked:ring-primary has-focus-visible:outline-[2.5px] has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
                        <input type="radio" name="adesivo" checked={adesivo === a} onChange={() => setAdesivo(a)} className="absolute inset-0 cursor-pointer opacity-0" />
                        <span aria-hidden><Adesivo tipo={a} tamanho="p" /></span>{a ?? 'nenhum'}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <Escolha nome="marca" pergunta="Marca no adesivo" valor={marca} aoEscolher={setMarca} opcoes={[{ valor: null as Marca | null, rotulo: 'Nenhuma' }, { valor: 'P', rotulo: 'P' }, { valor: '1', rotulo: '1' }, { valor: '2', rotulo: '2' }, { valor: '3', rotulo: '3' }]} />
              </div>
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
