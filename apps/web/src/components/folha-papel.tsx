'use client'
import type { Papel } from '@goiaba/regras'
import { Botao } from '@goiaba/ui/botao'
import { Folha } from '@goiaba/ui/folha'
import { Aviso } from '@goiaba/ui/superficie'
import { useState, type ReactNode } from 'react'
import { CamposPapel, type Copia } from './papel'

type Uma = { inicial: Papel; acao: string; /** o que olhar de novo nesta casinha */ motivo?: string | null; aoConcluir: (p: Papel) => void | Promise<void>; children?: ReactNode }

function Formulario({ inicial, acao, motivo, aoConcluir, children }: Uma) {
  const [copia, setCopia] = useState<Copia>(inicial)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const enviar = async () => {
    setOcupado(true)
    setErro('')
    try { await aoConcluir({ codigo: copia.codigo.trim(), adesivo: copia.adesivo ?? null, marca: copia.marca ?? null }) } catch (e) { setErro((e as Error).message) }
    setOcupado(false)
  }
  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); if (!ocupado) enviar() }}>
      <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-5">
        <CamposPapel valor={copia} aoMudar={setCopia} />
        {children}
      </div>
      <footer className="border-t bg-inherit px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
        {motivo && <div className="mb-2"><Aviso>{motivo} Olhe no papel.</Aviso></div>}
        {erro && <div className="mb-2"><Aviso tom="erro">{erro}</Aviso></div>}
        <Botao type="submit" tamanho="grande" className="w-full" ocupado={ocupado}>{acao}</Botao>
      </footer>
    </form>
  )
}

/** Uma casinha da ficha de papel, para copiar ou corrigir. `chave` nova recomeça o formulário. */
export const FolhaPapel = ({ aberta, aoFechar, titulo, chave, ...uma }: Uma & { aberta: boolean; aoFechar: () => void; titulo: string; chave: number }) => (
  <Folha aberta={aberta} aoFechar={aoFechar} titulo={titulo}>
    <Formulario key={chave} {...uma} />
  </Folha>
)
