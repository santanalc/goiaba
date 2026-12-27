import { Adesivo } from '@goiaba/ui/adesivo'
import { Anel, LegendaAnel } from '@goiaba/ui/anel'
import { Botao } from '@goiaba/ui/botao'
import { Campo, Marcar } from '@goiaba/ui/campo'
import { Aviso, Cartao, Esqueleto, Vazio } from '@goiaba/ui/superficie'
import { EyeOff, Plus, X } from 'lucide-react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import { Marca } from '@/components/marca'
import { EscolhaViva, FolhaViva, TemaVivo } from './vivos'

export const metadata: Metadata = { title: 'Sistema visual' }

const CORES: [string, string[]][] = [
  ['Base', ['background', 'card', 'muted', 'border', 'input', 'muted-foreground', 'foreground']],
  ['Ação', ['primary', 'primary-foreground', 'accent', 'accent-foreground', 'destructive']],
  ['Sinal no anel', ['sinal-seco', 'sinal-nao-apice', 'sinal-apice', 'sinal-sangue']],
  ['Adesivos', ['adesivo-vermelho', 'adesivo-branco', 'adesivo-verde', 'adesivo-amarelo']],
]
const TIPOS = [
  ['text-3xl font-extrabold', '3xl', '14', 'Número do dia'],
  ['text-2xl font-extrabold tracking-tight', '2xl', 'Fechar o dia', 'Título da tela'],
  ['text-xl font-extrabold numeros', 'xl', '10KL x2', 'Código em destaque'],
  ['text-lg font-bold', 'lg', 'Nova observação', 'Título de parte'],
  ['text-base', 'base', 'Úmida, muco branco turvo, estica 1 cm', 'Texto'],
  ['text-sm text-muted-foreground', 'sm', 'O que ficar em branco vale como “não sei”.', 'Ajuda'],
  ['text-xs font-bold', 'xs', 'Ficha', 'Abas e legendas'],
]
const Parte = ({ titulo, children, nota }: { titulo: string; children: ReactNode; nota?: string }) => (
  <section className="border-t py-10">
    <h2 className="text-xl font-extrabold">{titulo}</h2>
    {nota && <p className="mt-1 max-w-[65ch] text-sm text-muted-foreground">{nota}</p>}
    <div className="mt-5">{children}</div>
  </section>
)

export default function Sistema() {
  if (process.env.VERCEL_ENV === 'production') notFound()
  return (
    <main className="mx-auto max-w-5xl px-5 pt-10 pb-24 md:px-8">
      <header className="flex flex-wrap items-center gap-5 pb-10">
        <Marca className="size-16" />
        <div className="min-w-0 flex-1"><h1 className="text-2xl font-extrabold tracking-tight">Sistema visual do Goiaba</h1><p className="text-muted-foreground">Tudo nesta página usa os mesmos componentes das telas.</p></div>
        <TemaVivo />
      </header>

      <Parte titulo="Cores" nota="Rosa é ação e sinal. Vermelho, verde, branco e amarelo pertencem aos adesivos e não aparecem em botões, avisos ou enfeites.">
        <div className="space-y-7">
          {CORES.map(([nome, lista]) => (
            <div key={nome}>
              <h3 className="mb-2 font-bold">{nome}</h3>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-3">
                {lista.map((c) => <li key={c}><span className="block h-16 rounded-md border" style={{ background: `var(--${c})` }} /><span className="mt-1.5 block text-xs font-semibold">{c}</span></li>)}
              </ul>
            </div>
          ))}
        </div>
      </Parte>

      <Parte titulo="Letra" nota="Nunito Sans em todos os textos. Os tamanhos são em rem e crescem com o ajuste de texto do iPhone. Códigos e horas usam números alinhados.">
        <ul className="divide-y">
          {TIPOS.map(([c, n, t, uso]) => <li key={n} className="grid items-baseline gap-x-6 gap-y-1 py-3 sm:grid-cols-[1fr_12rem]"><span className={c}>{t}</span><span className="text-xs text-muted-foreground">{n} · {uso}</span></li>)}
        </ul>
      </Parte>

      <Parte titulo="Forma e espaço" nota="Espaços em múltiplos de 4 px. Alvo de toque mínimo de 48 px. Cartão tem sombra ou borda, nunca as duas.">
        <ul className="grid grid-cols-2 gap-4 text-xs font-semibold sm:grid-cols-5">
          {[['rounded-sm', 'sm 8: adesivo pequeno'], ['rounded-md', 'md 12: campo'], ['rounded-lg', 'lg 16: proposta'], ['rounded-xl', 'xl 20: cartão e folha'], ['rounded-full', 'inteiro: botão']].map(([c, t]) => <li key={c}><span className={`block h-16 border border-input bg-card ${c}`} /><span className="mt-1.5 block">{t}</span></li>)}
        </ul>
      </Parte>

      <Parte titulo="Adesivos" nota="Cor, símbolo e nome sempre juntos. O tracejado em volta quer dizer sugestão ainda não confirmada. O amarelo só existe quando ela marca.">
        <ul className="flex flex-wrap gap-x-7 gap-y-5 text-center text-xs font-semibold">
          {([['vermelho', null], ['bebê branco', 'P'], ['verde com bebê', '2'], ['verde', null], ['amarelo', null], [null, null]] as const).map(([t, m]) => <li key={String(t)} className="grid w-20 justify-items-center gap-2"><Adesivo tipo={t} marca={m} />{t ?? 'sem registro'}</li>)}
          <li className="grid w-20 justify-items-center gap-2"><Adesivo tipo="verde com bebê" marca="1" rascunho />sugestão</li>
        </ul>
      </Parte>

      <Parte titulo="Anel" nota="É uma linha da ficha de papel, com 35 quadrinhos. Mostra só o que foi registrado; os dias que faltam são pontos. A espessura repete o que a cor diz.">
        <div className="max-w-md space-y-3">
          <Anel dias={['sangue', 'sangue', 'sangue', 'sangue', 'seco', null, 'seco', 'não-ápice', 'não-ápice', 'ápice', 'ápice', 'seco', 'seco', 'aberto']}><p className="text-sm text-muted-foreground">Dia</p><p className="numeros text-3xl font-extrabold">14</p></Anel>
          <LegendaAnel />
        </div>
      </Parte>

      <Parte titulo="Botões" nota="Um principal por tela. Eles encolhem um pouco no toque.">
        <div className="flex flex-wrap items-center gap-3">
          <Botao tamanho="grande"><Plus aria-hidden className="size-6" />Registrar</Botao>
          <Botao variante="suave"><EyeOff aria-hidden className="size-5" />Não olhei</Botao>
          <Botao variante="contorno">Ajustar</Botao>
          <Botao variante="texto">Fechar o dia</Botao>
          <Botao variante="texto" tamanho="icone" aria-label="Fechar"><X aria-hidden className="size-6" /></Botao>
          <Botao disabled>Desligado</Botao>
          <Botao ocupado>Guardando</Botao>
        </div>
      </Parte>

      <Parte titulo="Perguntas e campos">
        <div className="grid gap-8 md:grid-cols-2">
          <EscolhaViva />
          <div className="space-y-5">
            <Campo rotulo="Código" placeholder="Ex.: 8C x1" ajuda="Copie como está no papel." />
            <Campo rotulo="Código do e-mail" defaultValue="4821" erro="O código tem 6 números. Confira no e-mail e digite de novo." />
            <Campo rotulo="Desligado" defaultValue="Sem edição" disabled />
            <Marcar rotulo="Incluir relações" ajuda="Desmarcado, nenhum sinal delas aparece." />
          </div>
        </div>
      </Parte>

      <Parte titulo="Superfícies e estados">
        <div className="grid items-start gap-5 md:grid-cols-2">
          <Cartao><Vazio imagem="/ilustracoes/primeiro-dia.webp" titulo="Como foi a primeira ida ao banheiro?">Toque em Registrar ou escreva uma frase, como “estava seca, sem muco”.</Vazio></Cartao>
          <Cartao className="space-y-3 p-5"><span className="sr-only">Carregando</span><Esqueleto className="h-5 w-2/5" /><Esqueleto className="h-5 w-4/5" /><Esqueleto className="h-5 w-3/5" /></Cartao>
          <Aviso>Diferença em: código. O app guarda as duas versões.</Aviso>
          <Aviso tom="erro" acao={<Botao variante="contorno">Tentar de novo</Botao>}>Não consegui guardar. Sua resposta continua aqui.</Aviso>
          <FolhaViva />
        </div>
      </Parte>

      <Parte titulo="Movimento" nota="Tudo abaixo de 0,4 s e só quando explica algo: o botão responde ao toque, a folha sobe, a observação nova entra na lista e o quadrinho de hoje se preenche no anel ao fechar o dia. Trocar de aba não anima. Com “reduzir movimento” ligado, sobra só a transparência.">
        <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
          {[['Toque', '140 ms, saída rápida'], ['Entrada na lista', '260 ms, sobe 10 px'], ['Folha', '380 ms para abrir, 240 ms para fechar'], ['Anel', '600 ms, uma vez por dia']].map(([a, b]) => <div key={a} className="contents"><dt className="font-bold">{a}</dt><dd className="text-muted-foreground">{b}</dd></div>)}
        </dl>
      </Parte>
    </main>
  )
}
