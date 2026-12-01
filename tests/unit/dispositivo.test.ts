/**
 * Caixa branca · src/lib/dispositivo.ts
 * Fotos da abertura por aparelho: cada foto escolhe se entra no notebook, no
 * tablet e no celular, e a abertura nunca fica sem foto.
 */
import { describe, expect, it } from 'vitest'
import { dispositivoDaLargura, ehDispositivo, fotosDoDispositivo, type Dispositivo } from '../../src/lib/dispositivo'

const f = (src: string, dispositivos?: Dispositivo[]) => ({ src, ...(dispositivos ? { dispositivos } : {}) })

describe('aparelho pela largura (os mesmos breakpoints md e lg da abertura)', () => {
  it.each([
    [320, 'celular'],
    [390, 'celular'],
    [767, 'celular'],
    [768, 'tablet'],
    [820, 'tablet'],
    [1023, 'tablet'],
    [1024, 'notebook'],
    [1440, 'notebook'],
  ] as const)('%ipx → %s', (largura, esperado) => {
    expect(dispositivoDaLargura(largura)).toBe(esperado)
  })
})

describe('fotos de cada aparelho', () => {
  const fotos = [f('a', ['celular']), f('b', ['notebook', 'tablet']), f('c'), f('d', ['tablet'])]

  it('cada aparelho fica com as fotos marcadas para ele, na ordem', () => {
    expect(fotosDoDispositivo(fotos, 'celular').map((x) => x.src)).toEqual(['a', 'c'])
    expect(fotosDoDispositivo(fotos, 'tablet').map((x) => x.src)).toEqual(['b', 'c', 'd'])
    expect(fotosDoDispositivo(fotos, 'notebook').map((x) => x.src)).toEqual(['b', 'c'])
  })

  it('foto sem a lista (conteúdo do código) entra em todos', () => {
    expect(fotosDoDispositivo([f('x')], 'notebook')).toHaveLength(1)
  })

  it('aparelho sem nenhuma foto marcada mostra todas: a abertura nunca fica vazia', () => {
    const soCelular = [f('a', ['celular']), f('b', ['celular'])]
    expect(fotosDoDispositivo(soCelular, 'notebook').map((x) => x.src)).toEqual(['a', 'b'])
  })

  it('só reconhece os três aparelhos', () => {
    expect(['notebook', 'tablet', 'celular'].every(ehDispositivo)).toBe(true)
    expect([' tablet', 'desktop', '', 1, null].some(ehDispositivo)).toBe(false)
  })
})
