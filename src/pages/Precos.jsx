// src/pages/Precos.jsx — assinatura via Asaas (cartão recorrente ou Pix)
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { api, mensagemErro } from '../services/api'
import toast from 'react-hot-toast'
import {
  Check, X, Sparkles, Users, Building2,
  ArrowRight, Star, Shield, Zap, ChevronDown, ChevronUp, Loader2
} from 'lucide-react'

// Preços padrão (o servidor confirma os valores e a oferta de fundador em /api/asaas/precos)
const PRECO_PADRAO = {
  mensal: 14.90, anual: 129.00, fundador: true, fundador_ate: '2027-03-31',
  regras: { gratuito_limitado_desde: '2027-03-01', novas_regras_ativas: false },
}

const PLANOS = [
  {
    id: 'free',
    nome: 'Gratuito',
    descricao: 'Para experimentar e conhecer a plataforma',
    destaque: false,
    cta: 'Começar grátis',
    recursos: [
      { texto: '5 planos e 2 relatórios SAA com IA por semana', incluso: true },
      { texto: 'Planos sem IA ilimitados', incluso: true },
      { texto: 'Integração BNCC completa', incluso: true },
      { texto: 'PDF com rodapé do OPA', incluso: true },
      { texto: 'Logo da escola no PDF', incluso: false },
      { texto: 'Duplicar planos antigos', incluso: false },
    ],
  },
  {
    id: 'professor',
    nome: 'Professor',
    descricao: 'Para o professor que quer produtividade máxima',
    destaque: true,
    badge: 'Mais popular',
    cta: 'Assinar agora',
    recursos: [
      { texto: 'Até 15 planos e 10 relatórios SAA com IA por dia (uso justo)', incluso: true },
      { texto: 'Planos sem IA ilimitados', incluso: true },
      { texto: 'Integração BNCC completa', incluso: true },
      { texto: 'PDF sem marca do OPA, com o logo da escola', incluso: true },
      { texto: 'Duplicar planos antigos', incluso: true },
      { texto: 'Histórico completo de planos', incluso: true },
      { texto: 'Suporte por e-mail', incluso: true },
    ],
  },
  {
    id: 'escola',
    nome: 'Escola',
    descricao: 'Para escolas e redes: a escola paga por professor',
    destaque: false,
    cta: 'Falar com equipe',
    recursos: [
      { texto: 'Tudo do plano Professor', incluso: true },
      { texto: 'Preço por professor', incluso: true },
      { texto: 'Cobrança única para a escola', incluso: true },
      { texto: 'Onboarding da equipe', incluso: true },
      { texto: 'Suporte prioritário', incluso: true },
    ],
  },
]

const FAQS = [
  { q: 'Posso cancelar a qualquer momento?', r: 'Sim. Sem fidelidade. No cartão, cancele nesta página com um clique: a renovação para e você mantém o acesso até o fim do período pago. No Pix não há renovação automática.' },
  { q: 'Qual a diferença entre cartão e Pix?', r: 'No cartão a assinatura renova sozinha a cada mês ou ano. No Pix você paga um período por vez (um mês ou um ano) e renova quando quiser; se pagar antes de vencer, o novo período é somado ao que falta.' },
  { q: 'O que é a oferta de fundador?', r: 'Quem assina durante a oferta de lançamento paga o preço de fundador, e esse preço fica garantido nas renovações.' },
  { q: 'O plano gratuito tem limite de tempo?', r: 'Não. É permanente. A partir de 01/03/2027 ele tem 5 planos e 2 relatórios de inclusão com IA por semana, e planos sem IA continuam ilimitados. Até lá, o gratuito segue como hoje.' },
  { q: 'Quais formas de pagamento são aceitas?', r: 'Cartão de crédito e Pix. O pagamento é processado pelo Asaas, instituição de pagamento autorizada pelo Banco Central. O OPA não vê nem guarda os dados do seu cartão.' },
  { q: 'A plataforma funciona para todas as disciplinas?', r: 'Sim. BNCC completa para todas as disciplinas da Educação Infantil, do Ensino Fundamental e do Ensino Médio.' },
]

const brl = (v) => Number(v).toFixed(2).replace('.', ',')

function RecursoItem({ texto, incluso, claro }) {
  return (
    <li className="flex items-start gap-2.5 text-sm">
      <span className="flex-shrink-0 mt-0.5">
        {incluso
          ? <Check size={15} className="text-green-500" />
          : <X size={15} style={{ color: 'var(--border)' }} />}
      </span>
      <span style={{ color: incluso ? (claro ? 'rgba(255,255,255,0.9)' : 'var(--ink)') : 'var(--muted)', opacity: incluso ? 1 : 0.5 }}>
        {texto}
      </span>
    </li>
  )
}

function FaqItem({ q, r }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b" style={{ borderColor: 'var(--border)' }}>
      <button onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between py-4 text-left gap-4">
        <span className="font-medium text-sm" style={{ color: 'var(--navy)' }}>{q}</span>
        {open
          ? <ChevronUp size={16} style={{ color: 'var(--muted)', flexShrink: 0 }} />
          : <ChevronDown size={16} style={{ color: 'var(--muted)', flexShrink: 0 }} />}
      </button>
      {open && (
        <p className="text-sm pb-4 leading-relaxed fade-in" style={{ color: 'var(--muted)' }}>{r}</p>
      )}
    </div>
  )
}

function CardPlano({ plano, anual, precos, metodo, setMetodo, onSelect, planAtual, podeRenovar, loading }) {
  const isDestaque = plano.destaque
  const isCurrent = planAtual === plano.id && !(plano.id === 'professor' && podeRenovar)
  const isLoading = loading === plano.id
  const pago = plano.id === 'professor'
  const valor = pago ? (anual ? precos.anual : precos.mensal) : 0
  const cor = (claro, escuro) => (isDestaque ? claro : escuro)

  return (
    <div
      className={`relative flex flex-col rounded-2xl border transition-all duration-300 ${
        isDestaque ? 'shadow-2xl scale-105 z-10' : 'shadow-sm hover:shadow-lg hover:-translate-y-1'
      }`}
      style={{
        background: isDestaque ? 'var(--navy)' : 'white',
        borderColor: isDestaque ? 'var(--blue)' : 'var(--border)',
        borderWidth: isDestaque ? '2px' : '1px',
      }}>

      {plano.badge && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
          <span className="flex items-center gap-1 px-4 py-1 rounded-full text-xs font-bold text-white"
            style={{ background: 'var(--teal)' }}>
            <Star size={10} fill="currentColor" />
            {pago && precos.fundador ? 'Preço de fundador' : plano.badge}
          </span>
        </div>
      )}

      <div className="p-7 flex flex-col flex-1">
        <div className="mb-6">
          <h3 className="font-display text-xl mb-1" style={{ color: cor('white', 'var(--navy)') }}>
            {plano.nome}
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: cor('rgba(255,255,255,0.6)', 'var(--muted)') }}>
            {plano.descricao}
          </p>
        </div>

        <div className="mb-6">
          {plano.id === 'escola' ? (
            <span className="font-display text-2xl" style={{ color: 'var(--navy)' }}>Sob consulta</span>
          ) : valor === 0 ? (
            <span className="font-display text-4xl" style={{ color: cor('white', 'var(--navy)') }}>Grátis</span>
          ) : (
            <div>
              <div className="flex items-end gap-1">
                <span className="text-sm font-medium" style={{ color: cor('rgba(255,255,255,0.7)', 'var(--muted)') }}>R$</span>
                <span className="font-display text-4xl leading-none" style={{ color: cor('white', 'var(--navy)') }}>
                  {brl(valor)}
                </span>
                <span className="text-sm mb-1" style={{ color: cor('rgba(255,255,255,0.6)', 'var(--muted)') }}>
                  {anual ? '/ano' : '/mês'}
                </span>
              </div>
              <p className="text-xs mt-1" style={{ color: cor('rgba(255,255,255,0.5)', 'var(--muted)') }}>
                {anual ? `Equivale a R$ ${brl(valor / 12)}/mês` : 'Menos de R$ 1 por dia'}
                {precos.fundador && precos.fundador_ate &&
                  ` · Oferta de fundador até ${precos.fundador_ate.split('-').reverse().join('/')}`}
              </p>
            </div>
          )}
        </div>

        {pago && !isCurrent && (
          <p className="text-xs font-semibold mb-2" style={{ color: 'rgba(255,255,255,0.85)' }}>
            Escolha como pagar:
          </p>
        )}
        {pago && !isCurrent && (
          <div className="grid grid-cols-2 gap-2 mb-6" role="radiogroup" aria-label="Forma de pagamento">
            {[
              { id: 'cartao', titulo: 'Cartão', sub: 'renova sozinho' },
              { id: 'pix', titulo: 'Pix', sub: anual ? 'paga 1 ano' : 'paga 1 mês' },
            ].map(m => (
              <button key={m.id} type="button" role="radio" aria-checked={metodo === m.id}
                onClick={() => setMetodo(m.id)}
                className="rounded-xl py-2 px-3 text-left border transition-all"
                style={{
                  borderColor: metodo === m.id ? 'var(--teal)' : 'rgba(255,255,255,0.25)',
                  background: metodo === m.id ? 'rgba(20,184,166,0.15)' : 'transparent',
                  color: 'white',
                }}>
                <span className="block text-sm font-semibold">{m.titulo}</span>
                <span className="block text-xs" style={{ opacity: 0.7 }}>{m.sub}</span>
              </button>
            ))}
          </div>
        )}

        {plano.id === 'free' && precos.regras && !precos.regras.novas_regras_ativas && (
          <p className="text-xs mb-4 -mt-2" style={{ color: 'var(--muted)' }}>
            Vale a partir de {precos.regras.gratuito_limitado_desde.split('-').reverse().join('/')}. Até lá, o gratuito segue como hoje.
          </p>
        )}

        <ul className="flex flex-col gap-2.5 mb-8 flex-1">
          {plano.recursos.map((r, i) => (
            <RecursoItem key={i} texto={r.texto} incluso={r.incluso} claro={isDestaque} />
          ))}
        </ul>

        <button
          onClick={() => onSelect(plano)}
          disabled={isCurrent || isLoading}
          className="w-full py-3 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2"
          style={
            isCurrent
              ? { background: 'var(--border)', color: 'var(--muted)', cursor: 'default' }
              : isDestaque
                ? { background: 'var(--teal)', color: 'white' }
                : plano.id === 'free'
                  ? { background: 'var(--slate)', color: 'var(--navy)', border: '1px solid var(--border)' }
                  : { background: 'var(--navy)', color: 'white' }
          }>
          {isCurrent ? 'Plano atual' : (plano.id === 'professor' && podeRenovar && !isLoading) ? <>Somar mais tempo <ArrowRight size={14} /></> : isLoading ? (
            <><Loader2 size={14} className="animate-spin" /> Redirecionando…</>
          ) : (
            <>{pago ? (metodo === 'pix' ? 'Pagar com Pix' : 'Assinar com cartão') : plano.cta} <ArrowRight size={14} /></>
          )}
        </button>
      </div>
    </div>
  )
}

export default function Precos() {
  const [anual, setAnual]     = useState(false)
  const [metodo, setMetodo]   = useState('cartao')
  const [loading, setLoading] = useState(null)
  const [precos, setPrecos]   = useState(PRECO_PADRAO)
  const [assinatura, setAssinatura] = useState(null)
  const [cancelando, setCancelando] = useState(false)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const user = useAuthStore(s => s.user)
  const planAtual = user ? (assinatura?.plan_type || user.plan_type || 'free') : null

  useEffect(() => {
    if (params.get('cancelado')) toast('Pagamento não concluído. Nada foi cobrado.')
    if (params.get('expirado')) toast('O link de pagamento expirou. É só tentar de novo.')
    if (!user) return
    api.get('/api/asaas/precos').then(r => setPrecos(r.data)).catch(() => {})
    api.get('/api/asaas/status').then(r => setAssinatura(r.data)).catch(() => {})
  }, [user])

  // Quem pagou pelo Asaas sem renovação automática (Pix ou cartão cancelado) pode comprar mais tempo
  const podeRenovar = !!(assinatura?.metodo && !assinatura.renova_sozinho && assinatura.status !== 'expirado')
  const economia = Math.round((1 - precos.anual / (precos.mensal * 12)) * 100)

  const handleSelect = async (plano) => {
    if (plano.id === 'free') {
      navigate(user ? '/dashboard' : '/register')
      return
    }
    if (plano.id === 'escola') {
      window.open('mailto:contato@opa5.com.br?subject=Plano Escola OPA', '_blank')
      return
    }
    if (!user) {
      navigate('/register')
      return
    }

    setLoading(plano.id)
    try {
      const { checkout_url } = await api.post('/api/asaas/checkout', {
        ciclo: anual ? 'anual' : 'mensal',
        metodo,
      }).then(r => r.data)
      window.location.href = checkout_url
    } catch (e) {
      toast.error(mensagemErro(e, 'Erro ao iniciar pagamento. Tente novamente.'))
      setLoading(null)
    }
  }

  const cancelar = async () => {
    if (!window.confirm('Cancelar a renovação automática? Você continua com acesso até o fim do período já pago.')) return
    setCancelando(true)
    try {
      const r = await api.post('/api/asaas/cancelar').then(x => x.data)
      toast.success(r.valido_ate ? `Renovação cancelada. Acesso até ${r.valido_ate}.` : 'Renovação cancelada.')
      const st = await api.get('/api/asaas/status').then(x => x.data)
      setAssinatura(st)
    } catch (e) {
      toast.error(mensagemErro(e, 'Não foi possível cancelar agora.'))
    } finally {
      setCancelando(false)
    }
  }

  return (
    <div className="min-h-screen" style={{ background: 'var(--slate)' }}>

      {/* Navbar */}
      <nav className="bg-white border-b px-6 py-4 flex items-center justify-between"
        style={{ borderColor: 'var(--border)' }}>
        <button onClick={() => navigate(user ? '/dashboard' : '/')}
          className="flex items-center gap-2">
          <img src="/logo_opa.png" alt="OPA — Otimização do Plano de Aula" className="h-10 w-auto" />
        </button>
        <div className="flex items-center gap-3">
          {user ? (
            <button onClick={() => navigate('/dashboard')} className="btn-outline text-sm py-2">
              Meu painel
            </button>
          ) : (
            <>
              <button onClick={() => navigate('/login')} className="btn-ghost text-sm">Entrar</button>
              <button onClick={() => navigate('/register')} className="btn-primary text-sm py-2">
                Começar grátis
              </button>
            </>
          )}
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 py-16">

        {/* Hero */}
        <div className="text-center mb-12 fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold mb-6"
            style={{ background: 'var(--sage)', color: 'var(--teal)' }}>
            <Sparkles size={12} />
            Planos para professores brasileiros
          </div>
          <h1 className="font-display text-5xl mb-4" style={{ color: 'var(--navy)' }}>
            Invista no seu<br />
            <em className="not-italic" style={{ color: 'var(--blue)' }}>planejamento pedagógico</em>
          </h1>
          <p className="text-lg max-w-xl mx-auto" style={{ color: 'var(--muted)' }}>
            Menos de R$1 por dia para economizar horas toda semana.
          </p>
        </div>

        {assinatura?.valido_ate && (
          <div className="card p-5 mb-10 max-w-xl mx-auto text-sm fade-in" style={{ color: 'var(--navy)' }}>
            <p className="font-semibold mb-1">
              {assinatura.status === 'expirado' ? 'Sua assinatura venceu' : 'Sua assinatura'}
            </p>
            <p style={{ color: 'var(--muted)' }}>
              {assinatura.status === 'expirado'
                ? `Venceu em ${assinatura.valido_ate}. Assine de novo quando quiser.`
                : assinatura.renova_sozinho
                  ? `Plano Professor ${assinatura.ciclo} no cartão. Renova sozinho; próximo período a partir de ${assinatura.valido_ate}.`
                  : `Plano Professor com acesso até ${assinatura.valido_ate}${assinatura.metodo === 'pix' ? '. Pague outro Pix antes disso para somar mais tempo.' : '. A renovação foi cancelada.'}`}
            </p>
            {assinatura.renova_sozinho && (
              <button onClick={cancelar} disabled={cancelando}
                className="btn-ghost text-xs mt-3 px-0" style={{ color: 'var(--muted)' }}>
                {cancelando ? 'Cancelando…' : 'Cancelar renovação automática'}
              </button>
            )}
          </div>
        )}

        {/* Toggle mensal/anual */}
        <div className="flex items-center justify-center gap-4 mb-12">
          <span className="text-sm font-medium" style={{ color: anual ? 'var(--muted)' : 'var(--navy)' }}>
            Mensal
          </span>
          <button onClick={() => setAnual(!anual)}
            className="relative w-14 h-7 rounded-full transition-all duration-300 flex items-center"
            style={{ background: anual ? 'var(--teal)' : 'var(--border)' }}>
            <span className="absolute w-5 h-5 bg-white rounded-full shadow transition-all duration-300"
              style={{ left: anual ? '28px' : '4px' }} />
          </button>
          <span className="text-sm font-medium" style={{ color: anual ? 'var(--navy)' : 'var(--muted)' }}>
            Anual
            <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-bold"
              style={{ background: 'var(--sage)', color: 'var(--teal)' }}>-{economia}%</span>
          </span>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch mb-20 px-4">
          {PLANOS.map(plano => (
            <CardPlano key={plano.id} plano={plano} anual={anual} precos={precos}
              metodo={metodo} setMetodo={setMetodo} podeRenovar={podeRenovar}
              onSelect={handleSelect} planAtual={planAtual} loading={loading} />
          ))}
        </div>

        {/* Selos */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
          {[
            { icon: Shield, titulo: 'Pagamento 100% seguro', desc: 'Processado pelo Asaas. Aceitamos cartão e Pix.' },
            { icon: Zap,    titulo: 'Ativação imediata', desc: 'Acesso liberado em segundos após confirmação.' },
            { icon: Users,  titulo: 'Suporte em português', desc: 'Resposta em até 24h em dias úteis.' },
          ].map(({ icon: Icon, titulo, desc }) => (
            <div key={titulo} className="card p-6 flex items-start gap-4 fade-in">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'var(--sage)' }}>
                <Icon size={18} style={{ color: 'var(--teal)' }} />
              </div>
              <div>
                <p className="font-semibold text-sm mb-1" style={{ color: 'var(--navy)' }}>{titulo}</p>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>{desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Bloco escolas */}
        <div className="card p-8 mb-20 fade-in" style={{ background: 'var(--navy)' }}>
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Building2 size={18} style={{ color: 'var(--teal-light)' }} />
                <span className="text-xs font-semibold uppercase tracking-wide"
                  style={{ color: 'var(--teal-light)' }}>Para gestores</span>
              </div>
              <h3 className="font-display text-2xl text-white mb-2">Plano Escola ou Rede?</h3>
              <p className="text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>
                Escolas, coordenações e secretarias têm condições especiais. Fale conosco.
              </p>
            </div>
            <button
              onClick={() => window.open('mailto:contato@opa5.com.br?subject=Plano Escola OPA', '_blank')}
              className="flex-shrink-0 flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm"
              style={{ background: 'var(--teal)', color: 'white' }}>
              Falar com a equipe <ArrowRight size={16} />
            </button>
          </div>
        </div>

        {/* FAQ */}
        <div className="max-w-2xl mx-auto mb-16">
          <h2 className="font-display text-2xl text-center mb-8" style={{ color: 'var(--navy)' }}>
            Perguntas frequentes
          </h2>
          <div className="card px-6 fade-in">
            {FAQS.map((faq, i) => <FaqItem key={i} q={faq.q} r={faq.r} />)}
          </div>
        </div>

        {/* CTA final */}
        <div className="text-center fade-in">
          <p className="text-sm mb-4" style={{ color: 'var(--muted)' }}>
            Ainda com dúvidas? Experimente grátis — sem cartão de crédito.
          </p>
          <button onClick={() => navigate(user ? '/dashboard' : '/register')}
            className="btn-primary gap-2 px-8 py-3 text-base">
            <Sparkles size={16} />
            {user ? 'Voltar ao painel' : 'Criar conta gratuita'}
          </button>
        </div>
      </div>

      <footer className="border-t mt-8 py-8 text-center text-xs"
        style={{ borderColor: 'var(--border)', color: 'var(--muted)' }}>
        © {new Date().getFullYear()} OPA · Plataforma de Planejamento Educacional
        <span className="mx-2">·</span>
        <a href="mailto:contato@opa5.com.br" style={{ color: 'var(--blue)' }}>contato@opa5.com.br</a>
      </footer>
    </div>
  )
}
