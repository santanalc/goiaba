'use client'
import { descrever, diaMes, VAZIA, type Observacao, type Registro } from '@goiaba/regras'
import { Botao } from '@goiaba/ui/botao'
import { caixa, Campo } from '@goiaba/ui/campo'
import { Escolha } from '@goiaba/ui/escolha'
import { Folha } from '@goiaba/ui/folha'
import { ChevronDown } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { useDiario } from './diario'

type Rascunho = Partial<Observacao>
const simNao = [{ valor: true, rotulo: 'Sim' }, { valor: false, rotulo: 'Não' }, { valor: null, rotulo: 'Não sei' }]

function Mais({ titulo, resumo, aberto, children }: { titulo: string; resumo?: string; aberto: boolean; children: ReactNode }) {
  return (
    <details open={aberto || undefined} className="desdobra group border-t">
      <summary className="flex min-h-14 items-center justify-between gap-3">
        <span className="font-bold">{titulo}</span>
        <span className="flex items-center gap-2 text-sm text-muted-foreground">{resumo}<ChevronDown aria-hidden className="size-5 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" /></span>
      </summary>
      <div className="pb-5">{children}</div>
    </details>
  )
}

/** O mesmo formulário na folha do celular e na coluna do computador. */
export function FormRegistro({ dia, corrige, inicial, aoGuardar, colado }: { dia?: string; corrige?: Registro; inicial?: Observacao; aoGuardar?: (r: Registro) => void; colado?: boolean }) {
  const { guardar, hoje } = useDiario()
  const outroDia = !corrige && !!dia && dia !== hoje.dia
  const id = useId()
  const [r, setR] = useState<Rascunho>(corrige?.campos ?? inicial ?? {})
  const [nota, setNota] = useState(corrige?.nota ?? '')
  const [hora, setHora] = useState('')
  const [anulando, setAnulando] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const por = <K extends keyof Observacao>(k: K) => (v: Observacao[K]) => setR((x) => ({ ...x, [k]: v, ...(k === 'muco' && v !== 'sim' ? { estica_cm: null, cor: null, textura: null } : {}) }))
  const respondeu = Object.keys(r).length > 0
  const campos: Observacao = { ...VAZIA, ...r }

  // A folha só fecha quando o banco confirma. Se falhar, tudo o que ela respondeu continua aqui.
  const enviar = async (anulado?: boolean) => {
    setOcupado(true)
    setErro('')
    try {
      const r = await guardar(anulado
        ? { campos: corrige!.campos, nota: corrige!.nota, origem: 'botões', corrige, anulado }
        : { campos, nota: nota.trim(), origem: 'botões', dia, corrige, ...(outroDia && { hora: hora || null }) })
      setR({})
      setNota('')
      setHora('')
      aoGuardar?.(r)
    } catch (e) {
      setErro((e as Error).message)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (respondeu && !anulando && !ocupado) enviar() }} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 pt-1 pb-5">
        {outroDia && <Campo rotulo="Hora" type="time" value={hora} onChange={(e) => setHora(e.target.value)} ajuda="Se não lembrar, deixe em branco." />}
        <Escolha nome={`${id}s`} pergunta="Ao se limpar, a sensação era" valor={r.sensacao} aoEscolher={por('sensacao')}
          opcoes={[{ valor: 'seca', rotulo: 'Seca' }, { valor: 'úmida', rotulo: 'Úmida' }, { valor: 'molhada', rotulo: 'Molhada' }, { valor: 'brilhante', rotulo: 'Brilhante' }, { valor: 'não sei', rotulo: 'Não sei' }]} />
        <Escolha nome={`${id}l`} pergunta="O papel escorregou?" ajuda="Escorregar é o que a ficha chama de lubrificante." valor={r.lubrificante} aoEscolher={por('lubrificante')} opcoes={simNao} />
        <Escolha nome={`${id}m`} pergunta="Tinha muco?" valor={r.muco} aoEscolher={por('muco')}
          opcoes={[{ valor: 'sim', rotulo: 'Sim' }, { valor: 'não', rotulo: 'Não' }, { valor: 'não sei', rotulo: 'Não sei' }]} />
        {r.muco === 'sim' && (
          <div className="entra space-y-6">
            <Escolha nome={`${id}e`} pergunta="Quanto esticou entre os dedos?" ajuda="Entre duas medidas, escolha a maior." valor={r.estica_cm == null ? r.estica_cm : r.estica_cm <= 0.5 ? 0.5 : r.estica_cm <= 2 ? 2 : 2.5}
              aoEscolher={por('estica_cm')} opcoes={[{ valor: 0.5, rotulo: 'Até 0,5 cm' }, { valor: 2, rotulo: '1 a 2 cm' }, { valor: 2.5, rotulo: '2,5 cm ou mais' }, { valor: null, rotulo: 'Não sei' }]} />
            <Escolha nome={`${id}c`} pergunta="Que cor era?" valor={r.cor} aoEscolher={por('cor')}
              opcoes={[{ valor: 'transparente', rotulo: 'Transparente' }, { valor: 'branco com transparente', rotulo: 'Branco com transparente' }, { valor: 'branco turvo', rotulo: 'Branco turvo' }, { valor: 'amarelo', rotulo: 'Amarelo' }, { valor: null, rotulo: 'Não sei' }]} />
            <Escolha nome={`${id}t`} pergunta="Era grudento ou pastoso?" valor={r.textura} aoEscolher={por('textura')}
              opcoes={[{ valor: 'grudento', rotulo: 'Grudento' }, { valor: 'pastoso', rotulo: 'Pastoso' }, { valor: null, rotulo: 'Nenhum dos dois' }]} />
          </div>
        )}
        <div className="border-b">
          <Mais titulo="Sangramento" aberto={!!r.sangue} resumo={r.sangue ? 'Anotado' : undefined}>
            <Escolha nome={`${id}g`} pergunta="Como estava o fluxo?" valor={r.sangue} aoEscolher={por('sangue')}
              opcoes={[{ valor: 'VL', rotulo: 'Muito leve' }, { valor: 'L', rotulo: 'Leve' }, { valor: 'M', rotulo: 'Moderado' }, { valor: 'H', rotulo: 'Intenso' }, { valor: 'B', rotulo: 'Marrom' }, { valor: null, rotulo: 'Não houve' }]} />
          </Mais>
          <Mais titulo="Dor" aberto={!!r.dor} resumo={r.dor ? 'Anotada' : undefined}>
            <Escolha nome={`${id}d`} pergunta="Onde doeu?" valor={r.dor} aoEscolher={por('dor')}
              opcoes={[{ valor: 'AP', rotulo: 'Barriga' }, { valor: 'RAP', rotulo: 'Lado direito' }, { valor: 'LAP', rotulo: 'Lado esquerdo' }, { valor: null, rotulo: 'Não doeu' }]} />
          </Mais>
          <Mais titulo="Relação" aberto={!!r.relacao} resumo={r.relacao ? 'Anotada' : undefined}>
            <Escolha nome={`${id}r`} pergunta="Anotar relação?" ajuda="Fica fora do PDF, a não ser que você marque." valor={r.relacao} aoEscolher={por('relacao')} opcoes={[{ valor: true, rotulo: 'Sim' }, { valor: false, rotulo: 'Não' }]} />
          </Mais>
          <Mais titulo="Nota" aberto={!!nota} resumo={nota ? 'Anotada' : undefined}>
            <label htmlFor={`${id}n`} className="mb-1.5 block text-sm text-muted-foreground">Só para você. Fica fora do PDF, a não ser que você marque.</label>
            <textarea id={`${id}n`} rows={3} maxLength={500} value={nota} onChange={(e) => setNota(e.target.value)} className={caixa} />
          </Mais>
        </div>
      </div>
      <footer className={`border-t bg-inherit px-5 pt-3 ${colado ? 'pb-5' : 'pb-[calc(1rem+env(safe-area-inset-bottom,0px))]'}`}>
        <p aria-live="polite" className="mb-2.5 min-h-[2.9em] text-sm text-muted-foreground">
          {erro ? <strong className="text-destructive">{erro}</strong> : anulando ? 'Anular esta observação? Ela sai da conta do dia e continua no histórico.' : respondeu ? <strong className="text-foreground">{descrever(campos)}.</strong> : 'Responda o que souber. Em branco fica “não sei”, nunca “seca”.'}
        </p>
        <div className="flex gap-2">
          {anulando ? (
            <>
              <Botao variante="contorno" tamanho="grande" autoFocus disabled={ocupado} onClick={() => { setAnulando(false); setErro('') }}>Voltar</Botao>
              <Botao tamanho="grande" className="flex-1" ocupado={ocupado} onClick={() => enviar(true)}>{ocupado ? 'Anulando…' : 'Anular observação'}</Botao>
            </>
          ) : (
            <>
              {corrige && <Botao variante="contorno" tamanho="grande" disabled={ocupado} onClick={() => setAnulando(true)}>Anular</Botao>}
              <Botao type="submit" tamanho="grande" disabled={!respondeu} ocupado={ocupado} className="flex-1">{ocupado ? 'Guardando…' : erro ? 'Tentar de novo' : corrige ? 'Guardar correção' : 'Guardar observação'}</Botao>
            </>
          )}
        </div>
      </footer>
    </form>
  )
}

type Pedido = { dia: string; corrige?: Registro; campos?: Observacao; aoGuardar?: (r: Registro) => void }
export function FolhaRegistro({ pedido, aoFechar }: { pedido: Pedido | null; aoFechar: () => void }) {
  const { hoje } = useDiario()
  // Guarda o último pedido para o conteúdo não sumir enquanto a folha desce.
  const [ultimo, setUltimo] = useState({ n: 0, pedido })
  if (pedido && pedido !== ultimo.pedido) setUltimo((u) => ({ n: u.n + 1, pedido }))
  const p = ultimo.pedido
  const titulo = p?.corrige ? `Corrigir, ${p.corrige.hora ?? 'sem hora'}` : p && p.dia !== hoje.dia ? `Observação de ${diaMes(p.dia)}` : 'Nova observação'
  return (
    <Folha aberta={!!pedido} aoFechar={aoFechar} titulo={titulo}>
      {p && <FormRegistro key={ultimo.n} dia={p.dia} corrige={p.corrige} inicial={p.campos} aoGuardar={(r) => { p.aoGuardar?.(r); aoFechar() }} />}
    </Folha>
  )
}
