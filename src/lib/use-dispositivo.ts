/** O hook do aparelho atual fica separado: dispositivo.ts também é lido pela API (sem DOM). */
import { useEffect, useState } from 'react'
import { dispositivoDaLargura, LARGURA_NOTEBOOK, LARGURA_TABLET, type Dispositivo } from './dispositivo'

/** O aparelho atual, acompanhando a largura da janela (tablet virando de lado, janela redimensionada). */
export function useDispositivo(): Dispositivo {
  const [d, setD] = useState<Dispositivo>(() =>
    typeof window === 'undefined' ? 'notebook' : dispositivoDaLargura(window.innerWidth),
  )
  useEffect(() => {
    const tablet = window.matchMedia(`(min-width: ${LARGURA_TABLET}px)`)
    const notebook = window.matchMedia(`(min-width: ${LARGURA_NOTEBOOK}px)`)
    const atualizar = () => setD(dispositivoDaLargura(window.innerWidth))
    tablet.addEventListener('change', atualizar)
    notebook.addEventListener('change', atualizar)
    atualizar()
    return () => {
      tablet.removeEventListener('change', atualizar)
      notebook.removeEventListener('change', atualizar)
    }
  }, [])
  return d
}
