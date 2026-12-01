/**
 * Em qual aparelho o site está: celular, tablet ou notebook.
 *
 * As larguras são as mesmas dos breakpoints do Tailwind que a abertura usa:
 *   celular   até 767px   (md:hidden: foto em pé no topo, texto embaixo)
 *   tablet    768 a 1023  (md: foto numa faixa à direita, mais alta que larga)
 *   notebook  1024 ou mais (lg: a mesma faixa, mais perto de quadrada)
 *
 * A foto da abertura é cortada de um jeito diferente em cada um, por isso o
 * painel deixa escolher em quais aparelhos cada foto entra.
 */
export type Dispositivo = 'notebook' | 'tablet' | 'celular'

export const DISPOSITIVOS: readonly Dispositivo[] = ['notebook', 'tablet', 'celular']

export const LARGURA_TABLET = 768
export const LARGURA_NOTEBOOK = 1024

export function dispositivoDaLargura(largura: number): Dispositivo {
  if (largura >= LARGURA_NOTEBOOK) return 'notebook'
  if (largura >= LARGURA_TABLET) return 'tablet'
  return 'celular'
}

export const ehDispositivo = (v: unknown): v is Dispositivo =>
  typeof v === 'string' && (DISPOSITIVOS as readonly string[]).includes(v)

/**
 * As fotos que entram neste aparelho. Foto sem a lista (conteúdo do código, ou
 * API antiga) entra em todos. Se nenhuma foto foi marcada para o aparelho, ele
 * mostra todas: a abertura nunca fica sem foto.
 */
export function fotosDoDispositivo<T extends { dispositivos?: readonly Dispositivo[] }>(
  fotos: readonly T[],
  d: Dispositivo,
): T[] {
  const deste = fotos.filter((f) => !f.dispositivos || f.dispositivos.includes(d))
  return deste.length ? deste : [...fotos]
}
