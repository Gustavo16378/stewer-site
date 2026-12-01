/**
 * Uma página de lista do painel (fotos da abertura, números, serviços,
 * consultoria, ensino, fotos das aulas, portfólio): itens na ordem do site,
 * com reordenar, esconder, editar e apagar. O formulário abre num painel
 * lateral.
 */
import { useCallback, useEffect, useState } from 'react'
import { api, type Midia, type Registro } from './api'
import type { CampoForm, ConfigEntidade } from './config'
import { SeletorFoto } from './Fotos'
import { CampoAparelhos, COLUNAS_APARELHO, PreviaDoSite } from './PreviaAbertura'
import { BotaoPerigoso, Carregando, useAvisar } from './ui'

type Rascunho = Record<string, unknown>

export function PaginaLista({ cfg }: { cfg: ConfigEntidade }) {
  const [itens, setItens] = useState<Registro[] | null>(null)
  const [editando, setEditando] = useState<Rascunho | null>(null)
  const [escolhendo, setEscolhendo] = useState(false)
  // abertura: as três molduras com o que está no ar; a versão recarrega depois de cada mudança
  const [previa, setPrevia] = useState(false)
  const [versaoPrevia, setVersaoPrevia] = useState(1)
  const comAparelhos = cfg.grupos.some((g) => g.campos.some((c) => c.tipo === 'aparelhos'))
  const avisar = useAvisar()

  const carregar = useCallback(async () => {
    try {
      const { itens } = await api<{ itens: Registro[] }>(`/admin/${cfg.rota}`)
      setItens(itens)
      setVersaoPrevia((v) => v + 1)
    } catch (e) {
      avisar((e as Error).message, 'erro')
    }
  }, [cfg.rota, avisar])

  useEffect(() => {
    setItens(null)
    setEditando(null)
    carregar()
  }, [carregar])

  async function mover(indice: number, direcao: -1 | 1) {
    if (!itens) return
    const alvo = indice + direcao
    if (alvo < 0 || alvo >= itens.length) return
    const nova = [...itens]
    ;[nova[indice], nova[alvo]] = [nova[alvo], nova[indice]]
    setItens(nova)
    try {
      await api(`/admin/${cfg.rota}/ordem`, { method: 'PUT', json: { ids: nova.map((i) => i.id) } })
    } catch (e) {
      avisar((e as Error).message, 'erro')
      carregar()
    }
  }

  async function alternarVisivel(item: Registro) {
    const visivel = item.visivel ? 0 : 1
    setItens((l) => l?.map((i) => (i.id === item.id ? { ...i, visivel } : i)) ?? null)
    try {
      const r = await api<{ item: Registro }>(`/admin/${cfg.rota}/${item.id}`, { method: 'PUT', json: { visivel } })
      // guarda a versão nova, senão a próxima edição acharia que alguém mexeu no meio
      setItens((l) => l?.map((i) => (i.id === item.id ? { ...i, ...r.item } : i)) ?? null)
      setVersaoPrevia((v) => v + 1)
      avisar(visivel ? 'Agora aparece no site.' : 'Escondido do site.')
    } catch (e) {
      avisar((e as Error).message, 'erro')
      carregar()
    }
  }

  async function apagar(item: Registro) {
    try {
      await api(`/admin/${cfg.rota}/${item.id}`, { method: 'DELETE' })
      setItens((l) => l?.filter((i) => i.id !== item.id) ?? null)
      setEditando(null)
      avisar(cfg.feminino ? `${cap(cfg.singular)} apagada.` : `${cap(cfg.singular)} apagado.`)
    } catch (e) {
      avisar((e as Error).message, 'erro')
    }
  }

  /** lista só de fotos: escolher a foto já cria o item no fim da lista */
  async function adicionarFoto(m: Midia) {
    setEscolhendo(false)
    try {
      const { item } = await api<{ item: Registro }>(`/admin/${cfg.rota}`, {
        method: 'POST',
        json: { ...cfg.vazio, foto_id: m.id },
      })
      setItens((l) => [...(l ?? []), item])
      avisar('Foto adicionada no fim da lista. Use as setas para mudar a posição.')
    } catch (e) {
      avisar((e as Error).message, 'erro')
    }
  }

  return (
    <section className="pagina">
      <header className="pagina__topo">
        <div>
          <h2 className="pagina__titulo">{cfg.titulo}</h2>
          <p className="pagina__descricao">{cfg.descricao}</p>
        </div>
        <div className="pagina__acoes">
          {comAparelhos && (
            <button type="button" className="btn btn--secundario" onClick={() => setPrevia(true)}>
              Ver nos aparelhos
            </button>
          )}
          <a className="btn btn--fantasma" href={`/${cfg.secao}`} target="_blank" rel="noopener">
            Ver no site ↗
          </a>
          <button
            type="button"
            className="btn btn--primario"
            onClick={() => (cfg.soFoto ? setEscolhendo(true) : setEditando({ ...cfg.vazio }))}
          >
            + {cfg.novo}
          </button>
        </div>
      </header>

      {!itens ? (
        <Carregando />
      ) : itens.length === 0 ? (
        <p className="vazio">Nada por aqui ainda. Clique em “{cfg.novo}” para começar.</p>
      ) : (
        <ol className={`lista ${cfg.soFoto ? 'lista--fotos' : ''}`}>
          {itens.map((item, i) => (
            <li key={item.id} className={`linha ${item.visivel ? '' : 'linha--oculta'}`}>
              <div className="linha__ordem">
                <button
                  type="button"
                  className="btn-icone"
                  aria-label={`Subir ${cfg.rotuloItem(item)}`}
                  disabled={i === 0}
                  onClick={() => mover(i, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="btn-icone"
                  aria-label={`Descer ${cfg.rotuloItem(item)}`}
                  disabled={i === itens.length - 1}
                  onClick={() => mover(i, 1)}
                >
                  ↓
                </button>
              </div>

              {'foto_id' in item &&
                (item.foto_url ? (
                  <img
                    className="linha__foto"
                    src={String(item.foto_url)}
                    alt=""
                    style={{ objectPosition: String(item.foto_posicao ?? '50% 50%') }}
                  />
                ) : (
                  <span className="linha__foto linha__foto--vazia" aria-hidden="true" />
                ))}

              <button type="button" className="linha__texto" onClick={() => setEditando({ ...item })}>
                <strong>{cfg.rotuloItem(item)}</strong>
                <span>{cfg.detalheItem(item)}</span>
              </button>

              <label className="chave" title="Mostrar no site">
                <input
                  type="checkbox"
                  checked={!!item.visivel}
                  aria-label={`Mostrar no site: ${cfg.rotuloItem(item)}`}
                  onChange={() => alternarVisivel(item)}
                />
                <span className="chave__trilho" aria-hidden="true" />
                <span className="chave__texto">{item.visivel ? 'No site' : 'Oculto'}</span>
              </label>
            </li>
          ))}
        </ol>
      )}

      {editando && (
        <Formulario
          cfg={cfg}
          inicial={editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={(salvo) => {
            setItens((l) => {
              if (!l) return l
              const existe = l.some((i) => i.id === salvo.id)
              return existe ? l.map((i) => (i.id === salvo.id ? { ...i, ...salvo } : i)) : [...l, salvo]
            })
            setEditando(null)
            carregar()
          }}
          aoApagar={editando.id ? () => apagar(editando as Registro) : undefined}
        />
      )}

      {escolhendo && <SeletorFoto atual={null} aoFechar={() => setEscolhendo(false)} aoEscolher={adicionarFoto} />}

      {previa && <PreviaDoSite versao={versaoPrevia} aoFechar={() => setPrevia(false)} />}
    </section>
  )
}

function Formulario({
  cfg,
  inicial,
  aoFechar,
  aoSalvar,
  aoApagar,
}: {
  cfg: ConfigEntidade
  inicial: Rascunho
  aoFechar: () => void
  aoSalvar: (r: Registro) => void
  aoApagar?: () => void
}) {
  const [dados, setDados] = useState<Rascunho>(inicial)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [seletor, setSeletor] = useState<CampoForm | null>(null)
  const avisar = useAvisar()
  const novo = !inicial.id

  const mudar = (nome: string, valor: unknown) => setDados((d) => ({ ...d, [nome]: valor }))

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !seletor && aoFechar()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [aoFechar, seletor])

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setErro(null)

    /*
     * Manda só as colunas do formulário (nunca id, ordem ou foto_url). Na
     * edição, só as que mudaram, junto com a versão que estava aberta: se
     * outra pessoa salvou no meio, a API recusa em vez de apagar a mudança dela.
     */
    const corpo: Rascunho = {}
    const colunas = cfg.grupos.flatMap((g) =>
      g.campos.flatMap((c) =>
        c.tipo === 'foto' && c.posicao ? [c.nome, c.posicao] : c.tipo === 'aparelhos' ? COLUNAS_APARELHO : [c.nome],
      ),
    )
    for (const coluna of colunas) {
      const valor = dados[coluna] ?? (coluna.endsWith('_posicao') ? '50% 50%' : coluna.startsWith('no_') ? 1 : null)
      if (novo || valor !== (inicial[coluna] ?? null)) corpo[coluna] = valor
    }
    if (!novo) {
      if (Object.keys(corpo).length === 0) {
        aoFechar()
        return
      }
      corpo.versao = inicial.versao ?? 0
    }

    try {
      const { item } = novo
        ? await api<{ item: Registro }>(`/admin/${cfg.rota}`, { method: 'POST', json: corpo })
        : await api<{ item: Registro }>(`/admin/${cfg.rota}/${inicial.id}`, { method: 'PUT', json: corpo })
      avisar(novo ? `${cap(cfg.singular)} ${cfg.feminino ? 'criada' : 'criado'}.` : 'Alterações salvas.')
      aoSalvar(item)
    } catch (e) {
      setErro((e as Error).message)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="gaveta" role="dialog" aria-modal="true" aria-label={novo ? cfg.novo : `Editar ${cfg.singular}`}>
      <div className="gaveta__fundo" onClick={aoFechar} />
      <form
        className={`gaveta__painel ${cfg.grupos.some((g) => g.campos.some((c) => c.tipo === 'aparelhos')) ? 'gaveta__painel--larga' : ''}`}
        onSubmit={salvar}
        noValidate
      >
        <header className="gaveta__topo">
          <h3>{novo ? cfg.novo : `Editar ${cfg.singular}`}</h3>
          <button type="button" className="btn btn--fantasma" onClick={aoFechar}>
            Fechar
          </button>
        </header>

        <div className="gaveta__corpo">
          {cfg.grupos.map((g, gi) => (
            <fieldset key={gi} className={`grupo ${g.lado ? 'grupo--lado' : ''}`}>
              {g.titulo && <legend className="grupo__titulo">{g.titulo}</legend>}
              {g.dica && <p className="grupo__dica">{g.dica}</p>}
              <div className="grupo__campos">
                {g.campos.map((c) => (
                  <Campo
                    key={c.nome}
                    campo={c}
                    dados={dados}
                    mudar={mudar}
                    abrirSeletor={() => setSeletor(c)}
                  />
                ))}
              </div>
            </fieldset>
          ))}
        </div>

        <footer className="gaveta__rodape">
          {erro && (
            <p className="erro" role="alert">
              {erro}
            </p>
          )}
          <div className="gaveta__acoes">
            {aoApagar && (
              <BotaoPerigoso confirmar="Apagar mesmo?" aoConfirmar={aoApagar}>
                Apagar
              </BotaoPerigoso>
            )}
            <span className="espaco" />
            <button type="button" className="btn btn--fantasma" onClick={aoFechar}>
              Cancelar
            </button>
            <button type="submit" className="btn btn--primario" disabled={salvando}>
              {salvando ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </footer>
      </form>

      {seletor && (
        <SeletorFoto
          atual={(dados[seletor.nome] as number) ?? null}
          aoFechar={() => setSeletor(null)}
          aoEscolher={(m: Midia) => {
            setDados((d) => ({ ...d, [seletor.nome]: m.id, foto_url: m.url, foto_alt: m.alt }))
            setSeletor(null)
          }}
        />
      )}
    </div>
  )
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** a altura do foco da foto, lida e escrita no formato "50% N%" */
function lerFoco(posicao: unknown) {
  const m = /50% (\d+)%/.exec(String(posicao ?? ''))
  return m ? Number(m[1]) : 50
}

function Campo({
  campo: c,
  dados,
  mudar,
  abrirSeletor,
}: {
  campo: CampoForm
  dados: Rascunho
  mudar: (nome: string, valor: unknown) => void
  abrirSeletor: () => void
}) {
  const valor = dados[c.nome]
  const id = `campo-${c.nome}`
  const obrigatorio = 'obrigatorio' in c && c.obrigatorio
  const rotulo = (
    <span className="campo__rotulo">
      {c.rotulo}
      {obrigatorio && <span className="campo__obrigatorio"> *</span>}
    </span>
  )
  const dica = 'dica' in c && c.dica ? <span className="campo__dica">{c.dica}</span> : null

  switch (c.tipo) {
    case 'aparelhos':
      return <CampoAparelhos dados={dados} mudar={mudar} />

    case 'texto':
      return (
        <label className="campo" htmlFor={id}>
          {rotulo}
          <input
            id={id}
            type="text"
            value={String(valor ?? '')}
            maxLength={c.max}
            onChange={(e) => mudar(c.nome, e.target.value)}
          />
          {dica}
        </label>
      )

    case 'area': {
      const texto = String(valor ?? '')
      return (
        <label className="campo" htmlFor={id}>
          {rotulo}
          <textarea id={id} rows={3} value={texto} maxLength={c.max} onChange={(e) => mudar(c.nome, e.target.value)} />
          <span className="campo__dica campo__dica--linha">
            <span>{'dica' in c ? c.dica : ''}</span>
            <span className={texto.length > c.max * 0.9 ? 'campo__contador--cheio' : ''}>
              {texto.length}/{c.max}
            </span>
          </span>
        </label>
      )
    }

    case 'bool':
      return (
        <label className="campo campo--marcar">
          <input type="checkbox" checked={!!valor} onChange={(e) => mudar(c.nome, e.target.checked ? 1 : 0)} />
          <span>
            <span className="campo__rotulo">{c.rotulo}</span>
            {dica}
          </span>
        </label>
      )

    case 'foto': {
      const url = dados.foto_url as string | undefined
      const foco = c.posicao ? lerFoco(dados[c.posicao]) : 50
      return (
        <div className="campo">
          {rotulo}
          <div className="foto-campo">
            {valor && url ? (
              <img
                src={url}
                alt=""
                className="foto-campo__previa"
                style={{ objectPosition: `50% ${foco}%` }}
              />
            ) : (
              <span className="foto-campo__previa foto-campo__previa--vazia">sem foto</span>
            )}
            <div className="foto-campo__acoes">
              <button type="button" className="btn btn--secundario" onClick={abrirSeletor}>
                {valor ? 'Trocar foto' : 'Escolher foto'}
              </button>
              {valor && !obrigatorio ? (
                <button type="button" className="btn btn--fantasma" onClick={() => mudar(c.nome, null)}>
                  Tirar foto
                </button>
              ) : null}
              {c.posicao && valor ? (
                <label className="foco">
                  <span className="campo__dica">Enquadramento: arraste para escolher a parte que aparece</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={foco}
                    onChange={(e) => mudar(c.posicao!, `50% ${e.target.value}%`)}
                    aria-label="Enquadramento vertical da foto"
                  />
                  <span className="foco__rotulos" aria-hidden="true">
                    <span>topo</span>
                    <span>meio</span>
                    <span>base</span>
                  </span>
                </label>
              ) : null}
            </div>
          </div>
        </div>
      )
    }
  }
}
