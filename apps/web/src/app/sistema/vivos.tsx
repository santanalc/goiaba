'use client'
import { Botao } from '@goiaba/ui/botao'
import { Escolha } from '@goiaba/ui/escolha'
import { Folha } from '@goiaba/ui/folha'
import { useState } from 'react'

export function EscolhaViva() {
  const [v, setV] = useState<string | undefined>('úmida')
  return <Escolha nome="demo" pergunta="Ao se limpar, a sensação era" ajuda="“Não sei” é uma resposta como as outras." valor={v} aoEscolher={setV} opcoes={['seca', 'úmida', 'molhada', 'brilhante', 'não sei'].map((x) => ({ valor: x, rotulo: x[0]!.toUpperCase() + x.slice(1) }))} />
}
export function FolhaViva() {
  const [a, setA] = useState(false)
  return (
    <div>
      <Botao variante="suave" onClick={() => setA(true)}>Abrir a folha</Botao>
      <Folha aberta={a} aoFechar={() => setA(false)} titulo="Nova observação"><p className="px-5 pb-8">No celular ela sobe do rodapé. Em telas maiores, abre no centro.</p></Folha>
    </div>
  )
}
export function TemaVivo() {
  const [t, setT] = useState<string | null>(null)
  const trocar = (x: string | null) => { setT(x); if (x) document.documentElement.dataset.tema = x; else delete document.documentElement.dataset.tema }
  return <Escolha nome="tema-demo" pergunta="Tema" valor={t} aoEscolher={trocar} opcoes={[{ valor: null, rotulo: 'Aparelho' }, { valor: 'claro', rotulo: 'Claro' }, { valor: 'escuro', rotulo: 'Escuro' }]} />
}
