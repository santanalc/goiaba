'use client'
import { anteriores, faixa, naoOlhou, valendo, type Observacao } from '@goiaba/regras'
import { Botao } from '@goiaba/ui/botao'
import { Escolha } from '@goiaba/ui/escolha'
import { Aviso } from '@goiaba/ui/superficie'
import { Check, ImageIcon, NotebookPen, ScanText, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useDiario, type Mensagem } from '@/components/diario'
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item'
import { Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceIcon, TraceLine, TraceTitle } from '@/components/ui/trace'

const SANGUE = { H: 'intenso', M: 'moderado', L: 'leve', VL: 'muito leve', B: 'marrom' }
const DOR = { AP: 'barriga', RAP: 'lado direito', LAP: 'lado esquerdo' }

/** Cada resposta que importa, com null no que ainda não se sabe. */
const respostas = (o: Observacao): [string, string | null][] => [
  ['Sensação', o.sensacao === 'não sei' ? null : o.sensacao],
  ['Escorregou', o.lubrificante === null ? null : o.lubrificante ? 'sim' : 'não'],
  ['Muco', o.muco === 'não sei' ? null : o.muco],
  ...(o.muco === 'sim' ? [['Esticou', o.estica_cm === null ? null : faixa(o.estica_cm)], ['Cor', o.cor], ...(o.textura ? [['Textura', o.textura]] : [])] as [string, string | null][] : []),
  ...(o.sangue ? [['Sangramento', SANGUE[o.sangue]] as [string, string]] : []),
  ...(o.dor ? [['Dor', DOR[o.dor]] as [string, string]] : []),
  ...(o.relacao ? [['Relação', 'sim'] as [string, string]] : []),
]

const Respostas = ({ linhas }: { linhas: [string, string | null][] }) => (
  <dl className="w-full space-y-1.5">
    {linhas.map(([k, v]) => (
      <div key={k} className="flex items-center justify-between gap-4 text-sm">
        <dt className="text-muted-foreground">{k}</dt>
        <dd className="font-bold text-foreground">{v ?? 'não sei'}</dd>
      </div>
    ))}
  </dl>
)

const NA_FRASE: Record<string, string> = { Escorregou: 'se escorregou', Esticou: 'quanto esticou' }
const juntas = (ks: string[]) => new Intl.ListFormat('pt-BR').format(ks.map((k) => NA_FRASE[k] ?? k.toLowerCase()))

/** O que foi visto na foto, e o que uma foto não mostra. */
function LeituraFoto({ lido, sangue }: { lido?: Observacao; sangue?: boolean }) {
  const linha = <TraceLine><TraceIcon><ImageIcon /></TraceIcon><TraceTitle>{lido ? 'Olhou sua foto' : 'Não conseguiu ler a foto'}</TraceTitle></TraceLine>
  if (!lido) return <Trace className="-my-1">{linha}</Trace>
  const viu = [lido.muco === 'sim' && (lido.cor ? `muco ${lido.cor}` : 'muco, sem certeza da cor'), sangue && 'algo que parece sangue'].filter((x) => x !== false && x !== undefined)
  return (
    <Trace className="-my-2">
      <TraceCollapsible>
        <TraceCollapsibleTrigger className="min-h-11">{linha}</TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="mt-0">
          <p>{viu.length ? `Viu: ${juntas(viu as string[])}.` : 'Não viu muco nem sangue.'}</p>
          <p>Uma foto não mostra a sensação, se escorregou nem quanto esticou. Por isso eu pergunto.</p>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  )
}

/** O que o agente fez com a frase (Trace). Abre para ver o que ele achou e o que faltou. */
export function Leitura({ m }: { m: Mensagem }) {
  if (m.daFoto) return <LeituraFoto lido={m.lido} sangue={m.perguntarFluxo} />
  const linha = <TraceLine><TraceIcon><ScanText /></TraceIcon><TraceTitle>Leu sua frase</TraceTitle></TraceLine>
  if (!m.lido || (naoOlhou(m.lido) && !m.perguntarFluxo)) return <Trace className="-my-1">{linha}</Trace>
  const rs = respostas(m.lido)
  const achou = [...rs.filter(([, v]) => v !== null).map(([k]) => k), ...(m.perguntarFluxo ? ['Sangramento'] : [])]
  const faltou = [...rs.filter(([, v]) => v === null).map(([k]) => k), ...(m.perguntarFluxo ? ['força do fluxo'] : [])]
  return (
    <Trace className="-my-2">
      <TraceCollapsible>
        <TraceCollapsibleTrigger className="min-h-11">{linha}</TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="mt-0">
          <p>Achou: {juntas(achou)}.</p>
          {faltou.length > 0 && <p>Você não disse: {juntas(faltou)}. Por isso eu pergunto.</p>}
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  )
}

/** O pedido de confirmação (Confirmation): o que o app entendeu da frase. O que ela não disse vira pergunta, com "Não sei" marcado: é o que será guardado se ela não mudar. Da foto, tudo vira pergunta, e o que foi visto vem marcado. */
export function Proposta({ m }: { m: Mensagem }) {
  const { diario, guardar, abrir, mudarMensagens } = useDiario()
  const o = m.proposta!
  const [ditas] = useState(() => new Set(m.daFoto ? [] : respostas(m.lido ?? o).filter(([, v]) => v !== null).map(([k]) => k)))
  const [semOlhar] = useState(naoOlhou(o) && !m.perguntarFluxo && !m.daFoto)
  const [semSangue, setSemSangue] = useState(false) // só na foto: o que parecia sangue não era
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const mudar = (x: Partial<Mensagem>) => mudarMensagens((ms) => ms.map((y) => (y.id === m.id ? { ...y, ...x } : x.estado && y.id === m.daFoto ? { ...y, foto: 'apagada' } : y))) // respondida, a foto some
  const responder = (x: Partial<Observacao>) => mudar({ proposta: { ...o, ...x } })
  const esperando = m.estado === 'esperando'
  // Já está guardada ou descartada; o cartão só termina de sair antes de virar linha. Ao voltar para a aba, nada se repete.
  const [chegouRespondida] = useState(!esperando)
  const [saiu, setSaiu] = useState(!esperando)
  useEffect(() => {
    if (esperando || saiu) return
    const t = setTimeout(() => setSaiu(true), 160)
    return () => clearTimeout(t)
  }, [esperando, saiu])
  const entrada = chegouRespondida ? '' : 'entra [--dura:220ms] [--from:-6px]'
  const perguntar = (k: string) => !semOlhar && !ditas.has(k) && respostas(o).some(([n]) => n === k)
  const faltaFluxo = !!m.perguntarFluxo && !o.sangue && !semSangue
  const semResposta = !!m.daFoto && naoOlhou(o) // ela olhou: guardar tudo em “não sei” diria “não olhei”
  const nome = (k: string) => `${m.id}${k}`
  const linhas = respostas(o).filter(([k]) => ditas.has(k))
  // O que está valendo agora no diário: ela pode ter ajustado antes de guardar ou corrigido depois.
  const r = m.registro
  const vale = r && valendo(diario, r.dia).find((x) => x.id === r.id || anteriores(diario, x).some((a) => a.id === r.id))

  const confirmar = async () => {
    setOcupado(true)
    setErro('')
    try { mudar({ registro: await guardar({ campos: o, origem: m.daFoto ? 'foto' : 'frase' }), estado: 'guardada' }) } catch (e) { setErro((e as Error).message); setOcupado(false) }
  }

  // Respondido, o pedido volta a ser uma linha do que aconteceu.
  if (saiu && m.estado === 'descartada') return <Trace className={entrada}><TraceLine><TraceIcon><X /></TraceIcon><TraceTitle>Descartada. Nada foi guardado.</TraceTitle></TraceLine></Trace>
  if (saiu) return (
    <Trace className={entrada}>
      <TraceCollapsible>
        <TraceCollapsibleTrigger className="min-h-11"><TraceLine className="font-semibold text-foreground"><TraceIcon className="text-primary"><Check strokeWidth={3} /></TraceIcon><TraceTitle>Guardada no diário</TraceTitle></TraceLine></TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="mt-0 max-w-xs">
          {!vale ? <p>Você anulou esta observação depois.</p> : naoOlhou(vale.campos) ? <p className="font-semibold text-foreground">Não olhei</p> : <Respostas linhas={respostas(vale.campos)} />}
          {vale && <Botao variante="texto" className="-ml-3 px-3!" onClick={() => abrir({ dia: vale.dia, corrige: vale })}>Corrigir</Botao>}
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  )

  return (
    <Item render={<section aria-label="O que entendi" />} inert={!esperando} variant="outline" className={`max-w-md rounded-xl border-2 border-dashed border-input bg-card p-4 ${esperando ? '' : 'recolhe'}`}>
      <ItemMedia variant="icon" className="text-primary"><NotebookPen className="size-6" /></ItemMedia>
      <ItemContent>
        <ItemTitle className="text-base font-bold">Guardar no diário?</ItemTitle>
        <ItemDescription>{semResposta ? 'Responda o que souber. ' : ''}Só entra se você confirmar.</ItemDescription>
      </ItemContent>
      <ItemActions><Botao variante="texto" className="-mr-3 px-3!" disabled={ocupado || faltaFluxo} onClick={() => abrir({ campos: o, aoGuardar: (registro) => mudar({ registro, estado: 'guardada' }) })}>Ajustar</Botao></ItemActions>
      {semOlhar ? <p className="font-semibold">Não olhei</p> : linhas.length > 0 && <Respostas linhas={linhas} />}
      {!semOlhar && (
        <div className="w-full space-y-4 border-t pt-4 empty:hidden">
          {m.perguntarFluxo && <Escolha nome={nome('g')} pergunta={m.daFoto ? 'Parece sangue. Como estava o fluxo?' : 'Como estava o fluxo?'} valor={o.sangue ?? (semSangue ? 'nenhum' : undefined)} aoEscolher={(v) => { setSemSangue(v === 'nenhum'); responder({ sangue: v === 'nenhum' ? null : v }) }} opcoes={[...(m.daFoto ? [{ valor: 'nenhum' as const, rotulo: 'Não era sangue' }] : []), { valor: 'VL', rotulo: 'Muito leve' }, { valor: 'L', rotulo: 'Leve' }, { valor: 'M', rotulo: 'Moderado' }, { valor: 'H', rotulo: 'Intenso' }, { valor: 'B', rotulo: 'Marrom' }]} />}
          {perguntar('Sensação') && <Escolha nome={nome('s')} pergunta="Ao se limpar, a sensação era" valor={o.sensacao} aoEscolher={(sensacao) => responder({ sensacao })} opcoes={[{ valor: 'seca', rotulo: 'Seca' }, { valor: 'úmida', rotulo: 'Úmida' }, { valor: 'molhada', rotulo: 'Molhada' }, { valor: 'brilhante', rotulo: 'Brilhante' }, { valor: 'não sei', rotulo: 'Não sei' }]} />}
          {perguntar('Escorregou') && <Escolha nome={nome('l')} pergunta="O papel escorregou?" valor={o.lubrificante} aoEscolher={(lubrificante) => responder({ lubrificante })} opcoes={[{ valor: true, rotulo: 'Sim' }, { valor: false, rotulo: 'Não' }, { valor: null, rotulo: 'Não sei' }]} />}
          {perguntar('Muco') && <Escolha nome={nome('m')} pergunta="Tinha muco?" valor={o.muco} aoEscolher={(muco) => responder({ muco, ...(muco !== 'sim' && { estica_cm: null, cor: null, textura: null }) })} opcoes={[{ valor: 'sim', rotulo: 'Sim' }, { valor: 'não', rotulo: 'Não' }, { valor: 'não sei', rotulo: 'Não sei' }]} />}
          {perguntar('Esticou') && <Escolha nome={nome('e')} pergunta="Quanto esticou entre os dedos?" valor={o.estica_cm} aoEscolher={(estica_cm) => responder({ estica_cm })} opcoes={[{ valor: 0.5, rotulo: 'Até 0,5 cm' }, { valor: 2, rotulo: '1 a 2 cm' }, { valor: 2.5, rotulo: '2,5 cm ou mais' }, { valor: null, rotulo: 'Não sei' }]} />}
          {perguntar('Cor') && <Escolha nome={nome('c')} pergunta="Que cor era?" valor={o.cor} aoEscolher={(cor) => responder({ cor })} opcoes={[{ valor: 'transparente', rotulo: 'Transparente' }, { valor: 'branco com transparente', rotulo: 'Branco com transparente' }, { valor: 'branco turvo', rotulo: 'Branco turvo' }, { valor: 'amarelo', rotulo: 'Amarelo' }, { valor: null, rotulo: 'Não sei' }]} />}
        </div>
      )}
      {erro && <div className="w-full"><Aviso tom="erro">{erro}</Aviso></div>}
      <ItemActions className="grid w-full grid-cols-2">
        <Botao variante="suave" disabled={ocupado} onClick={() => mudar({ estado: 'descartada' })}>Descartar</Botao>
        <Botao ocupado={ocupado} disabled={faltaFluxo || semResposta} onClick={confirmar}>{ocupado ? 'Guardando…' : erro ? 'Tentar de novo' : 'Está certo'}</Botao>
      </ItemActions>
    </Item>
  )
}
