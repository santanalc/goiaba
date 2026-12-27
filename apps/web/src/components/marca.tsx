/** Goiaba cortada: folha, polpa e sete sementes em anel. As sementes não contam nada. Sem verde, que é só de adesivo. */
export const Marca = ({ className = 'size-9', pensando }: { className?: string; /** as sementes acendem em volta enquanto o agente lê */ pensando?: boolean }) => (
  <svg viewBox="0 0 100 100" aria-hidden className={`shrink-0 ${className} ${pensando ? 'pensando' : ''}`}>
    <path fill="var(--primary)" d="M51 14.5C52.5 5.5 63 .8 77 3C75.5 13 64.5 18.5 51 14.5ZM49 18C61 17 73 22 80 33C86 42 90 50 89 61C87 82 71 96 49 96C27 96 11 82 10 61C9 50 13 41 19 33C26 23 37 19 49 18Z" />
    {Array.from({ length: 7 }, (_, i) => (
      <path key={i} style={{ animationDelay: `${i * 0.14}s` }} fill="var(--accent)" d="M0 8C-2.8 4.5-4.4 .8-4.4-2.6A4.4 4.4 0 0 1 4.4-2.6C4.4 .8 2.8 4.5 0 8Z" transform={`rotate(${((i * 360) / 7).toFixed(2)} 49.5 59) translate(49.5 39)`} />
    ))}
  </svg>
)
