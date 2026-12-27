'use client'
import { ArrowUp, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { BotaoFoto } from './camera'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from './ui/input-group'

/** Campo da frase (Prompt Input). O ditado é o do teclado do iPhone. `aoAbrirBotoes` põe o "+", que leva ao registro pelos botões, e a câmera. */
export function Frase({ aoEnviar, ocupado, aoAbrirBotoes }: { aoEnviar: (t: string) => void; ocupado?: boolean; aoAbrirBotoes?: () => void }) {
  const [t, setT] = useState('')
  const form = useRef<HTMLFormElement>(null)
  const pronto = !!t.trim() && !ocupado
  return (
    <form ref={form} onSubmit={(e) => { e.preventDefault(); if (!pronto) return; aoEnviar(t.trim()); setT('') }}>
      <InputGroup className="items-end rounded-[1.75rem] border-input bg-card p-0.5 shadow-cartao">
        {aoAbrirBotoes && (
          <InputGroupAddon className="ml-0! gap-0 p-0"><InputGroupButton size="icon-touch" className="text-foreground" aria-label="Registrar pelos botões" onClick={aoAbrirBotoes}><Plus /></InputGroupButton><BotaoFoto ocupado={ocupado} /></InputGroupAddon>
        )}
        <InputGroupTextarea rows={1} value={t} onChange={(e) => setT(e.target.value)} aria-label="Escreva como foi" placeholder="Escreva como foi…" enterKeyHint="send" maxLength={400}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); form.current?.requestSubmit() } }}
          className={`max-h-36 min-h-11 py-2.5 text-base! ${aoAbrirBotoes ? 'px-1' : 'pl-4'}`} />
        <InputGroupAddon align="inline-end" className="mr-0! p-0"><InputGroupButton type="submit" size="icon-touch" variant="default" className="disabled:bg-accent disabled:text-accent-foreground disabled:opacity-100" aria-label="Enviar" disabled={!pronto}><ArrowUp /></InputGroupButton></InputGroupAddon>
      </InputGroup>
    </form>
  )
}
