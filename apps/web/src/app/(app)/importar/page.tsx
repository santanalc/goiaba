'use client'
import { comecos, comparar, curta, diaMes, estranhar, fechoDe, importadoDe, longa, somar, traduzir, valendo, type Papel } from '@goiaba/regras'
import { Adesivo } from '@goiaba/ui/adesivo'
import { Botao, botao } from '@goiaba/ui/botao'
import { Campo } from '@goiaba/ui/campo'
import { Escolha } from '@goiaba/ui/escolha'
import { Aviso, Cartao } from '@goiaba/ui/superficie'
import { Camera, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { api, semSessao } from '@/cliente'
import { EscolherFoto } from '@/components/camera'
import { useDiario, type Importacao } from '@/components/diario'
import { FolhaPapel } from '@/components/folha-papel'
import { Topo } from '@/components/navegacao'

const CASINHAS = 35
const BRANCO: Papel = { codigo: '', adesivo: null, marca: null }
/** `data` é a que estava escrita no papel; `certeza` false = quem leu ficou em dúvida; `conferida` = ela olhou e disse que é isso */
type Casinha = { id: number; papel: Papel; data: string | null; certeza: boolean; conferida: boolean }
let proximo = 0
const casinha = (c: Partial<Casinha> = {}): Casinha => ({ id: proximo++, papel: BRANCO, data: null, certeza: true, conferida: false, ...c })
const vazia = (p: Papel) => !p.codigo && !p.adesivo && !p.marca

// ponytail: o rascunho vive só nesta tela. Se ela sair no meio, recomeça; dá para guardar uma parte e voltar depois.
export default function Importar() {
  const { diario, dias, hoje, importar, avisar } = useDiario()
  const ontem = somar(hoje.dia, -1)
  const [inicio, setInicio] = useState('')
  const [comeca, setComeca] = useState<boolean>()
  const [foto, setFoto] = useState('')
  const [casas, setCasas] = useState<Casinha[] | null>(null)
  /** a casinha na folha; continua nela enquanto a folha desce */
  const [indice, setIndice] = useState(0)
  const [folha, setFolha] = useState(false)
  const [estado, setEstado] = useState<'' | 'lendo' | 'guardando'>('')
  const [erro, setErro] = useState('')
  /** Como a ficha estava quando a linha abriu, e os dias que já tentou guardar: se a resposta se perder, desfazer ainda sabe voltar. */
  const base = useRef(diario)
  const tentados = useRef(new Set<string>())
  const abrirLinha = (c: Casinha[]) => { base.current = diario; tentados.current.clear(); setCasas(c) }
  const [feito, setFeito] = useState<{ dias: string[]; volta: Importacao } | null>(null)

  const dataBoa = inicio >= somar(hoje.dia, -366) && inicio <= ontem
  const pronto = dataBoa && comeca !== undefined

  const recomecar = () => { setCasas(null); setFoto(''); setErro(''); setFeito(null); setInicio(''); setComeca(undefined) }
  const ler = async (f: string) => {
    setErro('')
    setFoto(f)
    setEstado('lendo')
    try {
      const lidas = await api.ficha.ler({ jpeg: f.slice(f.indexOf(',') + 1) }, { signal: AbortSignal.timeout(58_000) })
      if (lidas) abrirLinha(lidas.map(({ data, certeza, ...papel }) => casinha({ papel, data, certeza })))
      else { setFoto(''); setErro('Não deu para ler esta foto. Tente de novo mais de perto, com luz e só uma linha, ou digite sem foto.') }
    } catch (e) {
      if (semSessao(e)) location.assign('/entrar')
      setFoto('')
      setErro('A leitura falhou no caminho. Tente a foto de novo ou digite sem foto.')
    }
    setEstado('')
  }
  const digitar = () => { setErro(''); abrirLinha(Array.from({ length: CASINHAS }, () => casinha()).filter((_, i) => somar(inicio, i) <= ontem)) }

  if (feito) {
    const diferentes = dias.filter((d) => d.importado && feito.dias.includes(d.dia) && comparar({ codigo: '', adesivo: d.adesivo, marca: d.marca }, { ...d.sugestao, codigo: '' }).length)
    const desfazer = async () => {
      setEstado('guardando')
      setErro('')
      try { await importar(feito.volta); avisar('Desfeito. A ficha voltou a ser como antes.'); recomecar() } catch (e) { setErro((e as Error).message) }
      setEstado('')
    }
    return (
      <div className="mx-auto max-w-xl">
        <Topo titulo="Linha guardada" voltar={{ href: '/ficha', rotulo: 'Ficha' }}>{feito.dias.length === 1 ? '1 dia entrou na ficha.' : `${feito.dias.length} dias entraram na ficha.`}</Topo>
        <Cartao className="p-5">
          <h2 className="font-bold">Hoje é o dia {hoje.n} da linha?</h2>
          <p className="mt-1 text-sm text-muted-foreground">É o que dá com as linhas que o app conhece. Se no papel é outro número, abra na ficha o dia em que a linha atual começou e toque em “Começar linha nova aqui”.</p>
        </Cartao>
        {diferentes.length > 0 && (
          <Cartao className="mt-5 overflow-hidden">
            <div className="px-5 pt-5 pb-3">
              <h2 className="font-bold">{diferentes.length === 1 ? 'Em 1 dia as regras dariam outra coisa' : `Em ${diferentes.length} dias as regras dariam outra coisa`}</h2>
              <p className="mt-1 text-sm text-muted-foreground">Ficou o que está no papel. Vale olhar se algum foi copiado errado.</p>
            </div>
            <ul className="divide-y border-t">{diferentes.map((d) => (
              <li key={d.dia}><Link href={`/dia/${d.dia}`} className="flex min-h-14 items-center gap-3 px-5 text-sm hover:bg-muted"><Adesivo tipo={d.adesivo} marca={d.marca} tamanho="p" /><span className="ml-1"><b className="numeros">{curta(d.dia)}</b>: {d.codigo || 'sem código'}</span><ChevronRight aria-hidden className="ml-auto size-5 text-muted-foreground" /></Link></li>
            ))}</ul>
          </Cartao>
        )}
        {erro && <div className="mt-4"><Aviso tom="erro">{erro}</Aviso></div>}
        <div className="doca mt-5 space-y-2">
          <Botao tamanho="grande" className="w-full" onClick={recomecar}>Trazer outra linha</Botao>
          <div className="grid grid-cols-2 gap-2">
            <Botao variante="suave" ocupado={estado === 'guardando'} onClick={desfazer}>Desfazer esta</Botao>
            <Link href="/ficha" className={botao({ variante: 'suave' })}>Ver a ficha</Link>
          </div>
        </div>
      </div>
    )
  }

  if (!casas) return (
    <div className="mx-auto max-w-xl">
      <Topo titulo="Trazer do papel" voltar={{ href: '/ficha', rotulo: 'Ficha' }}>Uma linha da ficha por vez. Você confere cada casinha antes de guardar.</Topo>
      <Cartao className="space-y-6 p-5">
        <Campo rotulo="Data da primeira casinha" type="date" min={somar(hoje.dia, -366)} max={ontem} value={inicio} onChange={(e) => { setInicio(e.target.value); setErro('') }} disabled={estado === 'lendo'}
          erro={inicio && !dataBoa ? 'Escolha um dia do último ano, até ontem.' : undefined} ajuda="Da primeira que aparece na foto. As outras seguem na ordem." />
        <Escolha nome="comeca" pergunta="Ela é o primeiro dia da menstruação?" valor={comeca} aoEscolher={setComeca} ajuda="Escolha “Não” se a linha só continua a de cima ou se a foto começa no meio dela." opcoes={[{ valor: true, rotulo: 'Sim' }, { valor: false, rotulo: 'Não' }]} />
      </Cartao>
      {erro && <div className="mt-4"><Aviso tom="erro">{erro}</Aviso></div>}
      <div className="doca mt-5 space-y-2">
        {!pronto && <p className="text-center text-sm text-muted-foreground">Responda as duas para continuar.</p>}
        <EscolherFoto chave="ficha-avisada" lado={2576} treino="copia os códigos" sumico="Ela some daqui quando você guarda a linha ou sai desta tela." aoEscolher={ler}
          instrucao={<><b>Fotografe só as casinhas de uma linha, sem o seu nome.</b> Papel reto, celular deitado e boa luz. Se a letra ficar miúda, fotografe meia linha por vez.</>}>
          {(abrir) => <Botao tamanho="grande" className="w-full" disabled={!pronto} ocupado={estado === 'lendo'} onClick={abrir}>{estado === 'lendo' ? 'Lendo a linha, até 1 minuto…' : <><Camera aria-hidden className="size-6" />Fotografar a linha</>}</Botao>}
        </EscolherFoto>
        <Botao variante="suave" className="w-full" disabled={!pronto || estado === 'lendo'} onClick={digitar}>Digitar sem foto</Botao>
      </div>
    </div>
  )

  const lista = casas.map((c, i) => {
    const dia = somar(inicio, i)
    const antes = importadoDe(diario, dia)
    const fecho = fechoDe(diario, dia)
    const fora = dia > ontem ? 'não chegou' : valendo(diario, dia).length || (fecho && fecho.ficou !== 'importado') ? 'já no app' : null
    const [, diaLido, mesLido] = c.data?.match(/^\s*(\d{1,2})(?:\s*[/.-]\s*(\d{1,2}))?/)?.map(Number) ?? []
    const outroDia = !!diaLido && diaLido !== Number(dia.slice(8)), outroMes = !!mesLido && mesLido !== Number(dia.slice(5, 7))
    const motivo = fora || c.conferida ? null : [
      !c.certeza && 'A leitura ficou em dúvida nesta casinha.',
      (outroDia || outroMes) && `No papel parece estar escrito ${c.data}, e aqui é ${curta(dia)}. ${outroDia ? 'Pode faltar ou sobrar uma casinha.' : 'Se a linha toda for de outro mês, volte e troque a data.'}`,
      vazia(c.papel) && antes && `Antes havia ${antes.codigo || 'um adesivo'} neste dia. Em branco, ele sai da ficha.`,
      estranhar(c.papel),
    ].filter(Boolean).join(' ') || null
    return { ...c, dia, antes, fora, motivo }
  })
  const conferir = lista.filter((c) => c.motivo).length
  const entram = lista.filter((c) => !c.fora && (!vazia(c.papel) || c.antes))
  const comPapel = entram.filter((c) => !vazia(c.papel))
  const atual = lista[indice] ?? lista[0]!
  const abrir = (i: number | null) => { if (i !== null) setIndice(i); setFolha(i !== null) }
  /** O próximo que ainda pede atenção; sem nenhum, o seguinte da linha. */
  const depois = (de: number) => { const r = lista.findIndex((c, i) => i > de && !c.fora && (conferir ? c.motivo : true)); return r < 0 ? null : r }
  /** Tirar ou pôr uma casinha muda a data das seguintes: o que ela já tinha conferido volta a ser conferido. */
  const mover = (tira: number, ...poe: Casinha[]) => { setCasas([...casas.slice(0, indice), ...poe, ...casas.slice(indice + tira).map((c) => ({ ...c, conferida: false }))]); setFolha(false) }
  const concluir = (papel: Papel) => {
    // Mudou para algo estranho: fica na mesma casinha com o aviso. Confirmar de novo, sem mudar, vale.
    const rever = !!estranhar(papel) && comparar(papel, atual.papel).length > 0
    setCasas(casas.map((c) => (c.id === atual.id ? { ...c, papel, ...(rever ? { certeza: true } : {}), conferida: !rever } : c)))
    if (!rever) abrir(depois(indice))
  }
  const guardar = async () => {
    setEstado('guardando')
    setErro('')
    const nova = comeca && !comecos(base.current).includes(inicio)
    for (const c of entram) tentados.current.add(c.dia)
    const volta: Importacao = { linha: nova ? { dia: inicio, desfeita: true } : null, dias: [...tentados.current].map((dia) => ({ dia, papel: importadoDe(base.current, dia) ?? BRANCO })) }
    try {
      await importar({ linha: nova ? { dia: inicio, desfeita: false } : null, dias: entram.map((c) => ({ dia: c.dia, papel: c.papel })) })
      setFoto('')
      setCasas(null)
      setFeito({ dias: comPapel.map((c) => c.dia), volta })
      scrollTo(0, 0)
    } catch (e) { setErro((e as Error).message) }
    setEstado('')
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Topo titulo="Conferir com o papel" voltar={{ href: '/ficha', rotulo: 'Ficha' }}>Toque em uma casinha para mudar. O que ficar em branco entra como sem registro, nunca como seco.</Topo>
      {foto && (
        <div tabIndex={0} role="region" aria-label="Foto da linha, role para o lado" className="mb-5 overflow-x-auto rounded-lg">
          <img src={foto} alt="Linha da ficha que você fotografou" className="h-48 max-w-none" />
        </div>
      )}
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-x-1 gap-y-2 sm:grid-cols-7 sm:gap-2">
        {lista.map((c, i) => (
          <li key={c.id}>
            <button type="button" disabled={!!c.fora} onClick={() => abrir(i)} aria-label={`${longa(c.dia)}: ${c.fora ?? (vazia(c.papel) ? 'em branco' : c.papel.codigo ? traduzir(c.papel.codigo) : 'sem código')}${c.motivo ? ', confira' : ''}`}
              className={`aperta flex h-full min-h-32 w-full flex-col items-center gap-1.5 rounded-md px-0.5 pt-2 pb-2 hover:bg-muted disabled:opacity-45 sm:bg-card sm:shadow-cartao ${c.motivo ? 'outline-2 -outline-offset-2 outline-dashed outline-primary' : ''}`}>
              <span className="numeros text-xs text-muted-foreground">{curta(c.dia)}</span>
              <Adesivo tipo={c.papel.adesivo} marca={c.papel.marca} />
              <span className="numeros text-center text-xs leading-tight font-bold break-words">{c.fora ?? (c.papel.codigo || (vazia(c.papel) ? 'em branco' : 'sem código'))}</span>
              {c.motivo && <span className="text-xs font-bold text-primary">confira</span>}
            </button>
          </li>
        ))}
      </ol>
      {casas.length < CASINHAS && somar(inicio, casas.length) <= ontem && <Botao variante="texto" className="mt-3 w-full" onClick={() => setCasas([...casas, casinha()])}>Mais uma casinha no fim</Botao>}
      <div className="doca mt-5">
        {erro && <div className="mb-2 rounded-md bg-card"><Aviso tom="erro">{erro}</Aviso></div>}
        <p aria-live="polite" className="mb-2 text-center text-sm text-muted-foreground">{conferir ? `${conferir === 1 ? 'Falta 1 casinha' : `Faltam ${conferir} casinhas`} para conferir.` : entram.length ? 'Compare tudo com o papel uma última vez.' : 'Preencha ao menos uma casinha.'}</p>
        <div className="flex gap-2">
          <Botao variante="contorno" tamanho="grande" className="bg-card!" disabled={estado === 'guardando'} onClick={() => { setCasas(null); setFoto(''); setErro('') }}>Voltar</Botao>
          {conferir > 0
            ? <Botao tamanho="grande" className="flex-1" onClick={() => abrir(depois(-1))}>Conferir</Botao>
            : <Botao tamanho="grande" className="flex-1" disabled={!entram.length} ocupado={estado === 'guardando'} onClick={guardar}>{estado === 'guardando' ? 'Guardando…' : !comPapel.length ? 'Guardar' : comPapel.length === 1 ? 'Guardar 1 dia' : `Guardar ${comPapel.length} dias`}</Botao>}
        </div>
      </div>
      <FolhaPapel aberta={folha} aoFechar={() => setFolha(false)} chave={atual.id} titulo={`Papel de ${diaMes(atual.dia)}`} inicial={atual.papel} motivo={atual.motivo} acao={atual.motivo ? 'Está como no papel' : 'Pronto, próxima'}
        aoConcluir={concluir}>
        <div className="flex flex-wrap gap-2 border-t pt-4">
          {casas.length < CASINHAS && <Botao variante="contorno" onClick={() => mover(0, casinha())}>Falta um dia antes deste</Botao>}
          {casas.length > 1 && <Botao variante="contorno" onClick={() => mover(1)}>Esta casinha não existe</Botao>}
        </div>
      </FolhaPapel>
    </div>
  )
}
