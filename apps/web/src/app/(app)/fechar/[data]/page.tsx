import { Fechar } from './fechar'

export default async function Pagina({ params }: { params: Promise<{ data: string }> }) {
  return <Fechar data={(await params).data} />
}
