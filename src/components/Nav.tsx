import { useState, useEffect, useRef, type CSSProperties, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { Menu, X } from 'lucide-react'
import { AGENDA_URL } from '../content/site'
import { LogoNaCaixa } from './Logo'

const links = [
  { label: 'Quem é',      href: '#sobre' },
  { label: 'Serviços',    href: '#servicos' },
  { label: 'Consultoria', href: '#consultoria' },
  { label: 'Instrutor',   href: '#instrutor' },
  { label: 'Portfólio',   href: '#portfolio' },
]

/**
 * Menu completo só a partir de 1024px (lg). No tablet em pé (768 a 1023) os cinco
 * links + logo + "Agendar horário" não cabem numa linha: quebravam "Quem é" e o
 * botão em duas linhas e cortavam o botão na borda. Ali vale o menu lateral.
 */
const LARGURA_MENU_COMPLETO = 1024

/**
 * Com o menu aberto o fundo fica travado (position: fixed) e o scrollY vira 0; ao
 * fechar ele volta. Esses dois saltos não são o visitante rolando: ignorados, senão a
 * barra sumia logo depois de fechar o menu.
 */
const fundoTravado = () => document.body.style.position === 'fixed'

function useScrollDirection() {
  const [hidden, setHidden] = useState(false)
  const lastY = useRef(0)

  useEffect(() => {
    const onScroll = () => {
      if (fundoTravado()) return
      const y = window.scrollY
      if (y < 80) { setHidden(false); lastY.current = y; return }
      setHidden(y > lastY.current)
      lastY.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return hidden
}

/** Trava o fundo com o menu aberto. position:fixed, e não overflow:hidden, porque o iOS ignora o overflow. */
function useTravarRolagem(travar: boolean) {
  useEffect(() => {
    if (!travar) return
    const y = window.scrollY
    const b = document.body.style
    const antes = { position: b.position, top: b.top, width: b.width }
    b.position = 'fixed'
    b.top = `-${y}px`
    b.width = '100%'
    return () => {
      b.position = antes.position
      b.top = antes.top
      b.width = antes.width
      // volta na hora para onde estava (sem o scroll suave do html)
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })
    }
  }, [travar])
}

const overlayBase: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 9998,
  background: 'rgba(12,12,12,0.7)',
  backdropFilter: 'blur(4px)',
  WebkitBackdropFilter: 'blur(4px)',
  transition: 'opacity 400ms ease',
}

const painelBase: CSSProperties = {
  position: 'fixed',
  top: 0,
  right: 0,
  height: '100%',
  width: 'min(80vw, 340px)',
  zIndex: 9999,
  background: '#0c0c0c',
  borderLeft: '1px solid rgba(58,58,58,0.4)',
  boxShadow: '-24px 0 48px rgba(0,0,0,0.5)',
  transition: 'transform 450ms cubic-bezier(.22,.61,.36,1), opacity 300ms ease',
  overflowY: 'auto',
}

export default function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const hidden = useScrollDirection()
  const botaoRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onScroll = () => !fundoTravado() && setScrolled(window.scrollY > 60)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useTravarRolagem(menuOpen)

  // Esc fecha e devolve o foco ao botão; virar o tablet para deitado (menu completo) também fecha
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setMenuOpen(false)
      botaoRef.current?.focus()
    }
    const mq = window.matchMedia(`(min-width: ${LARGURA_MENU_COMPLETO}px)`)
    const onMq = () => mq.matches && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    mq.addEventListener('change', onMq)
    return () => {
      window.removeEventListener('keydown', onKey)
      mq.removeEventListener('change', onMq)
    }
  }, [menuOpen])

  const close = () => setMenuOpen(false)

  /**
   * Link do menu lateral: com o fundo travado o navegador não rola até a seção. Fecha,
   * espera o fundo destravar e só então rola até lá.
   */
  const irPara = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault()
    close()
    window.setTimeout(() => {
      document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' })
      history.replaceState(null, '', href)
    }, 60)
  }

  return (
    <>
      <a
        href="#sobre"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[10000] focus:bg-gold focus:text-carbon focus:px-4 focus:py-2 focus:text-xs focus:tracking-ultra focus:uppercase"
      >
        Ir ao conteúdo
      </a>

      <header
        className={`fixed top-0 left-0 right-0 z-50 border-b transition-[transform,background-color,backdrop-filter,border-color] duration-500 ${
          hidden && !menuOpen ? '-translate-y-full' : 'translate-y-0'
        } ${
          scrolled
            ? 'bg-carbon/95 backdrop-blur-md [-webkit-backdrop-filter:blur(12px)] border-white/[0.06]'
            : 'bg-transparent border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 md:px-8 lg:px-10 xl:px-12 py-4 flex items-center justify-between gap-6">

          {/* Logo */}
          <a href="#" aria-label="Stewer Gabriel" className="group flex items-center gap-2 shrink-0">
            <LogoNaCaixa altura={64} />
            <span className="font-serif text-cream text-lg leading-tight tracking-wide whitespace-nowrap group-hover:text-gold transition-colors duration-300">
              Stewer Gabriel
            </span>
          </a>

          {/* Menu completo: notebook e tablet deitado */}
          <nav aria-label="Principal" className="hidden lg:flex items-center gap-7 xl:gap-10">
            {links.map(l => (
              <a
                key={l.href}
                href={l.href}
                className="text-sand text-[11px] tracking-[0.25em] xl:tracking-ultra uppercase whitespace-nowrap hover:text-cream transition-colors duration-300"
              >
                {l.label}
              </a>
            ))}
            <a
              href={AGENDA_URL}
              className="shrink-0 whitespace-nowrap text-[11px] tracking-[0.25em] xl:tracking-ultra uppercase text-gold border border-gold/50 px-5 py-2 hover:bg-gold hover:text-carbon transition-[background-color,color] duration-300"
            >
              Agendar horário
            </a>
          </nav>

          {/* Celular e tablet em pé: atalho de agendar + menu lateral */}
          <div className="lg:hidden flex items-center gap-5">
            <a
              href={AGENDA_URL}
              className="hidden md:inline-block whitespace-nowrap text-[11px] tracking-[0.25em] uppercase text-gold border border-gold/50 px-5 py-2 hover:bg-gold hover:text-carbon transition-[background-color,color] duration-300"
            >
              Agendar horário
            </a>
            <button
              ref={botaoRef}
              type="button"
              className="p-1 text-cream"
              onClick={() => setMenuOpen(v => !v)}
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={menuOpen}
              aria-controls="menu-lateral"
            >
              <Menu size={26} strokeWidth={1.25} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {createPortal(
        <>
          <div
            aria-hidden="true"
            onClick={close}
            style={{ ...overlayBase, opacity: menuOpen ? 1 : 0, pointerEvents: menuOpen ? 'auto' : 'none' }}
          />
          <div
            id="menu-lateral"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            aria-hidden={!menuOpen}
            {...(!menuOpen ? { inert: '' } : {})}
            style={{
              ...painelBase,
              transform: menuOpen ? 'translateX(0)' : 'translateX(100%)',
              opacity: menuOpen ? 1 : 0,
              pointerEvents: menuOpen ? 'auto' : 'none',
            }}
          >
            <div className="flex justify-end px-6 pt-6">
              <button
                type="button"
                onClick={() => { close(); botaoRef.current?.focus() }}
                aria-label="Fechar menu"
                className="p-1 text-cream"
              >
                <X size={26} strokeWidth={1.25} aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Menu" className="flex flex-col gap-8 px-8 pt-14 pb-10">
              {links.map(l => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={e => irPara(e, l.href)}
                  className="text-sand text-xs tracking-ultra uppercase hover:text-cream transition-colors duration-300"
                >
                  {l.label}
                </a>
              ))}

              <div className="w-8 h-px bg-wire/40 mt-2" />

              <a
                href={AGENDA_URL}
                onClick={close}
                className="text-gold text-xs tracking-ultra uppercase hover:text-cream transition-colors duration-300"
              >
                Agendar horário
              </a>
            </nav>
          </div>
        </>,
        document.body,
      )}
    </>
  )
}
