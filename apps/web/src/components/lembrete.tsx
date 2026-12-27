'use client'
import { Escolha } from '@goiaba/ui/escolha'
import { Aviso, Cartao } from '@goiaba/ui/superficie'
import { useEffect, useState } from 'react'
import { api, explicar } from '@/cliente'

const HORAS = [20, 21, 22, 23] as const
type Hora = (typeof HORAS)[number] | null

const daqui = async () => (await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription()) ?? null
export async function desligarLembrete() {
  const s = await daqui()
  if (!s) return
  await api.lembrete.desligar({ endereco: s.endpoint })
  await s.unsubscribe()
}

/** Um aviso à noite, neste aparelho. No iPhone só existe com o app na tela de início. */
export function CartaoLembrete() {
  const [chave, setChave] = useState('')
  const [hora, setHora] = useState<Hora>()
  const [estado, setEstado] = useState<'' | 'sem suporte' | 'bloqueado' | 'ocupado'>('')
  const [erro, setErro] = useState('')
  useEffect(() => {
    if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return setEstado('sem suporte')
    if (Notification.permission === 'denied') return setEstado('bloqueado')
    daqui().then((s) => api.lembrete.ler({ endereco: s?.endpoint ?? null })).then((r) => { setChave(r.chave); setHora(r.hora as Hora) }).catch(() => setErro('Não consegui ver o lembrete agora. Confira a internet e abra Ajustes de novo.'))
  }, [])

  const escolher = async (nova: Hora) => {
    const antes = hora
    setErro('')
    setEstado('ocupado')
    try {
      // O iPhone só pergunta se o pedido vier direto do toque, por isso ele é a primeira coisa.
      if (nova && (await Notification.requestPermission()) !== 'granted') return setEstado(Notification.permission === 'denied' ? 'bloqueado' : '')
      setHora(nova)
      if (!nova) await desligarLembrete()
      else {
        await navigator.serviceWorker.register('/sw.js')
        const { pushManager } = await navigator.serviceWorker.ready
        const s = (await pushManager.getSubscription()) ?? (await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave }))
        await api.lembrete.ligar({ endereco: s.endpoint, hora: nova })
      }
      setEstado('')
    } catch (e) {
      setHora(antes)
      setEstado('')
      setErro(e instanceof DOMException ? 'Este aparelho não aceitou o lembrete. Tente de novo.' : explicar(e))
    }
  }

  return (
    <Cartao className="mt-5 p-5">
      {estado === 'sem suporte' || estado === 'bloqueado' ? (
        <>
          <h2 className="font-bold">Lembrete à noite</h2>
          <p className="mt-1 text-sm text-muted-foreground">{estado === 'bloqueado'
            ? 'As notificações do Goiaba estão bloqueadas. Libere nos Ajustes do iPhone, em Notificações, e volte aqui.'
            : 'No iPhone, ele só funciona com o Goiaba na tela de início. No Safari, toque em Compartilhar, depois em Adicionar à Tela de Início, e abra por lá.'}</p>
        </>
      ) : (
        <fieldset disabled={hora === undefined || estado === 'ocupado'} aria-busy={estado === 'ocupado' || undefined}>
          <Escolha nome="lembrete" pergunta="Lembrete à noite" valor={hora} aoEscolher={escolher}
            ajuda="Chega na hora escolhida ou até uma hora depois, só se o dia ainda não foi fechado. Na tela bloqueada aparece apenas “Goiaba: Como ficou o dia?”."
            opcoes={[{ valor: null as Hora, rotulo: 'Desligado' }, ...HORAS.map((h) => ({ valor: h as Hora, rotulo: `${h}h` }))]} />
        </fieldset>
      )}
      {erro && <div className="mt-3"><Aviso tom="erro">{erro}</Aviso></div>}
    </Cartao>
  )
}
