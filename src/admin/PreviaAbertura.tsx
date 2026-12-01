/**
 * Pré-visualização da abertura no painel: a página /previa dentro de molduras do
 * tamanho de um notebook, de um tablet e de um celular, reduzidas para caber.
 *
 * A moldura tem a largura de verdade do aparelho (1440, 820, 390), então o site
 * monta ali com o layout daquele aparelho e a foto sai com o corte que vai ter
 * no ar. Por isso dá para ver que uma foto fica boa no celular e ruim no notebook
 * antes de publicar, e escolher em quais aparelhos ela entra.
 */
import { useEffect, useMemo, useRef, useState } from 'react'

export type Aparelho = 'notebook' | 'tablet' | 'celular'

export const APARELHOS: {
  id: Aparelho
  rotulo: string
  coluna: 'no_notebook' | 'no_tablet' | 'no_celular'
  largura: number
  altura: number
}[] = [
  { id: 'notebook', rotulo: 'Notebook', coluna: 'no_notebook', largura: 1440, altura: 900 },
  { id: 'tablet', rotulo: 'Tablet', coluna: 'no_tablet', largura: 820, altura: 1180 },
  { id: 'celular', rotulo: 'Celular', coluna: 'no_celular', largura: 390, altura: 844 },
]

export const COLUNAS_APARELHO = APARELHOS.map((a) => a.coluna)

/** "Notebook, tablet e celular" / "Só no celular" / "Nenhum aparelho", para a lista */
export function ondeAparece(r: Record<string, unknown>): string {
  const em = APARELHOS.filter((a) => r[a.coluna] !== 0 && r[a.coluna] !== false)
  if (em.length === APARELHOS.length) return 'Notebook, tablet e celular'
  if (em.length === 0) return 'Nenhum aparelho'
  const nomes = em.map((a) => a.rotulo.toLowerCase())
  return em.length === 1 ? `Só no ${nomes[0]}` : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`.replace(/^./, (c) => c.toUpperCase())
}

/**
 * Uma moldura. Com `foto`, mostra só ela; sem, a abertura como está no ar.
 * Mudar o enquadramento manda a posição nova para dentro (postMessage), sem
 * recarregar a página da moldura.
 */
export function Moldura({
  aparelho,
  altura,
  foto,
  posicao,
  versao = 0,
}: {
  aparelho: (typeof APARELHOS)[number]
  /** altura da moldura na tela do painel, em px */
  altura: number
  foto?: string | null
  posicao?: string
  /** muda para recarregar (a abertura no ar mudou) */
  versao?: number
}) {
  const ref = useRef<HTMLIFrameElement>(null)
  const escala = altura / aparelho.altura
  // a página da moldura só muda quando troca a foto (ou a abertura no ar mudou):
  // o enquadramento vai por mensagem, para não recarregar a cada arrastada
  const posicaoAtual = useRef(posicao)
  posicaoAtual.current = posicao
  const src = useMemo(() => endereco(foto, posicaoAtual.current, versao), [foto, versao])

  useEffect(() => {
    if (!foto) return
    ref.current?.contentWindow?.postMessage({ tipo: 'previa-abertura', foto, posicao }, location.origin)
  }, [foto, posicao])

  return (
    <div
      className="moldura"
      style={{ width: Math.round(aparelho.largura * escala), height: altura }}
      data-aparelho={aparelho.id}
    >
      <iframe
        ref={ref}
        title={`Abertura no ${aparelho.rotulo.toLowerCase()}`}
        src={src}
        width={aparelho.largura}
        height={aparelho.altura}
        tabIndex={-1}
        loading="lazy"
        style={{ transform: `scale(${escala})` }}
        onLoad={() => {
          if (foto) ref.current?.contentWindow?.postMessage({ tipo: 'previa-abertura', foto, posicao }, location.origin)
        }}
      />
    </div>
  )
}

function endereco(foto?: string | null, posicao?: string, versao = 0) {
  if (!foto) return versao ? `/previa?v=${versao}` : '/previa'
  const p = new URLSearchParams({ foto, posicao: posicao ?? '50% 0%' })
  return `/previa?${p}`
}

/**
 * No formulário de uma foto da abertura: as três molduras com a foto escolhida
 * e, embaixo de cada uma, a chave daquele aparelho.
 */
export function CampoAparelhos({
  dados,
  mudar,
}: {
  dados: Record<string, unknown>
  mudar: (nome: string, valor: unknown) => void
}) {
  const [ampliado, setAmpliado] = useState<Aparelho | null>(null)
  const foto = dados.foto_id ? (dados.foto_url as string | undefined) : undefined
  const posicao = String(dados.foto_posicao ?? '50% 0%')
  const ligado = (c: string) => dados[c] !== 0 && dados[c] !== false
  const todos = APARELHOS.every((a) => ligado(a.coluna))
  const nenhum = APARELHOS.every((a) => !ligado(a.coluna))

  return (
    <div className="campo aparelhos">
      <span className="campo__rotulo">Onde esta foto aparece</span>
      <span className="campo__dica">
        Veja como a abertura fica em cada aparelho e marque onde esta foto entra. O enquadramento acima vale para os três.
      </span>

      {!foto ? (
        <p className="aparelhos__vazio">Escolha a foto para ver a pré-visualização.</p>
      ) : (
        <div className="aparelhos__molduras">
          {APARELHOS.map((a) => (
            <figure key={a.id} className={`aparelho ${ligado(a.coluna) ? '' : 'aparelho--fora'}`}>
              <div className="aparelho__tela">
                <Moldura aparelho={a} altura={190} foto={foto} posicao={posicao} />
                <button
                  type="button"
                  className="aparelho__ampliar"
                  onClick={() => setAmpliado(a.id)}
                  aria-label={`Ampliar a pré-visualização no ${a.rotulo.toLowerCase()}`}
                  title="Ampliar"
                />
              </div>
              <figcaption>
                <label className="campo--marcar aparelho__chave">
                  <input
                    type="checkbox"
                    checked={ligado(a.coluna)}
                    onChange={(e) => mudar(a.coluna, e.target.checked ? 1 : 0)}
                  />
                  <span className="campo__rotulo">{a.rotulo}</span>
                </label>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      <div className="aparelhos__acoes">
        {!todos && (
          <button
            type="button"
            className="btn btn--secundario"
            onClick={() => APARELHOS.forEach((a) => mudar(a.coluna, 1))}
          >
            Usar nos três
          </button>
        )}
        {nenhum && (
          <span className="campo__dica aparelhos__alerta" role="status">
            Sem nenhum aparelho marcado, esta foto não aparece no site.
          </span>
        )}
      </div>

      {ampliado && foto && (
        <Ampliada aparelho={ampliado} foto={foto} posicao={posicao} aoFechar={() => setAmpliado(null)} />
      )}
    </div>
  )
}

/** Uma moldura grande, para olhar com calma. */
function Ampliada({
  aparelho,
  foto,
  posicao,
  aoFechar,
}: {
  aparelho: Aparelho
  foto?: string
  posicao?: string
  aoFechar: () => void
}) {
  const a = APARELHOS.find((x) => x.id === aparelho)!
  const altura = Math.min(
    Math.round(window.innerHeight * 0.72),
    Math.round(((window.innerWidth - 64) * a.altura) / a.largura),
  )
  useFecharComEsc(aoFechar)
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={`Abertura no ${a.rotulo.toLowerCase()}`}>
      <div className="modal__fundo" onClick={aoFechar} />
      <div className="modal__caixa modal__caixa--previa">
        <header className="modal__topo">
          <h3>Abertura no {a.rotulo.toLowerCase()}</h3>
          <button type="button" className="btn btn--fantasma" onClick={aoFechar}>
            Fechar
          </button>
        </header>
        <div className="previa__palco">
          <Moldura aparelho={a} altura={altura} foto={foto} posicao={posicao} />
        </div>
      </div>
    </div>
  )
}

/**
 * Na página "Fotos da abertura": as três molduras com a abertura como está no
 * ar, cada aparelho com as fotos dele se revezando.
 */
export function PreviaDoSite({ versao, aoFechar }: { versao: number; aoFechar: () => void }) {
  const [altura, setAltura] = useState(() => Math.min(Math.round(window.innerHeight * 0.5), 360))
  useEffect(() => {
    const r = () => setAltura(Math.min(Math.round(window.innerHeight * 0.5), 360))
    window.addEventListener('resize', r)
    return () => window.removeEventListener('resize', r)
  }, [])
  useFecharComEsc(aoFechar)

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="Pré-visualizar a abertura">
      <div className="modal__fundo" onClick={aoFechar} />
      <div className="modal__caixa modal__caixa--previa">
        <header className="modal__topo">
          <h3>A abertura em cada aparelho</h3>
          <button type="button" className="btn btn--fantasma" onClick={aoFechar}>
            Fechar
          </button>
        </header>
        <p className="campo__dica">
          Como está no ar agora: cada aparelho mostra as fotos marcadas para ele, se revezando.
        </p>
        <div className="aparelhos__molduras aparelhos__molduras--site">
          {APARELHOS.map((a) => (
            <figure key={a.id} className="aparelho">
              <Moldura aparelho={a} altura={altura} versao={versao} />
              <figcaption className="campo__rotulo">{a.rotulo}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  )
}

function useFecharComEsc(aoFechar: () => void) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      aoFechar()
    }
    // na captura: o Esc fecha a moldura ampliada antes de fechar o formulário de trás
    window.addEventListener('keydown', esc, true)
    return () => window.removeEventListener('keydown', esc, true)
  }, [aoFechar])
}
