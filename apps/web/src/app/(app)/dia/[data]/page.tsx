import { Dia } from './dia'

export default async function Pagina({ params }: { params: Promise<{ data: string }> }) {
  return <Dia data={(await params).data} />
}
