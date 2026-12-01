/**
 * Pré-visualização da abertura, para o painel (/admin).
 *
 * O painel abre esta página dentro de molduras do tamanho de um notebook, de um
 * tablet e de um celular. Como a moldura tem a largura do aparelho, a abertura
 * monta aqui exatamente como monta no site naquele aparelho: o mesmo componente,
 * os mesmos cortes da foto.
 *
 * Dois jeitos:
 *   /previa                          a abertura como está no ar neste aparelho
 *   /previa?foto=/api/midias/12&posicao=50%25%2020%25
 *                                    só a foto escolhida (o painel editando uma foto)
 *
 * Com o painel aberto, mudar o enquadramento não recarrega a moldura: o painel
 * manda a posição nova por postMessage (só aceito da mesma origem).
 *
 * Nada aqui navega nem anima: é uma foto da tela.
 */
import './fontes'
import './index.css'
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Hero from './components/Hero'
import Nav from './components/Nav'
import type { Foto } from './content/site'
import { carregarConteudo } from './lib/conteudo-remoto'

/** só foto do próprio site: arquivo de public/ ou foto enviada pelo painel */
const FOTO_DO_SITE = /^\/((photos|portfolioImgs|instrutorImgs)\/[\w.-]+\.(jpe?g|png|webp)|api\/midias\/\d+)$/
const POSICAO = /^\d{1,3}% \d{1,3}%$/

export function fotoDaPrevia(src: unknown, posicao: unknown): Foto | null {
  if (typeof src !== 'string' || !FOTO_DO_SITE.test(src)) return null
  return {
    src,
    alt: '',
    largura: 1,
    altura: 1,
    posicao: typeof posicao === 'string' && POSICAO.test(posicao) ? posicao : '50% 0%',
  }
}

function Previa({ inicial }: { inicial: Foto | null }) {
  const [foto, setFoto] = useState(inicial)

  useEffect(() => {
    const ouvir = (e: MessageEvent) => {
      if (e.origin !== location.origin) return
      const d = e.data as { tipo?: string; foto?: unknown; posicao?: unknown }
      if (d?.tipo !== 'previa-abertura') return
      const nova = fotoDaPrevia(d.foto, d.posicao)
      if (nova) setFoto(nova)
    }
    window.addEventListener('message', ouvir)
    return () => window.removeEventListener('message', ouvir)
  }, [])

  // entra tudo de uma vez, sem a subida suave do site
  useEffect(() => {
    document.querySelectorAll('.fade-up').forEach((el) => el.classList.add('visible'))
  })

  return (
    <div className="font-sans bg-carbon text-cream antialiased pointer-events-none select-none" aria-hidden="true">
      <Nav />
      <Hero fotos={foto ? [foto] : undefined} />
    </div>
  )
}

const busca = new URLSearchParams(location.search)
const inicial = busca.has('foto') ? fotoDaPrevia(busca.get('foto'), busca.get('posicao')) : null

// os textos da abertura e as fotos vêm do painel, como no site
carregarConteudo().finally(() => {
  document.documentElement.style.scrollBehavior = 'auto'
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Previa inicial={inicial} />
    </StrictMode>,
  )
})
