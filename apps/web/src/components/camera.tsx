'use client'
import { Botao } from '@goiaba/ui/botao'
import { Folha } from '@goiaba/ui/folha'
import { Camera } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { reduzir } from '@/foto'
import { useDiario } from './diario'
import { InputGroupButton } from './ui/input-group'

/** Escolhe e reduz uma foto. Na primeira vez neste aparelho, diz o que fotografar e para onde ela vai. */
export function EscolherFoto({ chave, lado, instrucao, treino, sumico, aoEscolher, children }: {
  /** nome no aparelho para "já avisei" */
  chave: string
  /** lado maior, em pixels */
  lado: number
  instrucao: ReactNode
  /** o que a IA faz com ela */
  treino: string
  /** quando ela some da tela */
  sumico: string
  aoEscolher: (foto: string) => void
  children: (abrir: () => void) => ReactNode
}) {
  const { avisar } = useDiario()
  const entrada = useRef<HTMLInputElement>(null)
  const [aviso, setAviso] = useState(false)
  const escolher = () => entrada.current?.click()
  return (
    <>
      {children(() => (localStorage.getItem(chave) ? escolher() : setAviso(true)))}
      {/* Sem `capture`: o iPhone deixa escolher entre tirar agora e pegar da galeria. */}
      <input ref={entrada} type="file" accept="image/*" hidden aria-label="Foto" onChange={(e) => {
        const f = e.target.files?.[0]
        e.target.value = '' // a mesma foto pode ser escolhida de novo
        if (f) reduzir(f, lado).then(aoEscolher, () => avisar('Não consegui abrir essa foto. Tente outra.'))
      }} />
      <Folha aberta={aviso} aoFechar={() => setAviso(false)} titulo="Antes da primeira foto">
        <div className="space-y-4 overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <p>{instrucao}</p>
          <ul className="list-disc space-y-2 pl-5 text-sm">
            <li>A foto vai para a Anthropic, a empresa da IA que {treino}. Ela não usa a foto para treinar e a apaga em até 30 dias. Pode guardar por mais tempo se a lei exigir ou se um filtro de segurança marcar a foto.</li>
            <li>O Goiaba não guarda a foto. {sumico}</li>
            <li>Se você escolher da galeria, a original continua na galeria.</li>
          </ul>
          <Botao className="w-full" onClick={() => { localStorage.setItem(chave, 'sim'); setAviso(false); escolher() }}>Entendi, escolher foto</Botao>
        </div>
      </Folha>
    </>
  )
}

/** Botão da câmera na Conversa. */
export function BotaoFoto({ ocupado }: { ocupado?: boolean }) {
  const { enviarFoto } = useDiario()
  return (
    <EscolherFoto chave="foto-avisada" lado={1280} treino="olha a cor" sumico="Ela some daqui quando você confirma ou descarta." aoEscolher={enviarFoto}
      instrucao={<><b>Fotografe só o papel ou o muco entre os dedos.</b> Nunca o corpo. Luz de janela mostra melhor a cor.</>}>
      {(abrir) => <InputGroupButton size="icon-touch" className="text-foreground" aria-label="Enviar uma foto" disabled={ocupado} onClick={abrir}><Camera /></InputGroupButton>}
    </EscolherFoto>
  )
}
