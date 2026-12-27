'use client'
import { comecos, comparar, diaMes, fechosAntigos, fechoDe, importadoDe, longa, porque, somar, traduzir, valendo } from '@goiaba/regras'
import { Adesivo, nomeAdesivo } from '@goiaba/ui/adesivo'
import { Botao, botao } from '@goiaba/ui/botao'
import { Aviso, Cartao, Vazio } from '@goiaba/ui/superficie'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import Link from 'next/link'
import { notFound, useRouter } from 'next/navigation'
import { useState } from 'react'
import { useDiario } from '@/components/diario'
import { Topo } from '@/components/navegacao'
import { FolhaPapel } from '@/components/folha-papel'
import { Observacoes } from '@/components/observacoes'

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** A linha da ficha começa onde ela diz: o app não adivinha que um sangramento é menstruação. */
function ComecoDeLinha({ data }: { data: string }) {
  const { diario, marcarLinha, avisar } = useDiario()
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const comeca = comecos(diario).includes(data)
  const mudar = async () => {
    setOcupado(true)
    setErro('')
    try { await marcarLinha(data, comeca); avisar(comeca ? 'Pronto: a linha não começa mais aqui.' : `Linha nova desde ${diaMes(data)}.`) } catch (e) { setErro((e as Error).message) }
    setOcupado(false)
  }
  return (
    <div className="border-t p-5 text-sm">
      <h2 className="text-base font-bold">{comeca ? 'Uma linha da ficha começa aqui' : 'Linha da ficha'}</h2>
      <p className="mt-1 text-muted-foreground">A menstruação começa uma linha nova. Sangramento no meio da linha conta mais 3 dias.</p>
      {erro && <div className="mt-3"><Aviso tom="erro">{erro}</Aviso></div>}
      <Botao variante="contorno" className="mt-3" ocupado={ocupado} onClick={mudar}>{comeca ? 'Desfazer começo da linha' : 'Começar linha nova aqui'}</Botao>
    </div>
  )
}

export function Dia({ data }: { data: string }) {
  const { diario, dias, abrir, importar, avisar } = useDiario()
  const [corrigindo, setCorrigindo] = useState({ vez: 0, aberta: false })
  const [saindo, setSaindo] = useState(false)
  const rota = useRouter()
  const d = dias.find((x) => x.dia === data)
  if (!d && saindo) return null // ela limpou o dia mais antigo: ele sai da ficha antes de a tela mudar
  if (!d) notFound()
  const doPapel = importadoDe(diario, data)
  const fecho = fechoDe(diario, data)
  const antigos = fechosAntigos(diario, data)
  const tem = valendo(diario, data).length > 0
  // Conta de novo agora: uma linha importada depois pode ter mudado o que as regras dariam aqui.
  const discorda = d.importado ? comparar(fecho!.papel, d.sugestao).filter((x) => x !== 'código') : []
  const vizinho = (n: number) => {
    const v = somar(data, n)
    const Icone = n < 0 ? ChevronLeft : ChevronRight
    return dias.some((x) => x.dia === v) ? <Link href={`/dia/${v}`} aria-label={diaMes(v)} className={botao({ variante: 'suave', tamanho: 'icone' })}><Icone aria-hidden className="size-6" /></Link> : <span className="size-12" />
  }
  return (
    <div className="mx-auto max-w-4xl">
      <Topo titulo={maiuscula(longa(data))} voltar={{ href: '/ficha', rotulo: 'Ficha' }} acao={<div className="flex gap-2 max-[24rem]:order-first max-[24rem]:w-full">{vizinho(-1)}{vizinho(1)}</div>}>Dia {d.n} da linha</Topo>
      <div className="grid items-start gap-5 md:grid-cols-2">
        <Cartao className="p-5">
          {d.fechado ? (
            <>
              <div className="flex items-center gap-5">
                <Adesivo tipo={d.adesivo} marca={d.marca} tamanho="g" />
                <div>
                  <p className="numeros text-xl font-extrabold">{d.codigo || 'Sem código'}</p>
                  <p className="text-sm text-muted-foreground">{maiuscula(nomeAdesivo(d.adesivo, d.marca))}</p>
                </div>
              </div>
              <p className="mt-4">{traduzir(d.codigo)}.</p>
              {d.importado ? (
                <>
                  <p className="mt-5 text-sm text-muted-foreground">Veio da sua ficha de papel. O código, o adesivo e a contagem são os de lá.</p>
                  {discorda.length > 0 && <div className="mt-4"><Aviso>Pelas regras do app seria {nomeAdesivo(d.sugestao.adesivo, d.sugestao.marca)}. Diferença em: {discorda.join(', ')}. Ficou o que você pôs no papel.</Aviso></div>}
                </>
              ) : (
                <>
                  <h2 className="mt-5 font-bold">Por que este adesivo</h2>
                  <ul className="mt-1 space-y-1 text-sm">{porque(diario, d).map((p) => <li key={p}>{p}</li>)}</ul>
                </>
              )}
              {!d.importado && !!fecho?.diferente.length && (
                <div className="mt-5"><Aviso>No papel estava <b className="numeros">{fecho.papel.codigo || 'sem código'}</b>, {nomeAdesivo(fecho.papel.adesivo, fecho.papel.marca)}. Diferença em: {fecho.diferente.join(', ')}. Ficou o que {fecho.ficou === 'app' ? 'o app sugeriu' : 'você pôs no papel'}.</Aviso></div>
              )}
            </>
          ) : tem ? (
            <Vazio titulo="Dia aberto" acao={<Link href={`/fechar/${data}`} className={botao()}>Fechar o dia</Link>}>O código e o adesivo aparecem depois que você fechar o dia.</Vazio>
          ) : (
            <Vazio titulo="Sem registro">Dia sem registro fica sem adesivo e não conta como seco. Se você lembrar com certeza, ainda dá para anotar.</Vazio>
          )}
          {antigos.length > 0 && (
            <div className="mt-5 border-t pt-4 text-sm text-muted-foreground">
              <h2 className="font-bold text-foreground">{antigos.every((f) => f.ficou === 'importado') ? (d.importado || !doPapel ? 'Antes de corrigir' : 'Na ficha de papel') : 'Antes de reabrir'}</h2>
              <ul className="mt-1 space-y-1">{antigos.map((f, i) => <li key={i}>No papel: <b className="numeros">{f.papel.codigo || 'sem código'}</b>, {nomeAdesivo(f.papel.adesivo, f.papel.marca)}. {f.ficou === 'importado' ? 'Importado da ficha.' : f.diferente.length ? `Diferença em: ${f.diferente.join(', ')}.` : 'Igual ao app.'}</li>)}</ul>
            </div>
          )}
          {doPapel && <Botao variante="contorno" className="mt-4" onClick={() => setCorrigindo((c) => ({ vez: c.vez + 1, aberta: true }))}>Corrigir o que veio do papel</Botao>}
        </Cartao>
        <Cartao className="overflow-hidden" aria-label="Observações do dia">
          {tem && <h2 className="px-4 pt-4 pb-1 font-bold">Observações</h2>}
          {tem && <Observacoes dia={data} />}
          <div className="border-t p-3 first:border-0"><Botao variante="texto" className="w-full" onClick={() => abrir({ dia: data })}><Plus aria-hidden className="size-5" />Anotar neste dia</Botao></div>
          <ComecoDeLinha key={data} data={data} />
        </Cartao>
      </div>
      {doPapel && (
        <FolhaPapel aberta={corrigindo.aberta} chave={corrigindo.vez} aoFechar={() => setCorrigindo((c) => ({ ...c, aberta: false }))} titulo={`Papel de ${diaMes(data)}`} inicial={doPapel} acao="Guardar correção"
          aoConcluir={async (papel) => {
            const limpou = !papel.codigo && !papel.adesivo && !papel.marca
            setSaindo(limpou)
            await importar({ linha: null, dias: [{ dia: data, papel }] })
            setCorrigindo((c) => ({ ...c, aberta: false }))
            avisar(limpou ? 'O que veio do papel saiu deste dia.' : 'Corrigido. O que estava antes continua no histórico do dia.')
            if (limpou) rota.push('/ficha')
          }} />
      )}
    </div>
  )
}
