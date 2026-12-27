'use client'
import { Botao } from '@goiaba/ui/botao'
import { Folha } from '@goiaba/ui/folha'
import { Camera } from 'lucide-react'
import { useRef, useState } from 'react'
import { reduzir } from '@/foto'
import { useDiario } from './diario'
import { InputGroupButton } from './ui/input-group'

const AVISADA = 'foto-avisada'

/** Botão da câmera. Antes da primeira foto neste aparelho, diz para onde ela vai. */
export function BotaoFoto({ ocupado }: { ocupado?: boolean }) {
  const { enviarFoto, avisar } = useDiario()
  const entrada = useRef<HTMLInputElement>(null)
  const [aviso, setAviso] = useState(false)
  const escolher = () => entrada.current?.click()
  return (
    <>
      <InputGroupButton size="icon-touch" className="text-foreground" aria-label="Enviar uma foto" disabled={ocupado} onClick={() => (localStorage.getItem(AVISADA) ? escolher() : setAviso(true))}><Camera /></InputGroupButton>
      {/* Sem `capture`: o iPhone deixa escolher entre tirar agora e pegar da galeria. */}
      <input ref={entrada} type="file" accept="image/*" hidden aria-label="Foto" onChange={(e) => {
        const f = e.target.files?.[0]
        e.target.value = '' // a mesma foto pode ser escolhida de novo
        if (f) reduzir(f).then(enviarFoto, () => avisar('Não consegui abrir essa foto. Tente outra.'))
      }} />
      <Folha aberta={aviso} aoFechar={() => setAviso(false)} titulo="Antes da primeira foto">
        <div className="space-y-4 overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <p><b>Fotografe só o papel ou o muco entre os dedos.</b> Nunca o corpo. Luz de janela mostra melhor a cor.</p>
          <ul className="list-disc space-y-2 pl-5 text-sm">
            <li>A foto vai para a Anthropic, a empresa da IA que olha a cor. Ela não usa a foto para treinar e a apaga em até 30 dias. Pode guardar por mais tempo se a lei exigir ou se um filtro de segurança marcar a foto.</li>
            <li>O Goiaba não guarda a foto. Ela some daqui quando você confirma ou descarta.</li>
            <li>Se você escolher da galeria, a original continua na galeria.</li>
          </ul>
          <Botao className="w-full" onClick={() => { localStorage.setItem(AVISADA, 'sim'); setAviso(false); escolher() }}>Entendi, escolher foto</Botao>
        </div>
      </Folha>
    </>
  )
}
