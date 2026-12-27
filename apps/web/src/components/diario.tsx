'use client'
import { diaDeHoje, descrever, fechoDe, ficha, VAZIA, type Consulta, type DiaFicha, type Diario, type Fechamento, type IdDuvida, type Linha, type Observacao, type Papel, type Registro } from '@goiaba/regras'
import { Botao } from '@goiaba/ui/botao'
import { usePathname } from 'next/navigation'
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, explicar, semSessao } from '@/cliente'
import { FolhaRegistro } from './registro'

export type Mensagem = { id: string; de: 'ela' | 'app'; texto: string; /** foto dela, só na memória desta tela. 'apagada' depois que ela confirma ou descarta */ foto?: string; /** resposta a esta foto (id da mensagem dela) */ daFoto?: string; proposta?: Observacao; /** o que o agente leu, antes de ela completar. Sem ele, a foto não deu para ler */ lido?: Observacao; /** o que entrou no diário */ registro?: Registro; perguntarFluxo?: boolean; /** pergunta sobre o diário, com o dia em que ela perguntou */ consulta?: { pedido: Consulta; hoje: string }; /** null = nenhuma resposta com fonte serve */ duvida?: IdDuvida | null; estado?: 'esperando' | 'guardada' | 'descartada' | 'lendo' | 'erro' }
type Novo = { campos: Observacao; nota?: string; origem: Registro['origem']; dia?: string; hora?: string | null; corrige?: Registro; anulado?: boolean }
export type Importacao = { linha: { dia: string; desfeita: boolean } | null; dias: { dia: string; papel: Papel }[] }
type Pedido = { dia: string; corrige?: Registro; campos?: Observacao; aoGuardar?: (r: Registro) => void }

type Contexto = {
  diario: Diario
  dias: DiaFicha[]
  hoje: DiaFicha
  mensagens: Mensagem[]
  mudarMensagens: (f: (m: Mensagem[]) => Mensagem[]) => void
  /** Manda a frase para o agente ler. Com `id`, tenta de novo uma que falhou. */
  enviarFrase: (texto: string, id?: string) => Promise<void>
  /** Manda a foto (data URL de um JPEG) para ser olhada. Ela não vai para o banco. */
  enviarFoto: (foto: string, id?: string) => Promise<void>
  /** As escritas só terminam quando o banco confirma. Se falham, lançam um Error com o que dizer a ela. */
  guardar: (n: Novo) => Promise<Registro>
  fechar: (f: { dia: string; papel: Papel; ficou: 'app' | 'papel'; vista: Papel }) => Promise<Fechamento>
  marcarLinha: (dia: string, desfeita?: boolean) => Promise<Linha>
  /** Uma linha da ficha de papel, já conferida. Entra inteira ou não entra. */
  importar: (i: Importacao) => Promise<void>
  /** dia fechado agora há pouco: o anel preenche o quadrinho uma vez */
  recem: string | null
  limparRecem: () => void
  abrir: (p?: Partial<Pedido>) => void
  avisar: (texto: string, r?: Registro) => void
}
const Ctx = createContext<Contexto | null>(null)
export const useDiario = () => use(Ctx)!

const agora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
/** Junta o que voltou do banco, sem repetir quando o envio foi feito duas vezes. */
const juntar = <T extends { id: string }>(lista: T[], x: T) => (lista.some((y) => y.id === x.id) ? lista : [...lista, x])

export function ProvedorDiario({ inicial, hoje: hojeInicial, children }: { inicial: Diario; hoje: string; children: ReactNode }) {
  const [diario, setDiario] = useState(inicial)
  const [hoje, setHoje] = useState(hojeInicial)
  const [mensagens, mudarMensagens] = useState<Mensagem[]>([])
  const [pedido, setPedido] = useState<Pedido | null>(null)
  const [toast, setToast] = useState<{ n: number; texto: string; registro?: Registro; saindo?: boolean } | null>(null)
  const [recem, setRecem] = useState<string | null>(null)
  const [semRede, setSemRede] = useState(false)
  const semVoltar = ['/', '/conversa'].includes(usePathname())
  const relogio = useRef(diaDeHoje()) // o dia do aparelho na última leitura do banco
  const escritas = useRef(0)
  const tentativas = useRef(new Map<string, string>())

  const recarregar = useCallback(async () => {
    const antes = escritas.current
    const dia = diaDeHoje()
    const lido = await api.diario.ler(undefined, { signal: AbortSignal.timeout(15_000) })
    if (escritas.current !== antes) return // ela guardou algo enquanto isso: a leitura ficou velha
    relogio.current = dia
    setDiario(lido.diario)
    setHoje(lido.hoje)
  }, [])

  useEffect(() => {
    const ver = () => setSemRede(!navigator.onLine)
    ver()
    addEventListener('online', ver)
    addEventListener('offline', ver)
    return () => { removeEventListener('online', ver); removeEventListener('offline', ver) }
  }, [])
  // Voltou para o app ou virou o dia: lê o banco de novo.
  useEffect(() => {
    const ler = () => { if (document.visibilityState === 'visible') recarregar().catch((e) => { if (semSessao(e)) location.assign('/entrar') }) }
    const t = setInterval(() => { if (diaDeHoje() !== relogio.current) ler() }, 30_000)
    document.addEventListener('visibilitychange', ler)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', ler) }
  }, [recarregar])
  const dispensar = () => setToast((t) => t && { ...t, saindo: true })
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(toast.saindo ? () => setToast(null) : dispensar, toast.saindo ? 180 : 7000)
    return () => clearTimeout(t)
  }, [toast])

  const avisar = useCallback((texto: string, registro?: Registro) => setToast((t) => ({ n: (t?.n ?? 0) + 1, texto, registro })), [])

  /** Uma escrita. Se a resposta se perder no caminho, tentar o mesmo de novo usa o mesmo id e não duplica. */
  const escrever = useCallback(async <T,>(conteudo: unknown, fazer: (id: string, o: { signal: AbortSignal }) => Promise<T>): Promise<T> => {
    if (diaDeHoje() !== relogio.current) {
      await recarregar().catch(() => {})
      throw new Error('O dia virou enquanto o app estava aberto. Confira a data e guarde de novo.')
    }
    const chave = JSON.stringify(conteudo)
    const id = tentativas.current.get(chave) ?? crypto.randomUUID()
    tentativas.current.set(chave, id)
    try {
      const r = await fazer(id, { signal: AbortSignal.timeout(15_000) })
      tentativas.current.delete(chave)
      escritas.current++
      return r
    } catch (e) {
      recarregar().catch(() => {})
      throw new Error(explicar(e), { cause: e })
    }
  }, [recarregar])

  const guardar = useCallback(async ({ campos, nota, origem, dia = hoje, hora, corrige, anulado }: Novo) => {
    const dados = { dia: corrige?.dia ?? dia, campos, nota: nota || undefined, origem, corrige: corrige?.id, anulado }
    const reabriu = !!fechoDe(diario, dados.dia)
    const r = await escrever(dados, (id, o) => api.diario.anotar({ ...dados, id, hora: hora !== undefined ? hora : corrige ? corrige.hora : agora() }, o))
    setDiario((d) => ({ ...d, registros: juntar(d.registros, r) }))
    const feito = anulado ? 'Anulada' : corrige?.anulado ? 'Restaurada' : corrige ? 'Corrigida' : 'Guardada'
    // Na conversa a própria linha “Guardada no diário” avisa; o aviso por cima taparia o agente.
    if (origem === 'botões' || reabriu) avisar(reabriu ? `${feito}. O dia voltou a ficar aberto.` : anulado ? 'Anulada. Ela continua no histórico do dia.' : `${feito}: ${descrever(r.campos).toLowerCase()}`, r)
    return r
  }, [avisar, diario, escrever, hoje])

  /** Põe a mensagem dela na conversa, espera a leitura e junta a resposta. Se falhar, a mensagem fica, para tentar de novo. */
  const perguntar = useCallback(async (dela: Pick<Mensagem, 'texto' | 'foto'>, repetida: string | undefined, ler: (id: string, signal: AbortSignal) => Promise<Omit<Mensagem, 'id' | 'de'>>) => {
    const id = repetida ?? crypto.randomUUID()
    const estado = (e: Mensagem['estado']) => (ms: Mensagem[]) => ms.map((m) => (m.id === id ? { ...m, estado: e } : m))
    mudarMensagens((ms) => (repetida ? estado('lendo')(ms) : [...ms, { id, de: 'ela', ...dela, estado: 'lendo' }]))
    try {
      const resposta = await ler(id, AbortSignal.timeout(40_000))
      mudarMensagens((ms) => [...estado(undefined)(ms), { id: crypto.randomUUID(), de: 'app', ...resposta }])
    } catch (e) {
      if (semSessao(e)) location.assign('/entrar')
      mudarMensagens(estado('erro'))
    }
  }, [])

  const enviarFrase = useCallback((texto: string, repetida?: string) => perguntar({ texto }, repetida, async (_, signal) => {
    const lido = await api.frase.ler({ texto }, { signal })
    return !lido
      ? { texto: 'Não entendi essa. Conte a sensação ao se limpar e se havia muco, pergunte sobre o diário, ou toque no + para usar os botões.' }
      : lido.tipo === 'consulta' ? { texto: '', consulta: { pedido: lido.consulta, hoje } }
      : lido.tipo === 'dúvida' ? { texto: '', duvida: lido.duvida }
      : { texto: 'Entendi assim. Confere?', proposta: lido.campos, lido: lido.campos, perguntarFluxo: lido.perguntarFluxo, estado: 'esperando' }
  }), [hoje, perguntar])

  const enviarFoto = useCallback((foto: string, repetida?: string) => perguntar({ texto: '', foto }, repetida, async (id, signal) => {
    const visto = await api.foto.ler({ jpeg: foto.slice(foto.indexOf(',') + 1) }, { signal })
    return {
      texto: !visto ? 'Não deu para ler esta foto. Como foi?'
        : visto.campos.muco !== 'sim' ? 'Não achei muco nesta foto. Isso não quer dizer que não havia. Como foi?'
        : visto.campos.cor ? `Parece muco ${visto.campos.cor}. A luz muda a cor, então confira.` : 'Parece muco, mas a cor não ficou clara. Como foi?',
      proposta: visto?.campos ?? VAZIA, lido: visto?.campos, perguntarFluxo: visto?.perguntarFluxo, daFoto: id, estado: 'esperando',
    }
  }), [perguntar])

  const valor = useMemo<Contexto>(() => {
    const dias = ficha(diario, hoje)
    return {
      diario, dias, hoje: dias.at(-1)!, mensagens, mudarMensagens, enviarFrase, enviarFoto, guardar, avisar, recem, limparRecem: () => setRecem(null),
      fechar: async (f) => {
        const r = await escrever(f, (id, o) => api.diario.fechar({ ...f, id }, o))
        setRecem(f.dia)
        setDiario((d) => ({ ...d, fechamentos: juntar(d.fechamentos, r) }))
        return r
      },
      marcarLinha: async (dia, desfeita = false) => {
        const r = await escrever({ linha: dia, desfeita }, (id, o) => api.diario.linha({ id, dia, desfeita }, o))
        setDiario((d) => ({ ...d, linhas: juntar(d.linhas, r) }))
        return r
      },
      importar: async (i) => setDiario(await escrever(i, (id, o) => api.diario.importar({ ...i, id }, o))),
      abrir: (p) => setPedido({ dia: hoje, ...p }),
    }
  }, [diario, hoje, mensagens, enviarFrase, enviarFoto, guardar, avisar, recem, escrever])

  return (
    <Ctx value={valor}>
      {/* A imagem fica na página desde o começo: sem rede ela não teria como chegar. */}
      <div role="status" className={`nao-imprime sticky top-0 z-30 items-center justify-center gap-4 border-b bg-popover px-5 pt-[calc(env(safe-area-inset-top)+.75rem)] pb-3 text-popover-foreground ${semRede ? 'flex' : 'hidden'}`}>
        <img src="/ilustracoes/sem-conexao.webp" alt="" width={480} height={565} className="h-16 w-auto shrink-0" />
        <p className="max-w-[34ch] text-sm"><b className="block text-base">Sem internet</b>O que você já guardou está salvo. Espere voltar para anotar.</p>
      </div>
      {children}
      <FolhaRegistro pedido={pedido} aoFechar={() => setPedido(null)} />
      {/* Em cima só onde não há botão de voltar. Nas outras telas fica embaixo, acima das abas e da doca. */}
      <div aria-live="polite" className={`nao-imprime pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4 md:top-auto md:bottom-6 ${semVoltar ? 'top-[calc(env(safe-area-inset-top)+.75rem)] [--from:-10px] md:[--from:10px]' : 'bottom-[calc(9.5rem+env(safe-area-inset-bottom))]'}`}>
        {toast && (
          // Tocar no aviso o dispensa.
          <div key={toast.n} inert={toast.saindo} onClick={dispensar} className={`${toast.saindo ? 'sai' : 'entra pointer-events-auto'} flex max-w-md items-center gap-2 rounded-lg bg-aviso py-1.5 pr-4 pl-4 has-[button]:pr-2 text-sm text-aviso-foreground shadow-folha`}>
            <span className="min-w-0 flex-1 py-2">{toast.texto}</span>
            {toast.registro && <Botao variante="texto" className="shrink-0 px-3! text-aviso-foreground! underline underline-offset-4 hover:bg-transparent" onClick={(e) => {
              e.stopPropagation()
              const r = toast.registro!
              dispensar()
              if (r.anulado) guardar({ campos: r.campos, nota: r.nota, origem: 'botões', corrige: r }).catch((x: Error) => avisar(x.message))
              else setPedido({ dia: r.dia, corrige: r })
            }}>{toast.registro.anulado ? 'Desfazer' : 'Corrigir'}</Botao>}
          </div>
        )}
      </div>
    </Ctx>
  )
}
