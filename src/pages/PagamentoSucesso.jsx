// src/pages/PagamentoSucesso.jsx
// Página exibida na volta do pagamento no Asaas

import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, ArrowRight, Sparkles } from 'lucide-react'
import { api } from '../services/api'
import { useAuthStore } from '../store/authStore'

export default function PagamentoSucesso() {
  const [params] = useSearchParams()
  const navigate  = useNavigate()
  const { user, setAuth } = useAuthStore()
  const [loading, setLoading] = useState(true)

  const [confirmado, setConfirmado] = useState(false)

  useEffect(() => {
    // O Asaas avisa o servidor por webhook; consulta o status por até ~40 s
    let vivo = true
    let tentativas = 0
    const checar = async () => {
      tentativas += 1
      try {
        const st = await api.get('/api/asaas/status').then(r => r.data)
        if (st.is_paid) {
          const token = localStorage.getItem('opa5_token')
          if (token) setAuth({ ...user, plan_type: st.plan_type }, token)
          if (vivo) { setConfirmado(true); setLoading(false) }
          return
        }
      } catch { /* tenta de novo */ }
      if (!vivo) return
      if (tentativas < 14) setTimeout(checar, 3000)
      else setLoading(false)
    }
    checar()
    return () => { vivo = false }
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center px-4"
      style={{ background: 'var(--slate)' }}>
      <div className="max-w-md w-full text-center fade-in">

        {/* Logo */}
        <div className="flex items-center justify-center mb-8">
          <img src="/logo_opa.png" alt="OPA — Otimização do Plano de Aula" className="h-14 w-auto" />
        </div>

        {/* Ícone de sucesso */}
        <div className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6"
          style={{ background: 'var(--sage)' }}>
          <CheckCircle2 size={48} style={{ color: 'var(--teal)' }} />
        </div>

        <h1 className="font-display text-3xl mb-3" style={{ color: 'var(--navy)' }}>
          {confirmado ? 'Pagamento confirmado!' : loading ? 'Confirmando seu pagamento…' : 'Pagamento recebido'}
        </h1>
        <p className="text-base mb-2" style={{ color: 'var(--muted)' }}>
          Bem-vindo ao plano <strong style={{ color: 'var(--teal)' }}>Professor</strong>!
        </p>
        <p className="text-sm mb-8" style={{ color: 'var(--muted)' }}>
          {confirmado
            ? 'Seu acesso foi ativado. Agora você tem uma cota de IA 3 vezes maior.'
            : loading
              ? 'Isso costuma levar alguns segundos.'
              : 'A confirmação ainda não chegou. Ela pode levar alguns minutos; o plano é ativado sozinho assim que o Asaas confirmar.'}
        </p>

        {/* Destaques do plano */}
        <div className="card p-6 text-left mb-8">
          <p className="text-xs font-semibold uppercase tracking-wide mb-4"
            style={{ color: 'var(--muted)' }}>
            O que você ganhou acesso:
          </p>
          {[
            'Cota de IA 3 vezes maior',
            'Geração de planos com IA',
            'Relatório SAA para inclusão',
            'PDF com logo da escola',
            'Integração BNCC completa',
          ].map(item => (
            <div key={item} className="flex items-center gap-2.5 mb-2.5">
              <Sparkles size={14} style={{ color: 'var(--teal)', flexShrink: 0 }} />
              <span className="text-sm" style={{ color: 'var(--ink)' }}>{item}</span>
            </div>
          ))}
        </div>

        <button
          onClick={() => navigate('/plano/novo')}
          disabled={loading}
          className="btn-primary w-full py-3 gap-2 text-base"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"
                  strokeDasharray="40" strokeDashoffset="10" />
              </svg>
              Ativando sua conta…
            </span>
          ) : (
            <>
              Criar meu primeiro plano
              <ArrowRight size={16} />
            </>
          )}
        </button>

        <button
          onClick={() => navigate('/dashboard')}
          className="btn-ghost w-full mt-3 text-sm">
          Ir para o dashboard
        </button>
        <button
          onClick={() => navigate('/configuracoes')}
          className="btn-ghost w-full mt-1 text-sm">
          Ver minha assinatura e recibo
        </button>
      </div>
    </div>
  )
}
