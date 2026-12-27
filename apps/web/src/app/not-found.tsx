import { botao } from '@goiaba/ui/botao'
import Link from 'next/link'

export default function NaoAchei() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm place-content-center gap-3 px-6">
      <h1 className="text-2xl font-extrabold">Esta página não existe</h1>
      <p>O endereço está errado ou o dia fica fora da ficha.</p>
      <Link href="/" className={botao({ tamanho: 'grande' })}>Voltar para Hoje</Link>
    </main>
  )
}
