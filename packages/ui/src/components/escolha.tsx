import { Check } from 'lucide-react'

type Valor = string | number | boolean | null
export type Opcao<T extends Valor> = { valor: T; rotulo: string }

/** Pergunta de uma resposta só, com botões grandes. São rádios de verdade: teclado e leitor de tela funcionam. */
export function Escolha<T extends Valor>({ nome, pergunta, ajuda, opcoes, valor, aoEscolher }: {
  nome: string
  pergunta: string
  ajuda?: string
  opcoes: Opcao<T>[]
  /** undefined = ainda não respondeu */
  valor: T | undefined
  aoEscolher: (v: T) => void
}) {
  return (
    <fieldset aria-describedby={ajuda && `${nome}-ajuda`}>
      <legend className="font-bold">{pergunta}</legend>
      {ajuda && <p id={`${nome}-ajuda`} className="text-sm text-muted-foreground">{ajuda}</p>}
      <div className="mt-2.5 flex flex-wrap gap-2">
        {opcoes.map((o) => (
          <label
            key={String(o.valor)}
            className="aperta relative inline-flex min-h-12 items-center gap-1.5 rounded-full border border-input bg-card px-4 text-sm font-semibold select-none hover:bg-muted has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:outline-[2.5px] has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
          >
            <input type="radio" name={nome} checked={valor === o.valor} onChange={() => aoEscolher(o.valor)} className="peer absolute inset-0 cursor-pointer opacity-0" />
            <Check aria-hidden className="hidden size-4 peer-checked:block" strokeWidth={2.75} />
            {o.rotulo}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
