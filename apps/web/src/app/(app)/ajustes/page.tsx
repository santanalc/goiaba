'use client'
import { curta, diaMes, somar } from '@goiaba/regras'
import { Escolha } from '@goiaba/ui/escolha'
import { Aviso, Cartao } from '@goiaba/ui/superficie'
import { BookOpen, ChevronRight, FileDown, Images, LogOut } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useDiario } from '@/components/diario'
import { AtivarFaceId } from '@/components/face-id'
import { CartaoLembrete, desligarLembrete } from '@/components/lembrete'
import { Topo } from '@/components/navegacao'
import { login } from '@/login'

const META = 30 // dias de papel e app lado a lado

type Tema = 'claro' | 'escuro' | null

export default function Ajustes() {
  const { diario, dias } = useDiario()
  const [aparelhos, setAparelhos] = useState<{ id: string; createdAt: Date | string | null }[] | null>(null)
  const [saida, setSaida] = useState<'' | 'saindo' | 'erro'>('')
  const lerAparelhos = () => login.passkey.listUserPasskeys().then(({ data }) => setAparelhos(data ?? null), () => {})
  useEffect(() => { lerAparelhos() }, [])
  const sair = async () => {
    setSaida('saindo')
    await desligarLembrete().catch(() => {}) // quem sai não recebe mais aviso neste aparelho
    const { error } = await login.signOut().catch(() => ({ error: true }))
    // Carrega a página de novo de propósito: nada do diário fica na memória.
    if (error) setSaida('erro')
    else location.assign('/entrar')
  }
  const doApp = diario.fechamentos.filter((f) => f.ficou !== 'importado')
  const primeiro = doApp.map((f) => f.dia).sort()[0]
  const paralelo = primeiro ? Math.min(META, dias.filter((d) => d.dia >= primeiro).length) : 0
  const [tema, setTema] = useState<Tema | undefined>()
  useEffect(() => setTema((localStorage.getItem('tema') as Tema) ?? null), [])
  const trocar = (t: Tema) => {
    setTema(t)
    if (t) { localStorage.setItem('tema', t); document.documentElement.dataset.tema = t }
    else { localStorage.removeItem('tema'); delete document.documentElement.dataset.tema }
  }
  const diferentes = doApp.filter((f) => f.diferente.length)

  return (
    <div className="mx-auto max-w-2xl">
      <Topo titulo="Ajustes" />
      <Cartao className="p-5">
        <h2 className="font-bold">Papel e app lado a lado</h2>
        <p className="mt-1 text-sm text-muted-foreground">{primeiro ? `Dia ${paralelo} de ${META}, até ${diaMes(somar(primeiro, META - 1))}.` : `São ${META} dias, a partir do primeiro que você fechar.`} Você preenche o papel antes, e o app anota cada diferença.</p>
        <progress value={paralelo} max={META} aria-label="Dias em paralelo" className="mt-3 h-2 w-full appearance-none overflow-hidden rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary" />
        {diferentes.length > 0 && (
          <ul className="mt-4 -mb-4 divide-y border-t">
            {diferentes.map((f, i) => (
              <li key={i}><Link href={`/dia/${f.dia}`} className="flex min-h-13 items-center justify-between gap-3 text-sm"><span><b className="numeros">{curta(f.dia)}</b>: diferença em {f.diferente.join(', ')}</span><ChevronRight aria-hidden className="size-5 text-muted-foreground" /></Link></li>
            ))}
          </ul>
        )}
      </Cartao>
      <CartaoLembrete />
      <Cartao className="mt-5 p-5"><Escolha nome="tema" pergunta="Aparência" valor={tema} aoEscolher={trocar} opcoes={[{ valor: null, rotulo: 'Igual ao aparelho' }, { valor: 'claro', rotulo: 'Clara' }, { valor: 'escuro', rotulo: 'Escura' }]} /></Cartao>
      <Cartao className="mt-5 p-5">
        <h2 className="font-bold">Face ID</h2>
        {aparelhos && aparelhos.length > 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">{aparelhos.length === 1 ? 'Ativado em um aparelho' : `Ativado em ${aparelhos.length} aparelhos`}. Se trocar de celular, entre com o código do e-mail e ative no novo.</p>
        ) : <p className="mt-1 text-sm text-muted-foreground">Entre sem esperar o código do e-mail.</p>}
        {aparelhos?.length === 0 && <div className="mt-3"><AtivarFaceId aoAtivar={lerAparelhos} /></div>}
      </Cartao>
      <Cartao className="mt-5 divide-y overflow-hidden">
        <Link href="/duvidas" className="flex min-h-14 items-center gap-3 px-5 font-semibold hover:bg-muted"><BookOpen aria-hidden className="size-5 text-muted-foreground" />Dúvidas sobre o método<ChevronRight aria-hidden className="ml-auto size-5 text-muted-foreground" /></Link>
        <Link href="/importar" className="flex min-h-14 items-center gap-3 px-5 font-semibold hover:bg-muted"><Images aria-hidden className="size-5 text-muted-foreground" />Trazer linhas do papel<ChevronRight aria-hidden className="ml-auto size-5 text-muted-foreground" /></Link>
        <Link href="/pdf" className="flex min-h-14 items-center gap-3 px-5 font-semibold hover:bg-muted"><FileDown aria-hidden className="size-5 text-muted-foreground" />Gerar PDF<ChevronRight aria-hidden className="ml-auto size-5 text-muted-foreground" /></Link>
        <button type="button" disabled={saida === 'saindo'} onClick={sair} className="flex min-h-14 w-full items-center gap-3 px-5 text-left font-semibold hover:bg-muted"><LogOut aria-hidden className="size-5 text-muted-foreground" />{saida === 'saindo' ? 'Saindo…' : 'Sair'}</button>
      </Cartao>
      {saida === 'erro' && <div className="mt-3"><Aviso tom="erro">Não consegui sair agora. Confira a internet e tente de novo.</Aviso></div>}
      <p className="mt-5 px-1 text-sm text-muted-foreground">O app não serve para decidir sobre relações.</p>
    </div>
  )
}
