'use client'
import { diaMes, valendo } from '@goiaba/regras'
import { Botao, botao } from '@goiaba/ui/botao'
import { Aviso } from '@goiaba/ui/superficie'
import { ImageOff, ScanText } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { useDiario } from '@/components/diario'
import { Frase } from '@/components/frase'
import { Marca } from '@/components/marca'
import { Bubble, BubbleContent } from '@/components/ui/bubble'
import { Message, MessageContent } from '@/components/ui/message'
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from '@/components/ui/message-scroller'
import { Trace, TraceIcon, TraceLine, TraceTitle } from '@/components/ui/trace'
import { Leitura, Proposta } from './proposta'
import { Fala, Resposta } from './resposta'

const PARADA = '*:transition-none!'
const EXEMPLOS = ['Úmida, muco branco que esticou 1 cm', 'Quando foi o último dia com muco?', 'O que é o dia ápice?']

/** O agente começa pelo que já sabe do diário. Sai dos registros, não da IA. */
function Abertura() {
  const { diario, dias, hoje } = useDiario()
  // Fixo enquanto a tela está aberta: o que ele já disse não muda depois de ela guardar.
  const [{ n, fechado, pendente }] = useState(() => {
    const ontem = dias.at(-2)
    return { n: valendo(diario, hoje.dia).length, fechado: hoje.fechado, pendente: ontem?.aberto ? ontem.dia : null }
  })
  return (
    <>
      {pendente && <Fala depois={<Link href={`/fechar/${pendente}`} className={botao({ variante: 'suave', className: 'self-start' })}>Fechar {diaMes(pendente)}</Link>}>O dia de ontem ficou aberto. Quer conferir com o papel?</Fala>}
      <Fala>{fechado ? 'Você já fechou o dia de hoje. Se lembrou de algo, escreva: ele reabre para você conferir de novo.' : n === 0 ? 'Oi! Ainda não anotamos nada hoje. Como foi?' : `Oi! Hoje já temos ${n === 1 ? '1 observação' : `${n} observações`}. Como foi agora?`}</Fala>
    </>
  )
}

export default function Conversa() {
  const { mensagens, mudarMensagens, enviarFrase: enviar, enviarFoto, abrir } = useDiario()
  const [jaVistas] = useState(() => new Set(mensagens.map((m) => m.id))) // ao voltar para a aba, só o que é novo se mexe
  const lida = mensagens.find((m) => m.estado === 'lendo')
  const lendo = !!lida
  const ultima = mensagens.at(-1)?.estado
  const estado = lida ? (lida.foto ? 'Olhando sua foto…' : 'Lendo sua frase…') : mensagens.some((m) => m.estado === 'esperando') ? 'Esperando você conferir' : ultima === 'guardada' ? 'Observação guardada' : ultima === 'descartada' ? 'Nada foi guardado' : ''

  return (
    // No celular ocupa o espaço entre o topo e as abas; quem rola é a conversa, não a página.
    <div className="-mx-5 -mb-[calc(6rem+env(safe-area-inset-bottom))] flex h-[calc(100dvh-4rem-1px-env(safe-area-inset-bottom))] flex-col md:-mx-8 md:-mb-12 md:h-dvh">
      {/* Altura fixa: quando o estado aparece, a etiqueta cresce por cima e a conversa não pula. */}
      <header className="relative z-10 flex h-[calc(5.75rem+env(safe-area-inset-top))] shrink-0 flex-col items-center pt-[calc(env(safe-area-inset-top)+.5rem)] [@media(max-height:37rem)]:h-[calc(4.75rem+env(safe-area-inset-top))]">
        <Marca pensando={lendo} className="size-14 [@media(max-height:37rem)]:size-10" />
        <div className="-mt-1 rounded-lg bg-popover px-4 py-1 text-center text-popover-foreground shadow-cartao">
          <h1 className="text-sm font-bold"><span className="sr-only">Conversa com o </span>Goiaba</h1>
          <p role="status" className="text-xs text-muted-foreground empty:hidden">{estado}</p>
        </div>
      </header>
      {/* Sem autoScroll: a resposta começa no topo, para ela ler o que foi entendido antes de chegar em “Está certo”. */}
      <MessageScrollerProvider defaultScrollPosition="last-anchor" scrollPreviousItemPeek={24} scrollEdgeThreshold={48}>
        <MessageScroller className="flex-1">
          <MessageScrollerViewport aria-label="Mensagens">
            <MessageScrollerContent aria-label="Mensagens" aria-busy={lendo} className="mx-auto w-full max-w-2xl gap-5 px-5 pt-7 pb-5 md:px-8">
              <MessageScrollerItem messageId="abertura" className={`flex flex-col gap-3 ${jaVistas.size ? PARADA : ''}`}><Abertura /></MessageScrollerItem>
              {mensagens.map((m) => (
                <MessageScrollerItem key={m.id} messageId={m.id} scrollAnchor={m.de === 'ela'} className={`flex flex-col gap-3 ${jaVistas.has(m.id) ? PARADA : ''}`}>
                  {m.de === 'ela'
                    ? <Message align="end" className="entra"><MessageContent><Bubble align="end" variant="tinted">
                      <BubbleContent className={m.foto && m.foto !== 'apagada' ? 'p-1.5' : ''}>
                        <span className="sr-only">Você: </span>
                        {m.foto === 'apagada' ? <span className="flex items-center gap-2 text-sm"><ImageOff aria-hidden className="size-4" />Foto apagada daqui</span>
                          : m.foto ? <img src={m.foto} alt="Foto que você enviou" className="max-h-60 max-w-full rounded-[1.1rem]" />
                          : m.texto}
                      </BubbleContent>
                    </Bubble></MessageContent></Message>
                    : m.consulta || m.duvida !== undefined ? <Resposta m={m} />
                    : <Fala antes={<Leitura m={m} />} depois={m.proposta && <Proposta m={m} />}>{m.texto}</Fala>}
                  {m.estado === 'lendo' && <Trace className="entra"><TraceLine status="running"><TraceIcon><ScanText /></TraceIcon><TraceTitle>{m.foto ? 'Olhando sua foto' : 'Lendo sua frase'}</TraceTitle></TraceLine></Trace>}
                  {m.estado === 'erro' && <Aviso tom="erro" acao={<>
                    {m.foto && <Botao variante="texto" className="px-3!" disabled={lendo} onClick={() => mudarMensagens((ms) => ms.map((x) => (x.id === m.id ? { ...x, foto: 'apagada', estado: 'descartada' } : x)))}>Apagar foto</Botao>}
                    <Botao variante="contorno" disabled={lendo} onClick={() => (m.foto ? enviarFoto(m.foto, m.id) : enviar(m.texto, m.id))}>Tentar de novo</Botao>
                  </>}>{m.foto ? 'Não consegui olhar agora e nada foi guardado. Sua foto continua nesta tela.' : 'Não consegui ler agora e nada foi guardado. Sua frase continua aqui.'}</Aviso>}
                </MessageScrollerItem>
              ))}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton className="inset-s-auto end-4 translate-x-0 rtl:translate-x-0" />
        </MessageScroller>
      </MessageScrollerProvider>
      <div className="mx-auto w-full max-w-2xl shrink-0 px-4 pt-1 pb-3 md:px-8 md:pb-6">
        {!mensagens.length && (
          <ul aria-label="Exemplos de frase" className="mb-3 flex flex-col items-end gap-2">
            {EXEMPLOS.map((e) => <li key={e}><Botao variante="contorno" className="bg-card px-4! text-left text-balance" onClick={() => enviar(e)}>{e}</Botao></li>)}
          </ul>
        )}
        <Frase aoEnviar={enviar} ocupado={lendo} aoAbrirBotoes={() => abrir()} />
      </div>
    </div>
  )
}
