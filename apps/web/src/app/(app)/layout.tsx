import { lerDiario } from '@goiaba/api'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { ProvedorDiario } from '@/components/diario'
import { Navegacao } from '@/components/navegacao'
import { db, hoje, quemE } from '@/servidor/servicos'

export default async function Casca({ children }: { children: ReactNode }) {
  const userId = await quemE()
  if (!userId) redirect('/entrar')
  return (
    <ProvedorDiario inicial={await lerDiario(db, userId)} hoje={hoje()}>
      <div className="casca min-h-dvh md:grid md:grid-cols-[5.5rem_minmax(0,1fr)] lg:grid-cols-[14rem_minmax(0,1fr)]">
        <Navegacao />
        <main className="mx-auto w-full max-w-6xl px-5 pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-8 md:pb-12">{children}</main>
      </div>
    </ProvedorDiario>
  )
}
