// src/components/forms/BNCCSelector.jsx
// Componente completo de integração BNCC
// Funcionalidades:
//   1. Filtro por disciplina + série → lista de habilidades
//   2. Auto-completar ao digitar código (ex: EF06MA01)
//   3. Busca por texto na descrição

import { useState, useEffect, useRef, useCallback } from 'react'
import { Search, ChevronDown, X, Check, BookOpen, Loader2 } from 'lucide-react'
import { useBNCC } from '../../hooks/useBNCC'
import { codigoCompleto, situacaoDoCodigo } from '../../lib/bnccBusca'

// ── Badge de habilidade selecionada ───────────────────────────────────────────
function HabilidadeBadge({ codigo, descricao, onRemove }) {
  return (
    <div
      className="flex items-start gap-2 p-3 rounded-lg border text-sm"
      style={{ background: 'var(--sage)', borderColor: '#a7f3d0' }}
    >
      {/* No celular o código fica em cima do texto; o texto quebra palavras longas em vez de sair do card */}
      <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-2">
        <div className="flex-shrink-0">
          <span className="badge badge-teal font-mono text-xs">{codigo}</span>
        </div>
        <p className="flex-1 min-w-0 text-xs leading-relaxed" style={{ color: 'var(--ink)', overflowWrap: 'anywhere' }}>
          {descricao}
        </p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="flex-shrink-0 text-gray-400 hover:text-red-500 transition-colors mt-0.5"
      >
        <X size={14} />
      </button>
    </div>
  )
}

// ── Item da lista de sugestões ────────────────────────────────────────────────
function SugestaoItem({ habilidade, onSelect, selecionada }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(habilidade)}
      className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors border-b last:border-0"
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="flex-shrink-0 mt-0.5">
        <span className="badge badge-blue font-mono text-xs">{habilidade.codigo}</span>
      </div>
      <p className="flex-1 min-w-0 text-xs leading-relaxed" style={{ color: 'var(--ink)', overflowWrap: 'anywhere' }}>
        {habilidade.descricao.length > 120
          ? habilidade.descricao.slice(0, 120) + '…'
          : habilidade.descricao}
      </p>
      {selecionada && (
        <Check size={14} className="flex-shrink-0 mt-0.5" style={{ color: 'var(--teal)' }} />
      )}
    </button>
  )
}

// ── Componente principal ──────────────────────────────────────────────────────
export default function BNCCSelector({
  disciplina,        // vem do formulário principal
  serie,             // vem do formulário principal
  onChange,          // callback: ({ codigos, habilidades, competencias }) => void
  initialCodigos,    // códigos já salvos (edição)
}) {
  const { getHabilidades, getDescricaoPorCodigo, buscar, todasHabilidades } = useBNCC()

  const [selecionadas, setSelecionadas] = useState([])   // habilidades escolhidas
  const [query, setQuery] = useState('')                 // campo de busca
  const [sugestoes, setSugestoes] = useState([])         // dropdown
  const [showLista, setShowLista] = useState(false)      // lista completa
  const [searching, setSearching] = useState(false)
  const [buscou, setBuscou] = useState(false)            // terminou uma busca (para mostrar "nenhum resultado")
  const [avisoCodigo, setAvisoCodigo] = useState('')

  // Lista completa de habilidades para disciplina+série
  const listaCompleta = getHabilidades(disciplina, serie)
  const temBNCC = listaCompleta.length > 0
  const inputRef = useRef(null)
  const dropRef = useRef(null)

  // Carrega habilidades já salvas ao editar
  useEffect(() => {
    if (!initialCodigos) return
    const codigos = initialCodigos.split(/[,\s]+/).map(c => c.trim()).filter(Boolean)
    const carregadas = codigos.map(cod => {
      const desc = getDescricaoPorCodigo(cod)
      return desc ? { codigo: cod, descricao: desc } : null
    }).filter(Boolean)
    if (carregadas.length) setSelecionadas(carregadas)
  }, [initialCodigos])

  // Notifica o formulário pai sempre que seleção mudar
  useEffect(() => {
    const codigos = selecionadas.map(h => h.codigo).join(', ')
    const habilidades = selecionadas.map(h => `${h.codigo} — ${h.descricao}`).join('\n')
    onChange?.({ codigos, habilidades, competencias: '' })
  }, [selecionadas])

  // Fechar dropdown ao clicar fora
  useEffect(() => {
    const handler = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) {
        setSugestoes([])
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Busca com debounce
  useEffect(() => {
    setBuscou(false)
    if (!query || query.length < 2) { setSugestoes([]); return }
    setSearching(true)
    const t = setTimeout(() => {
      const results = buscar(query, disciplina, serie)
      setSugestoes(results)
      setSearching(false)
      setBuscou(true)
    }, 250)
    return () => clearTimeout(t)
  }, [query, disciplina, serie])

  // Auto-completar quando digita código exato — só se a habilidade for da série escolhida
  useEffect(() => {
    const cod = query.trim().toUpperCase()
    if (!codigoCompleto(cod)) { setAvisoCodigo(''); return }
    const situacao = situacaoDoCodigo(cod, listaCompleta, todasHabilidades)
    if (situacao === 'nesta-serie') {
      const h = listaCompleta.find(x => x.codigo === cod)
      if (!selecionadas.find(x => x.codigo === cod)) adicionarHabilidade(h)
      setQuery('')
      setAvisoCodigo('')
    } else if (situacao === 'outra-serie') {
      const outra = todasHabilidades.find(x => x.codigo === cod)
      setAvisoCodigo(`${cod} é do ${outra?.serie || 'outro ano'}. Mude a série do plano para usar essa habilidade.`)
    } else {
      setAvisoCodigo(`Código ${cod} não encontrado na BNCC.`)
    }
  }, [query, serie, disciplina, listaCompleta.length])

  // Enter nunca envia o formulário nem escolhe algo invisível:
  // só adiciona quando há exatamente um resultado na lista.
  const onKeyDown = (e) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    if (sugestoes.length === 1) adicionarHabilidade(sugestoes[0])
  }

  const adicionarHabilidade = useCallback((h) => {
    setSelecionadas(prev => {
      if (prev.find(x => x.codigo === h.codigo)) return prev
      return [...prev, h]
    })
    setSugestoes([])
    setQuery('')
  }, [])

  const removerHabilidade = useCallback((codigo) => {
    setSelecionadas(prev => prev.filter(h => h.codigo !== codigo))
  }, [])

  return (
    <div className="flex flex-col gap-4">

      {/* Aviso se disciplina não tem BNCC disponível */}
      {disciplina && !temBNCC && (
        <div className="flex items-center gap-2 p-3 rounded-lg text-xs"
          style={{ background: '#fef3c7', border: '1px solid #fde68a', color: '#92400e' }}>
          <BookOpen size={14} className="flex-shrink-0" />
          Base BNCC de <strong>{disciplina}</strong> ainda não disponível. Você pode digitar os códigos manualmente.
        </div>
      )}

      {/* Campo de busca / auto-completar */}
      <div ref={dropRef} className="relative">
        <label className="label">Buscar habilidades BNCC</label>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--muted)' }} />
          {searching && (
            <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin"
              style={{ color: 'var(--muted)' }} />
          )}
          <input
            ref={inputRef}
            className="input pl-9"
            placeholder={temBNCC
              ? `Digite o código (ex: EF06MA01) ou trecho da habilidade…`
              : `Digite o código BNCC (ex: EF06MA01)…`}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            onFocus={() => query.length >= 2 && setSugestoes(buscar(query, disciplina, serie))}
          />
        </div>

        {avisoCodigo && (
          <p className="mt-2 text-xs" style={{ color: '#92400e' }}>{avisoCodigo}</p>
        )}
        {!avisoCodigo && buscou && !searching && query.trim().length >= 2 && sugestoes.length === 0 && (
          <p className="mt-2 text-xs" style={{ color: 'var(--muted)' }}>
            Nenhuma habilidade de {disciplina}{serie ? ` — ${serie}` : ''} encontrada para “{query.trim()}”.
          </p>
        )}

        {/* Dropdown de sugestões */}
        {sugestoes.length > 0 && (
          <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-white border rounded-xl shadow-lg overflow-hidden max-h-72 overflow-y-auto scrollbar-thin fade-in"
            style={{ borderColor: 'var(--border)' }}>
            <div className="px-4 py-2 border-b text-xs font-semibold" style={{ color: 'var(--muted)', borderColor: 'var(--border)' }}>
              {sugestoes.length} resultado{sugestoes.length !== 1 ? 's' : ''}
            </div>
            {sugestoes.map(h => (
              <SugestaoItem
                key={h.codigo}
                habilidade={h}
                onSelect={adicionarHabilidade}
                selecionada={!!selecionadas.find(x => x.codigo === h.codigo)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Botão lista completa */}
      {temBNCC && (
        <div>
          <button
            type="button"
            onClick={() => setShowLista(!showLista)}
            className="flex items-center gap-2 text-sm font-medium transition-colors"
            style={{ color: 'var(--blue)' }}
          >
            <ChevronDown size={15} className={`transition-transform ${showLista ? 'rotate-180' : ''}`} />
            {showLista ? 'Ocultar' : 'Ver todas as habilidades'} de {disciplina}
            {serie && ` — ${serie}`}
            <span className="badge badge-blue ml-1">{listaCompleta.length}</span>
          </button>

          {showLista && (
            <div className="mt-3 border rounded-xl overflow-hidden max-h-80 overflow-y-auto scrollbar-thin fade-in"
              style={{ borderColor: 'var(--border)' }}>
              {listaCompleta.map(h => (
                <SugestaoItem
                  key={h.codigo}
                  habilidade={h}
                  onSelect={adicionarHabilidade}
                  selecionada={!!selecionadas.find(x => x.codigo === h.codigo)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Habilidades selecionadas */}
      {selecionadas.length > 0 && (
        <div className="flex flex-col gap-2 fade-in">
          <div className="flex items-center justify-between">
            <label className="label mb-0">
              Habilidades selecionadas
              <span className="badge badge-teal ml-2">{selecionadas.length}</span>
            </label>
            <button
              type="button"
              onClick={() => setSelecionadas([])}
              className="text-xs hover:text-red-500 transition-colors"
              style={{ color: 'var(--muted)' }}
            >
              Limpar todas
            </button>
          </div>
          {selecionadas.map(h => (
            <HabilidadeBadge
              key={h.codigo}
              codigo={h.codigo}
              descricao={h.descricao}
              onRemove={() => removerHabilidade(h.codigo)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
