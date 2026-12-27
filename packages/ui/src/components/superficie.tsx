import type { ComponentProps, ReactNode } from 'react'

export const Cartao = ({ className = '', ...p }: ComponentProps<'section'>) => <section className={`rounded-xl bg-card text-card-foreground shadow-cartao ${className}`} {...p} />

/** Lugar vazio que ensina o próximo passo. */
export const Vazio = ({ titulo, children, acao, imagem }: { titulo: string; children: ReactNode; acao?: ReactNode; /** ilustração, sem texto alternativo: o título já diz tudo */ imagem?: string }) => (
  <div className="px-5 py-7 text-center">
    {imagem && <img src={imagem} alt="" className="mx-auto mb-4 h-32 w-auto max-md:[@media(max-height:43rem)]:h-20 max-md:[@media(max-height:37rem)]:hidden" />}
    <p className="font-bold">{titulo}</p>
    <p className="mx-auto mt-1 max-w-[38ch] text-sm text-muted-foreground">{children}</p>
    {acao && <div className="mt-4">{acao}</div>}
  </div>
)

export const Esqueleto = ({ className = '' }: { className?: string }) => <span aria-hidden className={`block animate-pulse rounded-sm bg-muted motion-reduce:animate-none ${className}`} />

/** Mensagem na página. `erro` diz o que houve e o que fazer. */
export const Aviso = ({ tom = 'info', children, acao }: { tom?: 'info' | 'erro'; children: ReactNode; acao?: ReactNode }) => (
  <div role={tom === 'erro' ? 'alert' : 'status'} className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md px-4 py-3 text-sm ${tom === 'erro' ? 'border border-destructive text-destructive' : 'bg-accent text-accent-foreground'}`}>
    <span className="min-w-0 flex-1 basis-52">{children}</span>{acao}
  </div>
)
