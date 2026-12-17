// src/pages/Dashboard.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus, FileText, Sparkles, Trash2, Edit3,
  Download, BookOpen, Users, Clock, AlertCircle, Zap, Gift, Copy, Megaphone, X
} from 'lucide-react'
import toast from 'react-hot-toast'
import { planosAPI, api, mensagemErro } from '../services/api'
import { useAuthStore } from '../store/authStore'
import Layout from '../components/layout/Layout'
import { rotuloPlanos } from '../lib/bnccEtapa'
import { COBRANCA_ATIVA } from '../lib/cobranca'

function StatCard({ icon: Icon, label, value, color, title }) {
  return (
    <div title={title} className="card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 fade-in min-w-0">
      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: color + '18' }}>
        <Icon size={20} style={{ color }} />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-display leading-tight" style={{ color: 'var(--navy)' }}>{value}</p>
        <p className="text-xs leading-snug" style={{ color: 'var(--muted)' }}>{label}</p>
      </div>
    </div>
  )
}

function PlanUsageBar({ usage, onUpgradeClick }) {
  // Lançamento sem cobrança: nada de barra de limite, trial ou "Assinar"
  if (!usage || !COBRANCA_ATIVA) return null

  // Admin — sem barra
  if (usage.plan_type === 'admin') return null

  // Trial ativo
  if (usage.trial_ativo) {
    const dias = usage.trial_dias_restantes
    const urgente = dias <= 7
    return (
      <div className="card p-4 mb-6 fade-in"
        style={{ borderColor: urgente ? '#f59e0b' : 'var(--teal)', background: urgente ? '#fffbeb' : '#f0fdf4' }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift size={15} style={{ color: urgente ? '#d97706' : 'var(--teal)' }} />
            <span className="text-sm font-semibold"
              style={{ color: urgente ? '#92400e' : 'var(--teal)' }}>
              🎁 Período de teste — {dias} dia{dias !== 1 ? 's' : ''} restante{dias !== 1 ? 's' : ''}
            </span>
          </div>
          <button onClick={onUpgradeClick}
            className="text-xs font-semibold px-3 py-1 rounded-full transition-all"
            style={{ background: urgente ? '#d97706' : 'var(--teal)', color: 'white' }}>
            Assinar agora
          </button>
        </div>
        {urgente && (
          <p className="text-xs mt-2" style={{ color: '#92400e' }}>
            Seu teste termina em breve. Assine para continuar criando planos ilimitados.
          </p>
        )}
      </div>
    )
  }

  // Plano pago — sem barra
  if (usage.plan_type !== 'free') return null

  // Plano gratuito
  const { planos_este_mes, limite_mensal, percentual, atingiu_limite } = usage
  return (
    <div className="card p-4 mb-6 fade-in"
      style={atingiu_limite ? { borderColor: '#f59e0b', background: '#fffbeb' } : {}}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {atingiu_limite
            ? <AlertCircle size={15} style={{ color: '#d97706' }} />
            : <Zap size={15} style={{ color: 'var(--teal)' }} />}
          <span className="text-sm font-semibold"
            style={{ color: atingiu_limite ? '#92400e' : 'var(--navy)' }}>
            {atingiu_limite ? 'Limite atingido!' : 'Plano Gratuito'}
          </span>
        </div>
        <button onClick={onUpgradeClick}
          className="text-xs font-semibold px-3 py-1 rounded-full transition-all"
          style={{ background: 'var(--blue)', color: 'white' }}>
          Fazer upgrade
        </button>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
          <div className="h-full rounded-full transition-all duration-500"
            style={{ width: `${percentual}%`, background: atingiu_limite ? '#f59e0b' : 'var(--teal)' }} />
        </div>
        <span className="text-xs flex-shrink-0" style={{ color: 'var(--muted)' }}>
          {planos_este_mes}/{limite_mensal} este mês
        </span>
      </div>
      {atingiu_limite && (
        <p className="text-xs mt-2" style={{ color: '#92400e' }}>
          Limite de {limite_mensal} planos/mês atingido. Faça upgrade para criar planos ilimitados.
        </p>
      )}
    </div>
  )
}

// Aviso de fevereiro: anuncia a mudança do gratuito e a oferta de fundador (o servidor diz quando mostrar)
// Pix não renova sozinho: avisa nos últimos 7 dias e leva ao Pix da renovação (o Asaas também manda por e-mail)
function AvisoRenovacao({ st }) {
  if (!st || st.metodo !== 'pix' || st.dias_para_vencer == null || st.dias_para_vencer > 7 || st.dias_para_vencer < 0) return null
  const d = st.dias_para_vencer
  const quando = d === 0 ? 'hoje' : d === 1 ? 'amanhã' : `em ${d} dias`
  return (
    <div className="card p-4 mb-6 fade-in" style={{ borderColor: '#f59e0b', background: '#fffbeb' }}>
      <p className="text-sm font-semibold" style={{ color: '#92400e' }}>Seu plano Professor vence {quando} ({st.valido_ate}).</p>
      <p className="text-sm mt-1" style={{ color: '#92400e' }}>
        O Pix não renova sozinho. {st.renovacao_url ? 'Já enviamos a cobrança para o seu e-mail; você também pode pagar por aqui.' : 'Renove para não perder o acesso.'}
      </p>
      <a href={st.renovacao_url || '/precos'} target={st.renovacao_url ? '_blank' : undefined} rel="noopener noreferrer"
        className="inline-block text-sm font-semibold mt-2" style={{ color: 'var(--teal)' }}>
        Pagar o Pix da renovação
      </a>
    </div>
  )
}

function AvisoMudanca({ regras, onPrecos }) {
  const chave = 'opa_aviso_mudanca_' + (regras?.gratuito_limitado_desde || '')
  const [fechado, setFechado] = useState(() => localStorage.getItem(chave) === '1')
  if (!regras?.aviso_ativo || fechado) return null
  const data = regras.gratuito_limitado_desde.split('-').reverse().join('/')
  const sem = regras.gratuito_semanal || { plano: 5, saa: 2 }
  return (
    <div className="card p-4 mb-6 flex items-start gap-3 fade-in" style={{ borderColor: 'var(--teal)' }}>
      <Megaphone size={18} style={{ color: 'var(--teal)', flexShrink: 0, marginTop: 2 }} />
      <div className="flex-1 text-sm" style={{ color: 'var(--navy)' }}>
        <p className="font-semibold mb-1">A partir de {data}, o plano gratuito muda</p>
        <p style={{ color: 'var(--muted)' }}>
          O gratuito passa a ter {sem.plano} planos e {sem.saa} relatórios de inclusão com IA por semana.
          Planos sem IA continuam ilimitados. Quem assinar o plano Professor até 31/03 garante
          o preço de fundador de R$ 14,90 por mês.
        </p>
        {COBRANCA_ATIVA && (
          <button onClick={onPrecos} className="text-sm font-semibold mt-2" style={{ color: 'var(--teal)' }}>
            Ver o plano Professor
          </button>
        )}
      </div>
      <button aria-label="Fechar aviso" className="btn-ghost p-1"
        onClick={() => { localStorage.setItem(chave, '1'); setFechado(true) }}>
        <X size={14} />
      </button>
    </div>
  )
}

export default function Dashboard() {
  const [planos, setPlanos]   = useState([])
  const [loading, setLoading] = useState(true)
  const [usage, setUsage]     = useState(null)
  const [regras, setRegras]   = useState(null)
  const navigate  = useNavigate()
  const user      = useAuthStore((s) => s.user)
  const nomeExibicao = user?.nome_completo || user?.username || ''

  const fetchData = async () => {
    try {
      const [data, usageData] = await Promise.all([
        planosAPI.list(),
        api.get('/api/planos/me/usage').then(r => r.data).catch(() => null),
      ])
      setPlanos(data)
      setUsage(usageData)
    } catch {
      toast.error('Erro ao carregar dados.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])
  const [assin, setAssin] = useState(null)
  useEffect(() => {
    if (!COBRANCA_ATIVA || (user?.plan_type || 'free') === 'free') return
    api.get('/api/asaas/status').then(r => setAssin(r.data)).catch(() => {})
  }, [user])
  useEffect(() => {
    if ((user?.plan_type || 'free') !== 'free') return
    api.get('/api/asaas/precos').then(r => setRegras(r.data?.regras || null)).catch(() => {})
  }, [user])

  const handleDuplicar = async (plano, e) => {
    e.stopPropagation()
    try {
      const novo = await planosAPI.duplicar(plano.id)
      toast.success('Cópia criada. Ajuste o que precisar.')
      navigate(`/plano/${novo.id}`)
    } catch (err) {
      toast.error(mensagemErro(err, 'Não foi possível duplicar o plano.'), { duration: 6000 })
      if (COBRANCA_ATIVA && err?.response?.data?.detail?.upgrade_url) navigate('/precos')
    }
  }

  const handleDelete = async (id, e) => {
    e.stopPropagation()
    if (!confirm('Excluir este plano?')) return
    await planosAPI.delete(id)
    setPlanos(p => p.filter(x => x.id !== id))
    toast.success('Plano excluído.')
    fetchData()
  }

  const handleDownloadPDF = async (plano, e) => {
    e.stopPropagation()
    toast.loading('Gerando PDF…', { id: 'pdf' })
    try {
      await planosAPI.downloadPDF({ plano_id: plano.id })
      toast.success('PDF baixado!', { id: 'pdf' })
    } catch {
      toast.error('Erro ao gerar PDF.', { id: 'pdf' })
    }
  }

  const handleNovoPlano = () => {
    if (COBRANCA_ATIVA && usage?.atingiu_limite) {
      toast.error('Limite atingido. Faça upgrade para continuar.')
      navigate('/precos')
      return
    }
    navigate('/plano/novo')
  }

  const thisMonth     = planos.filter(p => {
    const d = new Date(p.created_at), now = new Date()
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }).length
  const withInclusion = planos.filter(p => p.inclusion_data?.paee).length
  const withIA        = planos.filter(p => p.usou_ia).length

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 lg:px-6 py-8">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl break-words" style={{ color: 'var(--navy)' }}>
              Olá, {nomeExibicao} 👋
            </h1>
            <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
              {user?.disciplina && `${user.disciplina} · `}
              {user?.escola || 'Seus planos de aula'}
            </p>
          </div>
          <button onClick={handleNovoPlano} className="btn-primary gap-2 py-3 px-6">
            <Plus size={18} /> Novo Plano de Aula
          </button>
        </div>

        {/* Barra de uso / trial */}
        <PlanUsageBar usage={usage} onUpgradeClick={() => navigate('/precos')} />
        <AvisoMudanca regras={regras} onPrecos={() => navigate('/precos')} />
        <AvisoRenovacao st={assin} />

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
          <StatCard icon={FileText} label="Total de planos"  value={planos.length} color="var(--blue)"  />
          <StatCard icon={Clock}    label="Este mês"         value={thisMonth}     color="var(--teal)"  />
          <StatCard icon={Sparkles} label="Com IA"           value={withIA}        color="#7c3aed"
            title="Conta os planos salvos a partir de 12/12/2026 em que a IA foi usada" />
          <StatCard icon={Users}    label="Com inclusão/AEE" value={withInclusion} color="var(--navy)"  />
        </div>

        {/* Lista de planos */}
        <div className="card overflow-hidden">
          <div className="px-6 py-4 border-b flex items-center justify-between"
            style={{ borderColor: 'var(--border)' }}>
            <h2 className="font-semibold" style={{ color: 'var(--navy)' }}>Meus Planos</h2>
            <span className="badge badge-blue">{rotuloPlanos(planos.length)}</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <svg className="animate-spin w-8 h-8" style={{ color: 'var(--blue)' }}
                viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor"
                  strokeWidth="3" strokeDasharray="40" strokeDashoffset="10" />
              </svg>
            </div>
          ) : planos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                style={{ background: 'var(--sage)' }}>
                <BookOpen size={28} style={{ color: 'var(--teal)' }} />
              </div>
              <p className="font-display text-xl" style={{ color: 'var(--navy)' }}>Nenhum plano ainda</p>
              <p className="text-sm" style={{ color: 'var(--muted)' }}>Crie seu primeiro plano de aula com IA</p>
              <button onClick={handleNovoPlano} className="btn-primary mt-2">
                <Plus size={16} /> Criar primeiro plano
              </button>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {planos.map((plano, i) => (
                <div key={plano.id} onClick={() => navigate(`/plano/${plano.id}`)}
                  className="px-6 py-4 hover:bg-gray-50 cursor-pointer transition-colors group fade-in"
                  style={{ animationDelay: `${i * 0.04}s` }}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                        style={{ background: 'var(--slate)' }}>
                        <FileText size={16} style={{ color: 'var(--blue)' }} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate" style={{ color: 'var(--navy)' }}>
                          {plano.tema || 'Sem tema'}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          {plano.disciplina && (
                            <span className="badge badge-blue text-xs">{plano.disciplina}</span>
                          )}
                          {plano.serie && (
                            <span className="text-xs" style={{ color: 'var(--muted)' }}>{plano.serie}</span>
                          )}
                          {plano.inclusion_data?.paee && (
                            <span className="badge badge-teal text-xs">Inclusão/AEE</span>
                          )}
                        </div>
                        <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                          {plano.data_aula
                            ? plano.data_aula.includes('-')
                              ? new Date(plano.data_aula + 'T12:00:00').toLocaleDateString('pt-BR')
                              : plano.data_aula
                            : new Date(plano.created_at).toLocaleDateString('pt-BR')}
                          {plano.turma && ` · Turma ${plano.turma}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                      <button onClick={e => handleDownloadPDF(plano, e)}
                        className="btn-ghost p-2 rounded-lg" title="Baixar PDF">
                        <Download size={15} />
                      </button>
                      <button onClick={e => handleDuplicar(plano, e)}
                        className="btn-ghost p-2 rounded-lg" title="Duplicar">
                        <Copy size={15} />
                      </button>
                      <button onClick={e => { e.stopPropagation(); navigate(`/plano/${plano.id}`) }}
                        className="btn-ghost p-2 rounded-lg" title="Editar">
                        <Edit3 size={15} />
                      </button>
                      <button onClick={e => handleDelete(plano.id, e)}
                        className="p-2 rounded-lg transition-colors hover:bg-red-50 hover:text-red-500"
                        style={{ color: 'var(--muted)' }} title="Excluir">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
