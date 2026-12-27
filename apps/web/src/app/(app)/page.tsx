'use client'
import { comecos, diaMes, naoOlhou, somar, valendo, VAZIA, type Observacao } from '@goiaba/regras'
import { Adesivo } from '@goiaba/ui/adesivo'
import { Anel, LegendaAnel } from '@goiaba/ui/anel'
import { Botao, botao } from '@goiaba/ui/botao'
import { Campo } from '@goiaba/ui/campo'
import { Cartao, Vazio } from '@goiaba/ui/superficie'
import { EyeOff, Plus, Repeat2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { useDiario } from '@/components/diario'
import { Frase } from '@/components/frase'
import { Observacoes } from '@/components/observacoes'
import { FormRegistro } from '@/components/registro'

/** O app só sabe o número do dia se souber onde a linha do papel começou. */
function PrimeiraLinha() {
  const { hoje, marcarLinha, avisar } = useDiario()
  const [n, setN] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    if (ocupado) return
    const dia = Number(n)
    if (!Number.isInteger(dia) || dia < 1 || dia > 35) return setErro('Digite um número de 1 a 35, como está no papel.')
    setOcupado(true)
    try { await marcarLinha(somar(hoje.dia, 1 - dia)); avisar(`Certo: hoje é o dia ${dia}.`) } catch (x) { setErro((x as Error).message); setOcupado(false) }
  }
  return (
    <Cartao className="mb-5 p-5">
      <form onSubmit={enviar} noValidate>
        <Campo rotulo="Que dia da linha é hoje no papel?" inputMode="numeric" autoComplete="off" maxLength={2} value={n} erro={erro || undefined} ajuda="A linha começa no primeiro dia da menstruação. Se a ficha começa hoje, é 1." onChange={(e) => { setN(e.target.value.replace(/\D/g, '')); setErro('') }} />
        <Botao type="submit" className="mt-3 w-full" disabled={!n} ocupado={ocupado}>Confirmar o dia</Botao>
      </form>
    </Cartao>
  )
}

export default function Hoje() {
  const { diario, dias, hoje, abrir, guardar, avisar, enviarFrase, recem, limparRecem } = useDiario()
  const rota = useRouter()
  const n = valendo(diario, hoje.dia).length
  const [ocupado, setOcupado] = useState(false)
  const rapido = async (campos: Observacao) => {
    setOcupado(true)
    await guardar({ campos, origem: 'botões' }).catch((e: Error) => avisar(e.message))
    setOcupado(false)
  }
  const repetir = () => {
    const ultima = valendo(diario, hoje.dia).findLast((r) => !naoOlhou(r.campos))
    if (ultima) rapido({ ...ultima.campos, relacao: false })
    else avisar('Ainda não há observação de hoje para repetir.')
  }
  // Fica com o que valia na chegada: só quem acabou de fechar o dia vê o anel encher e o adesivo pousar.
  const [acabouDeFechar] = useState(recem === hoje.dia)
  useEffect(() => () => limparRecem(), []) // eslint-disable-line -- o anel enche só na chegada
  const linha = dias.filter((d) => d.linha === hoje.linha)

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-10">
      <div className="mx-auto w-full max-w-xl">
        <h1 className="pt-[calc(env(safe-area-inset-top)+1rem)] pb-3 text-center text-lg font-bold md:pt-8">Hoje, {diaMes(hoje.dia)}</h1>
        {comecos(diario).length === 0 && <PrimeiraLinha />}
        <div className="flex flex-col">
        <Anel dias={linha.map((d) => d.sinal)} preencher={acabouDeFechar}>
          {hoje.fechado ? (
            <div className={`grid justify-items-center gap-2 ${acabouDeFechar ? 'cola' : ''}`}>
              <Adesivo tipo={hoje.adesivo} marca={hoje.marca} tamanho="g" />
              <p className="numeros font-bold">{hoje.codigo || 'Sem código'}</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">Dia</p>
              <p className="numeros text-3xl font-extrabold">{hoje.n}</p>
              <p className="mt-1 text-sm text-muted-foreground">{n === 0 ? 'Nada anotado' : n === 1 ? '1 observação' : `${n} observações`}</p>
            </>
          )}
        </Anel>
        <div className="mt-3 max-md:[@media(max-height:43rem)]:order-last"><LegendaAnel /></div>

        <Cartao className="mt-5 overflow-hidden max-md:[@media(max-height:43rem)]:mt-3" aria-label="Observações de hoje">
          {n > 0 && (
            <div className="flex items-center justify-between gap-2 border-b py-1 pr-2 pl-4">
              <h2 className="font-bold">Observações</h2>
              {hoje.fechado
                ? <Link href={`/dia/${hoje.dia}`} className={botao({ variante: 'texto', className: 'px-3!' })}>Ver o motivo</Link>
                : <Link href={`/fechar/${hoje.dia}`} className={botao({ variante: 'texto', className: 'px-3!' })}>Fechar o dia</Link>}
            </div>
          )}
          {hoje.fechado && (
            <div className="flex items-center gap-4 border-b px-4 py-3">
              <img src="/ilustracoes/dia-fechado.webp" alt="" width={480} height={634} className="h-18 w-auto shrink-0" />
              <p className="text-sm text-muted-foreground"><b className="block text-base text-foreground">Dia fechado</b>Lembrou de algo? Anote, e o dia reabre para você conferir de novo.</p>
            </div>
          )}
          {n === 0 ? <Vazio imagem={diario.registros.length ? undefined : '/ilustracoes/primeiro-dia.webp'} titulo="Como foi a primeira ida ao banheiro?">Responda pelos botões ou escreva uma frase, como “estava seca, sem muco, não escorregou”.</Vazio> : <Observacoes dia={hoje.dia} />}
        </Cartao>
        </div>

        <div className="doca mt-4 space-y-2">
          {/* Em tela baixa a frase fica só na aba Conversa, para o anel e a lista caberem. */}
          <div className="max-md:[@media(max-height:43rem)]:hidden"><Frase aoEnviar={(t) => { enviarFrase(t); rota.push('/conversa') }} /></div>
          <div className="grid grid-cols-2 gap-2">
            <Botao tamanho="grande" className="col-span-2 lg:hidden" onClick={() => abrir()}><Plus aria-hidden className="size-6" />Registrar</Botao>
            <Botao variante="suave" className="gap-1.5! px-2! whitespace-nowrap max-[22rem]:[&>svg]:hidden" disabled={ocupado} onClick={repetir}><Repeat2 aria-hidden className="size-5" />Igual à última</Botao>
            <Botao variante="suave" className="gap-1.5! px-2! whitespace-nowrap max-[22rem]:[&>svg]:hidden" disabled={ocupado} onClick={() => rapido(VAZIA)}><EyeOff aria-hidden className="size-5" />Não olhei</Botao>
          </div>
        </div>
      </div>

      <Cartao className="sticky top-8 mt-8 hidden h-[calc(100dvh-4rem)] flex-col overflow-hidden lg:flex" aria-label="Nova observação">
        <h2 className="px-5 pt-5 pb-3 text-lg font-bold">Nova observação</h2>
        <FormRegistro colado />
      </Cartao>
    </div>
  )
}
