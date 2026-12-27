'use client'
import type { Marca } from '@goiaba/regras'
import { Adesivo, type TipoAdesivo } from '@goiaba/ui/adesivo'
import { Campo } from '@goiaba/ui/campo'
import { Escolha } from '@goiaba/ui/escolha'

const ADESIVOS: (TipoAdesivo | null)[] = ['vermelho', 'bebê branco', 'verde com bebê', 'verde', 'amarelo', null]
/** undefined = ainda não respondeu */
export type Copia = { codigo: string; adesivo?: TipoAdesivo | null; marca?: Marca | null }

/** Os três campos de uma casinha da ficha de papel. */
export const CamposPapel = ({ valor, aoMudar }: { valor: Copia; aoMudar: (c: Copia) => void }) => (
  <div className="space-y-6">
    <Campo rotulo="Código" placeholder="Ex.: 8C x1" value={valor.codigo} onChange={(e) => aoMudar({ ...valor, codigo: e.target.value })} autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} maxLength={40} ajuda="Copie como está no papel. Se lá ficou em branco, deixe em branco e escolha “nenhum”." />
    <fieldset>
      <legend className="font-bold">Adesivo</legend>
      <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {ADESIVOS.map((a) => (
          <label key={a ?? 'nenhum'} className="aperta relative flex min-h-24 flex-col items-center justify-center gap-2 rounded-lg border border-border bg-card p-2 text-center text-xs font-semibold select-none has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-checked:ring-1 has-checked:ring-primary has-focus-visible:outline-[2.5px] has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
            <input type="radio" name="adesivo" checked={valor.adesivo === a} onChange={() => aoMudar({ ...valor, adesivo: a })} className="absolute inset-0 cursor-pointer opacity-0" />
            <span aria-hidden><Adesivo tipo={a} tamanho="p" /></span>{a ?? 'nenhum'}
          </label>
        ))}
      </div>
    </fieldset>
    <Escolha nome="marca" pergunta="Marca no adesivo" valor={valor.marca} aoEscolher={(marca) => aoMudar({ ...valor, marca })} opcoes={[{ valor: null as Marca | null, rotulo: 'Nenhuma' }, { valor: 'P', rotulo: 'P' }, { valor: '1', rotulo: '1' }, { valor: '2', rotulo: '2' }, { valor: '3', rotulo: '3' }]} />
  </div>
)
