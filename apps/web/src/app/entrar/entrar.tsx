'use client'
import { Botao } from '@goiaba/ui/botao'
import { Campo } from '@goiaba/ui/campo'
import { Aviso } from '@goiaba/ui/superficie'
import { ScanFace } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { AtivarFaceId } from '@/components/face-id'
import { Marca } from '@/components/marca'
import { login } from '@/login'

const SEM_REDE = 'Não consegui falar com o servidor. Confira a internet e tente de novo.'
const DEMAIS = 'Foram muitas tentativas seguidas. Espere um minuto e tente de novo.'
const PASSOS = ['inicio', 'email', 'codigo', 'ativar'] as const
type Falha = { status?: number; code?: string }
const semRede = (): { error: Falha } => ({ error: { status: 0 } })
// Carrega o app do zero: a sessão nova precisa chegar ao servidor.
const abrirApp = () => location.assign('/')

export function Entrar() {
  const [passo, setPasso] = useState<(typeof PASSOS)[number]>('inicio')
  const [sentido, setSentido] = useState('') // vazio na chegada: a primeira tela não desliza
  const [email, setEmail] = useState('')
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const ir = (p: typeof passo) => { setErro(''); setSentido(PASSOS.indexOf(p) > PASSOS.indexOf(passo) ? 'avanca' : 'volta'); setPasso(p) }
  const tentar = async (fazer: () => Promise<{ error: Falha | null }>, seDer: () => void, explicar: (e: Falha) => string) => {
    setOcupado(true)
    setErro('')
    const { error } = await fazer().catch(semRede)
    setOcupado(false)
    if (!error) return seDer()
    setErro(error.status === 429 ? DEMAIS : error.status === 0 || (error.status ?? 0) >= 500 ? SEM_REDE : explicar(error))
  }

  const comFace = () => tentar(() => login.signIn.passkey(), abrirApp, () => 'O Face ID não entrou. Tente de novo ou use o código do e-mail.')
  const pedirCodigo = (e: FormEvent) => {
    e.preventDefault()
    if (!ocupado) tentar(() => login.emailOtp.sendVerificationOtp({ email: email.trim(), type: 'sign-in' }), () => { setCodigo(''); ir('codigo') }, () => 'Confira se o e-mail está certo.')
  }
  const comCodigo = (e: FormEvent) => {
    e.preventDefault()
    if (ocupado) return
    if (codigo.length !== 6) return setErro('O código tem 6 números. Confira no e-mail e digite de novo.')
    tentar(() => login.signIn.emailOtp({ email: email.trim(), otp: codigo }), () => ir('ativar'),
      (x) => (x.code === 'TOO_MANY_ATTEMPTS' ? 'Esse código não vale mais. Volte e peça outro.' : 'Código errado ou vencido. Confira no e-mail ou volte e peça outro.'))
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 pt-[env(safe-area-inset-top)] pb-[calc(2rem+env(safe-area-inset-bottom))]">
      <Marca className="mx-auto size-24" />
      <h1 className="mt-6 text-center text-2xl font-extrabold tracking-tight">Goiaba</h1>
      {passo === 'inicio' && (
        <div className={`mt-8 space-y-2 ${sentido}`}>
          {erro && <div className="pb-2"><Aviso tom="erro">{erro}</Aviso></div>}
          <Botao tamanho="grande" className="w-full" ocupado={ocupado} onClick={comFace}>{!ocupado && <ScanFace aria-hidden className="size-6" />}Entrar com Face ID</Botao>
          <Botao variante="texto" tamanho="grande" className="w-full" onClick={() => ir('email')}>Entrar com código do e-mail</Botao>
        </div>
      )}
      {passo === 'email' && (
        <form className={`mt-8 space-y-5 ${sentido}`} onSubmit={pedirCodigo}>
          <Campo rotulo="Seu e-mail" type="email" autoComplete="email" autoCapitalize="none" required autoFocus value={email} onChange={(e) => { setEmail(e.target.value); setErro('') }} erro={erro || undefined} ajuda="Enviamos um código de 6 números se este e-mail tiver acesso." />
          <div className="flex gap-2"><Botao variante="contorno" tamanho="grande" onClick={() => ir('inicio')}>Voltar</Botao><Botao type="submit" tamanho="grande" className="flex-1" ocupado={ocupado}>Enviar código</Botao></div>
        </form>
      )}
      {passo === 'codigo' && (
        <form className={`mt-8 space-y-5 ${sentido}`} onSubmit={comCodigo}>
          <Campo rotulo="Código do e-mail" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} value={codigo} erro={erro || undefined} ajuda="Vale por 10 minutos." onChange={(e) => { setCodigo(e.target.value.replace(/\D/g, '')); setErro('') }} className="numeros w-full min-h-14 rounded-md border border-input bg-card px-4 text-center text-xl! font-bold tracking-[.3em] aria-invalid:border-2 aria-invalid:border-destructive" />
          <div className="flex gap-2"><Botao variante="contorno" tamanho="grande" onClick={() => ir('email')}>Voltar</Botao><Botao type="submit" tamanho="grande" className="flex-1" ocupado={ocupado}>Entrar</Botao></div>
        </form>
      )}
      {passo === 'ativar' && (
        <div className={`mt-8 space-y-2 ${sentido}`}>
          <p className="pb-3 text-center">Pronto, você entrou. Quer usar o Face ID da próxima vez?</p>
          <AtivarFaceId aoAtivar={abrirApp} />
          <Botao variante="texto" tamanho="grande" className="w-full" onClick={abrirApp}>Agora não</Botao>
        </div>
      )}
    </main>
  )
}
