// src/pages/Configuracoes.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { CreditCard, ExternalLink, Loader2, Building2 } from 'lucide-react'
import MinhaEscola from '../components/escola/MinhaEscola'
import Layout from '../components/layout/Layout'
import { useAuthStore } from '../store/authStore'
import { COBRANCA_ATIVA } from '../lib/cobranca'
import { api, mensagemErro } from '../services/api'

function MinhaAssinatura({ status, onAtualizar }) {
  const navigate = useNavigate()
  const [cancelando, setCancelando] = useState(false)

  if (!status) {
    return (
      <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }}>
        <Loader2 size={14} className="animate-spin" /> Carregando…
      </div>
    )
  }

  const cancelar = async () => {
    if (!window.confirm('Cancelar a renovação automática? Você continua com acesso até o fim do período já pago.')) return
    setCancelando(true)
    try {
      const r = await api.post('/api/asaas/cancelar').then(x => x.data)
      toast.success(r.valido_ate ? `Renovação cancelada. Acesso até ${r.valido_ate}.` : 'Renovação cancelada.')
      onAtualizar()
    } catch (e) {
      toast.error(mensagemErro(e, 'Não foi possível cancelar agora.'))
    } finally {
      setCancelando(false)
    }
  }

  const pago = status.is_paid
  const linhas = pago
    ? [
        ['Plano', `Professor${status.fundador ? ' (preço de fundador)' : ''}`],
        ['Pagamento', status.metodo === 'pix' ? 'Pix' : 'Cartão de crédito'],
        ['Ciclo', status.ciclo === 'anual' ? 'Anual' : 'Mensal'],
        [status.renova_sozinho ? 'Próxima renovação' : 'Acesso até', status.valido_ate || '—'],
        ['Renovação automática', status.renova_sozinho ? 'Ligada' : 'Desligada'],
      ]
    : [['Plano', status.status === 'expirado' ? `Gratuito (assinatura venceu em ${status.valido_ate})` : 'Gratuito']]

  return (
    <div>
      <div className="space-y-3 text-sm">
        {linhas.map(([label, valor]) => (
          <div key={label} className="flex gap-2">
            <span className="text-slate-500 w-44">{label}:</span>
            <span className="font-medium">{valor}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 mt-5">
        {status.recibo_url && (
          <a href={status.recibo_url} target="_blank" rel="noreferrer" className="btn-outline text-sm py-2 gap-2">
            Ver último recibo <ExternalLink size={14} />
          </a>
        )}
        {(!pago || !status.renova_sozinho) && (
          <button onClick={() => navigate('/precos')} className="btn-primary text-sm py-2">
            {pago ? 'Somar mais tempo' : 'Assinar o plano Professor'}
          </button>
        )}
        {status.renova_sozinho && (
          <button onClick={cancelar} disabled={cancelando} className="btn-ghost text-sm py-2"
            style={{ color: 'var(--muted)' }}>
            {cancelando ? 'Cancelando…' : 'Cancelar renovação automática'}
          </button>
        )}
      </div>
    </div>
  )
}

export default function Configuracoes() {
  const { user } = useAuthStore()
  const [assinatura, setAssinatura] = useState(null)

  const carregar = () => {
    api.get('/api/asaas/status')
      .then(r => setAssinatura(r.data))
      .catch(() => setAssinatura({ is_paid: false }))
  }
  useEffect(() => { if (COBRANCA_ATIVA) carregar() }, [])

  return (
    <Layout>
      <div className="p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-6" style={{ color: 'var(--navy)' }}>Configurações</h1>
        <div className="bg-white rounded-xl border p-6" style={{ borderColor: 'var(--border)' }}>
          <h2 className="font-semibold text-lg mb-4" style={{ color: 'var(--navy)' }}>Meus Dados</h2>
          <div className="space-y-3 text-sm">
            {[
              ['Nome', user?.nome_completo || user?.username],
              ['Usuário', user?.username],
              ['Disciplina', user?.disciplina || '—'],
              ['Escola', user?.escola || '—'],
              ['MASP', user?.masp || '—'],
              ...(COBRANCA_ATIVA ? [] : [['Plano', 'Gratuito (acesso completo)']]),
            ].map(([label, valor]) => (
              <div key={label} className="flex gap-2">
                <span className="text-slate-500 w-32">{label}:</span>
                <span className="font-medium">{valor}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-4">Para alterar outros dados, entre em contato com o administrador. A escola você altera logo abaixo.</p>
        </div>

        <div className="bg-white rounded-xl border p-6 mt-6" style={{ borderColor: 'var(--border)' }}>
          <h2 className="font-semibold text-lg mb-4 flex items-center gap-2" style={{ color: 'var(--navy)' }}>
            <Building2 size={18} /> Minha escola
          </h2>
          <MinhaEscola />
        </div>

        {COBRANCA_ATIVA && (
          <div className="bg-white rounded-xl border p-6 mt-6" style={{ borderColor: 'var(--border)' }}>
            <h2 className="font-semibold text-lg mb-4 flex items-center gap-2" style={{ color: 'var(--navy)' }}>
              <CreditCard size={18} /> Minha assinatura
            </h2>
            <MinhaAssinatura status={assinatura} onAtualizar={carregar} />
          </div>
        )}
      </div>
    </Layout>
  )
}
