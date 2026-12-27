import { redirect } from 'next/navigation'
import { quemE } from '@/servidor/servicos'
import { Entrar } from './entrar'

export default async function Pagina() {
  if (await quemE()) redirect('/')
  return <Entrar />
}
