import type { ReactNode } from 'react'

export type SinalAnel = 'sangue' | 'seco' | 'não-ápice' | 'ápice' | 'aberto' | null

/** Espessura acompanha a cor, para o anel ser lido também sem ela. Sangramento tem a espessura do não-ápice, então é traço duplo. */
const ARCO = {
  seco: { cor: 'var(--sinal-seco)', larg: 9, nome: 'sem muco' },
  'não-ápice': { cor: 'var(--sinal-nao-apice)', larg: 15, nome: 'não-ápice' },
  ápice: { cor: 'var(--sinal-apice)', larg: 22, nome: 'ápice' },
  sangue: { cor: 'var(--sinal-sangue)', larg: 15, nome: 'sangramento' },
}
const TOTAL = 35 // quadrinhos de uma linha da ficha de papel
const R = 96

/**
 * Uma linha da ficha em volta do dia: só o que já foi registrado.
 * Dia aberto aparece vazado na cor de ação. Os dias que faltam ficam como pontos. O anel não prevê nada.
 */
export function Anel({ dias, preencher, children }: { dias: SinalAnel[]; /** anima o último quadrinho uma vez */ preencher?: boolean; children: ReactNode }) {
  const passo = 360 / Math.max(TOTAL, dias.length)
  const comp = 2 * Math.PI * R
  const arco = (i: number, larg: number, cor: string, corte = 1.6, chave = '') => (
    <circle key={`${i}${chave}`} className={`anel-arco ${preencher && i === dias.length - 1 ? 'anel-enche' : ''}`} cx="120" cy="120" r={R} fill="none" stroke={cor} strokeWidth={larg}
      strokeDasharray={`${(comp * (passo - corte)) / 360} ${comp}`} transform={`rotate(${-90 + i * passo + corte / 2} 120 120)`} />
  )
  const conta = (s: SinalAnel) => dias.filter((d) => d === s).length
  const resumo = [
    `Dia ${dias.length} desta linha da ficha.`,
    ...(['sangue', 'seco', 'não-ápice', 'ápice'] as const).filter(conta).map((s) => `${conta(s)} com ${ARCO[s].nome}.`),
    dias.includes(null) && `${conta(null)} sem registro.`,
    dias.includes('aberto') && `${conta('aberto')} em aberto.`,
  ].filter(Boolean).join(' ')

  return (
    <div className="relative mx-auto aspect-square w-full max-w-60 max-md:[@media(max-height:43rem)]:max-w-46">
      <svg viewBox="0 0 240 240" role="img" aria-label={resumo} className="size-full">
        {Array.from({ length: Math.max(0, TOTAL - dias.length) }, (_, k) => {
          const a = ((k + dias.length + 0.5) * passo - 90) * (Math.PI / 180)
          return <circle key={k} cx={(120 + R * Math.cos(a)).toFixed(2)} cy={(120 + R * Math.sin(a)).toFixed(2)} r="2" fill="var(--input)" opacity=".55" />
        })}
        {dias.map((d, i) => {
          if (d === 'sangue') return [arco(i, ARCO.sangue.larg, ARCO.sangue.cor), arco(i, 4, 'var(--background)', 0, 'v')]
          if (d && d !== 'aberto') return arco(i, ARCO[d].larg, ARCO[d].cor)
          return [arco(i, 15, d ? 'var(--primary)' : 'var(--input)'), arco(i, 11, 'var(--background)', 3.6, 'v')]
        })}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  )
}

export function LegendaAnel() {
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {Object.values(ARCO).map((a) => (
        <li key={a.nome} className="flex items-center gap-1.5">
          <span aria-hidden className="w-2.5 rounded-[2px]" style={{ background: a === ARCO.sangue ? `linear-gradient(${a.cor} 36%, var(--background) 0 64%, ${a.cor} 0)` : a.cor, height: a.larg * 0.7 }} />{a.nome}
        </li>
      ))}
      <li className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-[2px] border-[1.5px] border-input" />sem registro</li>
    </ul>
  )
}
