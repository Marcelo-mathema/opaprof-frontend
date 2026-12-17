// src/components/AvisoCotaIA.jsx
// Aviso fixo (não some sozinho) quando a IA recusa por cota: diz o que aconteceu, quando a IA volta,
// que o plano não se perdeu e, só quando faz sentido, oferece o plano Professor (em nova aba, sem perder o que foi digitado).
// O texto vem do backend (core/ai_quota.py); aqui só se organiza e se decide se mostra o botão.
import { Clock, X, Sparkles } from 'lucide-react'
import { COBRANCA_ATIVA } from '../lib/cobranca'

const CODIGOS_DE_COTA = new Set(['QUOTA_DIARIA', 'QUOTA_SEMANAL', 'ORCAMENTO_MENSAL', 'CAPACIDADE_DIARIA'])

/** Devolve o detalhe do aviso de cota (ou null) a partir do erro do axios. */
export function avisoDeCota(e) {
  const d = e?.response?.data?.detail
  if (e?.response?.status !== 429 || !d || typeof d !== 'object' || !CODIGOS_DE_COTA.has(d.code)) return null
  return d
}

export default function AvisoCotaIA({ aviso, onFechar }) {
  if (!aviso) return null
  const global = aviso.code === 'CAPACIDADE_DIARIA'
  const oferta = COBRANCA_ATIVA && aviso.upgrade_url
  const cor = global
    ? { bg: '#eff6ff', borda: '#bfdbfe', texto: '#1e3a8a' }
    : { bg: '#fef3c7', borda: '#fde68a', texto: '#92400e' }

  return (
    <div role="status" aria-live="polite" className="relative flex items-start gap-3 p-4 rounded-xl fade-in"
      style={{ background: cor.bg, border: `1px solid ${cor.borda}`, color: cor.texto }}>
      <Clock size={18} className="flex-shrink-0 mt-0.5" />
      <div className="flex-1 pr-6 text-sm">
        <p className="font-semibold mb-1">{aviso.titulo || 'A cota de IA acabou'}</p>
        <p>{aviso.message}</p>
        {oferta && (
          <div className="flex flex-wrap items-center gap-3 mt-3">
            <span className="text-xs">{aviso.upgrade_texto}</span>
            {/* Nova aba: o plano em edição (ainda não salvo) continua aberto nesta. */}
            <a href={aviso.upgrade_url} target="_blank" rel="noopener"
              className="btn gap-2 text-white text-xs py-1.5" style={{ background: '#6d28d9' }}>
              <Sparkles size={13} /> Conhecer o plano Professor
            </a>
          </div>
        )}
      </div>
      <button type="button" onClick={onFechar} aria-label="Fechar aviso"
        className="absolute right-2 top-2 p-1 rounded-lg opacity-60 hover:opacity-100">
        <X size={16} />
      </button>
    </div>
  )
}
