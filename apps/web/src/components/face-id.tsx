'use client'
import { Botao } from '@goiaba/ui/botao'
import { Aviso } from '@goiaba/ui/superficie'
import { ScanFace } from 'lucide-react'
import { useState } from 'react'
import { login } from '@/login'

/** Guarda a chave deste aparelho. O rosto nunca sai do iPhone: o servidor só recebe a chave pública. */
export function AtivarFaceId({ aoAtivar }: { aoAtivar: () => void }) {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const ativar = async () => {
    setOcupado(true)
    setErro('')
    const { error } = await login.passkey.addPasskey().catch(() => ({ error: { code: '' } }))
    setOcupado(false)
    if (!error) return aoAtivar()
    // O servidor só aceita uma chave nova logo depois do login.
    setErro('code' in error && error.code === 'SESSION_NOT_FRESH' ? 'Por segurança, saia e entre de novo com o código do e-mail antes de ativar.' : 'O Face ID não foi ativado. Toque para tentar de novo.')
  }
  return (
    <div className="space-y-3">
      {erro && <Aviso tom="erro">{erro}</Aviso>}
      <Botao tamanho="grande" className="w-full" ocupado={ocupado} onClick={ativar}>{!ocupado && <ScanFace aria-hidden className="size-6" />}Ativar Face ID neste aparelho</Botao>
    </div>
  )
}
