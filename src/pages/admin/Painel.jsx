// src/pages/admin/Painel.jsx — Painel do administrador (Fase 1): visão geral, usuários com busca e ficha, assinaturas.
// Dados vêm de /api/admin/painel/* (somente admin). Contas de admin ficam fora das métricas de negócio.
// LGPD: a ficha mostra dados cadastrais e NÚMEROS de uso; o conteúdo dos planos dos professores nunca é exibido.
import { useEffect, useRef, useState } from 'react'
import {
  Users, UserPlus, Activity, CreditCard, Sparkles, Gauge, Search, X, Loader2,
  ChevronLeft, ChevronRight, Edit3, Trash2, ExternalLink, AlertTriangle, Crown, RefreshCw,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { api, mensagemErro } from '../../services/api'

// ─── formatação ───────────────────────────────────────────────────────────────
const TZ = 'America/Sao_Paulo'
const fmtBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtBRLfino = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 4 })
const fmtNum = new Intl.NumberFormat('pt-BR')

export const brl = (v) => (v == null ? '—' : (Math.abs(v) < 1 && v !== 0 ? fmtBRLfino : fmtBRL).format(v))
export const num = (v) => (v == null ? '—' : fmtNum.format(v))
export const data = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: TZ }) : '—')
export const dataHora = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' }) : '—')
const diaCurto = (isoDia) => { const [, m, d] = isoDia.split('-'); return `${d}/${m}` }

export function relativo(iso) {
  if (!iso) return 'nunca'
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (min < 60) return 'agora há pouco'
  const h = Math.round(min / 60)
  if (h < 24) return `há ${h} h`
  const d = Math.round(h / 24)
  return d === 1 ? 'ontem' : `há ${d} dias`
}

const ROTULO_PLANO = {
  admin: { txt: 'Admin', cls: 'badge-blue' },
  professor: { txt: 'Professor', cls: 'badge-teal' },
  gratuito: { txt: 'Gratuito', cls: 'bg-gray-100 text-gray-600' },
}
export const PlanoBadge = ({ plano }) => {
  const r = ROTULO_PLANO[plano] || ROTULO_PLANO.gratuito
  return <span className={`badge ${r.cls}`}>{r.txt}</span>
}

const ROTULO_STATUS = {
  pago: { txt: 'Pago', cls: 'badge-teal' },
  pendente: { txt: 'Só abriu o checkout', cls: 'badge-blue' },
  cancelado: { txt: 'Renovação desligada', cls: 'badge-red' },
  expirado: { txt: 'Expirado', cls: 'bg-gray-100 text-gray-600' },
}
const StatusBadge = ({ status }) => {
  const r = ROTULO_STATUS[status] || { txt: status, cls: 'bg-gray-100 text-gray-600' }
  return <span className={`badge ${r.cls}`}>{r.txt}</span>
}

// ─── blocos visuais ───────────────────────────────────────────────────────────
function Kpi({ icon: Icon, label, value, hint, tone = 'var(--navy)' }) {
  return (
    <div className="card p-4 fade-in">
      <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--muted)' }}>
        {Icon && <Icon size={14} />} {label}
      </div>
      <p className="text-2xl font-display mt-1 tabular-nums" style={{ color: tone }}>{value}</p>
      {hint && <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>{hint}</p>}
    </div>
  )
}

function Secao({ titulo, subtitulo, children, acao }) {
  return (
    <section className="mb-8">
      <div className="flex items-end justify-between gap-3 mb-3">
        <div>
          <h2 className="font-display text-lg" style={{ color: 'var(--navy)' }}>{titulo}</h2>
          {subtitulo && <p className="text-xs" style={{ color: 'var(--muted)' }}>{subtitulo}</p>}
        </div>
        {acao}
      </div>
      {children}
    </section>
  )
}

// Barras verticais por dia. Cada barra tem título (tooltip nativo) com o valor exato.
function BarrasDiarias({ dados, valor, rotulo, cor = 'var(--blue)', formatar = num, altura = 120 }) {
  const maior = Math.max(0, ...dados.map(valor))
  const max = maior || 1                      // escala; o rótulo mostra o maior valor real
  const total = dados.reduce((s, d) => s + valor(d), 0)
  const passo = Math.ceil(dados.length / 8)
  return (
    <div className="card p-4">
      <div className="flex items-baseline justify-between mb-3">
        <p className="text-sm font-semibold" style={{ color: 'var(--navy)' }}>{rotulo}</p>
        <p className="text-xs tabular-nums" style={{ color: 'var(--muted)' }}>Total: {formatar(total)} · máx./dia: {formatar(maior)}</p>
      </div>
      <div className="flex items-end gap-[2px]" style={{ height: altura }} role="img"
        aria-label={`${rotulo}: total ${formatar(total)} no período`}>
        {dados.map(d => {
          const v = valor(d)
          return (
            <div key={d.dia} className="flex-1 h-full flex items-end group" title={`${diaCurto(d.dia)}: ${formatar(v)}`}>
              <div className="w-full rounded-t transition-opacity group-hover:opacity-70"
                style={{ height: v ? `${Math.max(3, (v / max) * 100)}%` : '1px', background: v ? cor : 'var(--border)' }} />
            </div>
          )
        })}
      </div>
      <div className="flex gap-[2px] mt-1">
        {dados.map((d, i) => (
          <div key={d.dia} className="flex-1 text-[10px] text-center tabular-nums" style={{ color: 'var(--muted)' }}>
            {i % passo === 0 ? diaCurto(d.dia) : ''}
          </div>
        ))}
      </div>
    </div>
  )
}

function Medidor({ pct }) {
  const p = Math.min(100, Math.max(0, pct || 0))
  const cor = p >= 90 ? 'var(--danger)' : p >= 70 ? 'var(--warning)' : 'var(--teal)'
  return (
    <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--slate)' }}
      role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p}>
      <div className="h-full rounded-full" style={{ width: `${p}%`, background: cor }} />
    </div>
  )
}

const Carregando = () => (
  <div className="flex items-center justify-center py-20">
    <Loader2 size={28} className="animate-spin" style={{ color: 'var(--blue)' }} />
  </div>
)

// ─── Visão geral ──────────────────────────────────────────────────────────────
export function VisaoGeral({ onAbrirUsuario, recarregar }) {
  const [dias, setDias] = useState(30)
  const [r, setR] = useState(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let vivo = true
    setR(null); setErro('')
    api.get('/api/admin/painel/resumo', { params: { dias } })
      .then(x => vivo && setR(x.data))
      .catch(e => vivo && setErro(mensagemErro(e, 'Não foi possível carregar o resumo.')))
    return () => { vivo = false }
  }, [dias, recarregar])

  if (erro) return <p className="p-6 text-sm text-red-600">{erro}</p>
  if (!r) return <Carregando />
  const { usuarios: u, receita: rc, ia } = r

  return (
    <div className="p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <p className="text-xs" style={{ color: 'var(--muted)' }}>
          Atualizado em {dataHora(r.gerado_em)}. Contas de admin ficam fora das métricas.
        </p>
        <div className="flex rounded-lg border overflow-hidden text-xs" style={{ borderColor: 'var(--border)' }}>
          {[7, 30, 90].map(d => (
            <button key={d} onClick={() => setDias(d)}
              className={`px-3 py-1.5 font-semibold ${dias === d ? 'text-white' : ''}`}
              style={{ background: dias === d ? 'var(--blue)' : 'transparent', color: dias === d ? '#fff' : 'var(--muted)' }}>
              {d} dias
            </button>
          ))}
        </div>
      </div>

      <Secao titulo="Professores" subtitulo="Ativo = fez login, usou a IA ou criou/editou um plano no período.">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
          <Kpi icon={Users} label="Cadastrados" value={num(u.total)} hint={`${num(u.contas_desativadas)} desativados`} />
          <Kpi icon={UserPlus} label="Novos" value={num(u.novos_7d)} hint={`7 dias · ${num(u.novos_30d)} em 30 dias`} tone="var(--blue)" />
          <Kpi icon={Activity} label="Ativos em 7 dias" value={num(u.ativos_7d)}
            hint={u.total ? `${Math.round(100 * u.ativos_7d / u.total)}% da base` : null} tone="var(--teal)" />
          <Kpi icon={Activity} label="Ativos em 30 dias" value={num(u.ativos_30d)}
            hint={u.total ? `${Math.round(100 * u.ativos_30d / u.total)}% da base` : null} tone="var(--teal)" />
        </div>
        <BarrasDiarias dados={u.novos_por_dia} valor={d => d.n} rotulo="Novos cadastros por dia" />
      </Secao>

      <Secao titulo="Assinaturas" subtitulo="Pelo Asaas. MRR = receita mensal recorrente (plano anual conta 1/12 por mês).">
        {!rc.disponivel ? (
          <div className="card p-4 text-sm" style={{ color: 'var(--muted)' }}>As tabelas de assinatura ainda não existem neste banco.</div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
              <Kpi icon={CreditCard} label="Assinantes ativos" value={num(rc.assinantes_ativos)}
                hint={`${num(rc.mensais)} mensais · ${num(rc.anuais)} anuais · ${num(rc.cartao)} cartão · ${num(rc.pix)} Pix`} tone="var(--teal)" />
              <Kpi icon={Crown} label="Fundadores" value={num(rc.fundadores_ativos)}
                hint={rc.assinantes_ativos ? `${Math.round(100 * rc.fundadores_ativos / rc.assinantes_ativos)}% dos assinantes` : null} tone="#7c3aed" />
              <Kpi label="MRR" value={brl(rc.mrr)} hint={`${brl(rc.mrr_renovacao_automatica)} renova sozinho`} tone="var(--navy)" />
              <Kpi label={`Novas compras (${dias} dias)`} value={brl(rc.receita_novas_compras_periodo)}
                hint={`${num(rc.novas_compras_periodo)} compra${rc.novas_compras_periodo !== 1 ? 's' : ''} · ${num(rc.checkouts_nao_pagos_periodo)} checkout${rc.checkouts_nao_pagos_periodo !== 1 ? 's' : ''} não pago${rc.checkouts_nao_pagos_periodo !== 1 ? 's' : ''}`} />
            </div>
            {(rc.vencem_7d_sem_renovacao > 0 || rc.renovacao_desligada > 0 || rc.professor_sem_registro_asaas > 0) && (
              <div className="card p-3 text-sm flex flex-col gap-1" style={{ background: '#fffbeb', borderColor: '#fde68a' }}>
                {rc.vencem_7d_sem_renovacao > 0 && (
                  <p className="flex items-center gap-2"><AlertTriangle size={14} className="text-amber-600" />
                    {rc.vencem_7d_sem_renovacao} assinatura(s) vencem em até 7 dias e não renovam sozinhas (Pix ou renovação desligada).</p>
                )}
                {rc.renovacao_desligada > 0 && (
                  <p className="flex items-center gap-2"><AlertTriangle size={14} className="text-amber-600" />
                    {rc.renovacao_desligada} assinante(s) desligaram a renovação; o acesso continua até o fim do período pago.</p>
                )}
                {rc.professor_sem_registro_asaas > 0 && (
                  <p className="flex items-center gap-2"><AlertTriangle size={14} className="text-amber-600" />
                    {rc.professor_sem_registro_asaas} conta(s) com plano Professor sem compra no Asaas (liberadas à mão ou pelo Stripe antigo).</p>
                )}
              </div>
            )}
          </>
        )}
      </Secao>

      <Secao titulo="Uso de IA" subtitulo={`Custo estimado com US$ ${num(ia.precos?.entrada_usd_1m)} por milhão de tokens de entrada, US$ ${num(ia.precos?.saida_usd_1m)} de saída e US$ 1 = R$ ${num(ia.precos?.usd_brl)}.`}>
        {!ia.disponivel ? (
          <div className="card p-4 text-sm" style={{ color: 'var(--muted)' }}>A tabela de uso de IA ainda não existe neste banco.</div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
              <Kpi icon={Sparkles} label={`Gerações (${dias} dias)`} value={num(ia.periodo.geracoes)}
                hint={`${num(ia.periodo.falhas)} falhas · ${num(ia.periodo.usuarios_com_ia)} professores`} tone="var(--blue)" />
              <Kpi label="Custo estimado" value={brl(ia.periodo.custo_brl)} hint={`${brl(ia.periodo.custo_por_geracao_brl)} por geração`} />
              <Kpi label="Custo por professor que usou IA" value={brl(ia.periodo.custo_medio_por_usuario_com_ia_brl)}
                hint={`Seu uso (admin): ${num(ia.uso_admin.geracoes)} gerações, ${brl(ia.uso_admin.custo_brl)}`} tone="var(--teal)" />
              <div className="card p-4">
                <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--muted)' }}><Gauge size={14} /> Teto global de hoje</div>
                <p className="text-2xl font-display mt-1 tabular-nums" style={{ color: 'var(--navy)' }}>{ia.pct_teto_hoje ?? 0}%</p>
                <Medidor pct={ia.pct_teto_hoje} />
                <p className="text-xs mt-1 tabular-nums" style={{ color: 'var(--muted)' }}>
                  {num(ia.tokens_hoje)} de {num(ia.teto_global_diario_tokens)} tokens · modo {ia.modo}
                </p>
              </div>
            </div>
            <div className="grid lg:grid-cols-2 gap-3 mb-3">
              <BarrasDiarias dados={ia.por_dia} valor={d => d.planos + d.saa} rotulo="Gerações por dia (planos + SAA, inclui admin)" />
              <BarrasDiarias dados={ia.por_dia} valor={d => d.custo_brl} rotulo="Custo estimado por dia (inclui admin)" cor="var(--teal)" formatar={brl} />
            </div>
            <div className="card overflow-hidden">
              <p className="px-4 py-3 text-sm font-semibold border-b" style={{ color: 'var(--navy)', borderColor: 'var(--border)' }}>
                Quem mais usa a IA ({dias} dias)
              </p>
              {ia.maiores_usuarios.length === 0 ? (
                <p className="px-4 py-6 text-sm" style={{ color: 'var(--muted)' }}>Nenhuma geração no período.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead><tr style={{ background: 'var(--slate)' }}>
                    {['Professor', 'Plano', 'Gerações', 'Tokens', 'Custo'].map((h, i) => (
                      <th key={h} className={`px-4 py-2 text-xs font-semibold uppercase ${i > 1 ? 'text-right' : 'text-left'}`} style={{ color: 'var(--muted)' }}>{h}</th>
                    ))}
                  </tr></thead>
                  <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
                    {ia.maiores_usuarios.map(m => (
                      <tr key={m.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => onAbrirUsuario(m.id)}>
                        <td className="px-4 py-2 font-medium" style={{ color: 'var(--blue)' }}>{m.nome}</td>
                        <td className="px-4 py-2"><PlanoBadge plano={m.plano} /></td>
                        <td className="px-4 py-2 text-right tabular-nums">{num(m.geracoes)}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{num(m.tokens)}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{brl(m.custo_brl)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </Secao>
    </div>
  )
}

// ─── Usuários: busca, filtros, paginação ──────────────────────────────────────
export function UsuariosBusca({ onAbrirUsuario, onEditar, onExcluir, recarregar }) {
  const [q, setQ] = useState('')
  const [termo, setTermo] = useState('')
  const [plano, setPlano] = useState('todos')
  const [status, setStatus] = useState('todos')
  const [ordem, setOrdem] = useState('recentes')
  const [pagina, setPagina] = useState(1)
  const [res, setRes] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const porPagina = 25
  const atraso = useRef(null)

  useEffect(() => {                       // espera o professor parar de digitar antes de buscar
    clearTimeout(atraso.current)
    atraso.current = setTimeout(() => { setTermo(q.trim()); setPagina(1) }, 300)
    return () => clearTimeout(atraso.current)
  }, [q])

  useEffect(() => {
    let vivo = true
    setCarregando(true)
    api.get('/api/admin/painel/usuarios', { params: { q: termo, plano, status, ordem, pagina, por_pagina: porPagina } })
      .then(x => vivo && setRes(x.data))
      .catch(e => vivo && toast.error(mensagemErro(e, 'Erro ao buscar usuários.')))
      .finally(() => vivo && setCarregando(false))
    return () => { vivo = false }
  }, [termo, plano, status, ordem, pagina, recarregar])

  const total = res?.total ?? 0
  const paginas = Math.max(1, Math.ceil(total / porPagina))
  const filtroSel = (valor, set, opcoes, rotulo) => (
    <select value={valor} aria-label={rotulo} onChange={e => { set(e.target.value); setPagina(1) }} className="input py-2 text-sm w-auto">
      {opcoes.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  )
  const limpar = () => { setQ(''); setPlano('todos'); setStatus('todos'); setPagina(1) }
  const temFiltro = q || plano !== 'todos' || status !== 'todos'

  return (
    <div>
      <div className="flex flex-col lg:flex-row gap-2 p-4 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
          <input value={q} onChange={e => setQ(e.target.value)} maxLength={100}
            className="input pl-9 pr-9 w-full" placeholder="Buscar por nome, login, e-mail, MASP ou escola"
            aria-label="Buscar usuários" />
          {q && (
            <button onClick={() => setQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-gray-100" title="Limpar busca">
              <X size={14} />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {filtroSel(plano, setPlano, [['todos', 'Todos os planos'], ['professor', 'Professor (pago)'], ['gratuito', 'Gratuito'], ['admin', 'Admin']], 'Plano')}
          {filtroSel(status, setStatus, [['todos', 'Todos os status'], ['ativos', 'Ativos'], ['desativados', 'Desativados']], 'Status')}
          {filtroSel(ordem, setOrdem, [['recentes', 'Mais recentes'], ['atividade', 'Última atividade'], ['nome', 'Nome']], 'Ordem')}
        </div>
      </div>

      <div className="flex items-center justify-between px-4 py-2 text-xs" style={{ color: 'var(--muted)' }}>
        <span>{carregando ? 'Buscando…' : `${num(total)} usuário${total !== 1 ? 's' : ''}`}</span>
        {temFiltro && <button onClick={limpar} className="underline">Limpar filtros</button>}
      </div>

      {!res ? (carregando ? <Carregando /> : null) : res.itens.length === 0 ? (
        <p className="px-4 py-12 text-center text-sm" style={{ color: 'var(--muted)' }}>Nenhum usuário encontrado.</p>
      ) : (
        <div className={`overflow-x-auto ${carregando ? 'opacity-60' : ''}`}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'var(--slate)' }}>
                {['Professor', 'Escola', 'Plano', 'Planos', 'IA 30d', 'Última atividade', 'Status', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide whitespace-nowrap" style={{ color: 'var(--muted)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {res.itens.map(u => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 min-w-[220px]">
                    <button onClick={() => onAbrirUsuario(u.id)} className="text-left">
                      <p className="font-medium hover:underline" style={{ color: 'var(--blue)' }}>{u.nome}</p>
                      <p className="font-mono text-xs break-all" style={{ color: 'var(--muted)' }}>{u.username}</p>
                      {u.email && <p className="text-xs break-all" style={{ color: 'var(--muted)' }}>{u.email}</p>}
                      {u.masp && <p className="text-xs" style={{ color: 'var(--muted)' }}>MASP {u.masp}</p>}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-xs" style={{ color: 'var(--muted)' }}>{u.escola || '—'}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <PlanoBadge plano={u.plano} />
                    {u.assinatura_ate && <p className="text-[11px] mt-0.5" style={{ color: 'var(--muted)' }}>até {data(u.assinatura_ate)}</p>}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{num(u.planos)}</td>
                  <td className="px-4 py-3 tabular-nums">{num(u.ia_30d)}</td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: 'var(--muted)' }} title={dataHora(u.ultima_atividade)}>{relativo(u.ultima_atividade)}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${u.ativo ? 'badge-teal' : 'badge-red'}`}>{u.ativo ? 'Ativo' : 'Desativado'}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => onEditar(u)} className="p-1.5 rounded hover:bg-blue-50" style={{ color: 'var(--blue)' }} title="Editar">
                        <Edit3 size={14} />
                      </button>
                      <button onClick={() => onExcluir(u.id)} className="p-1.5 rounded hover:bg-red-50 text-red-400" title="Excluir">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {paginas > 1 && (
        <div className="flex items-center justify-end gap-2 px-4 py-3 text-sm border-t" style={{ borderColor: 'var(--border)' }}>
          <button disabled={pagina <= 1} onClick={() => setPagina(p => p - 1)} className="btn-ghost p-1.5 disabled:opacity-40" title="Anterior"><ChevronLeft size={16} /></button>
          <span className="tabular-nums" style={{ color: 'var(--muted)' }}>Página {pagina} de {paginas}</span>
          <button disabled={pagina >= paginas} onClick={() => setPagina(p => p + 1)} className="btn-ghost p-1.5 disabled:opacity-40" title="Próxima"><ChevronRight size={16} /></button>
        </div>
      )}
    </div>
  )
}

// ─── Assinaturas / pagamentos ─────────────────────────────────────────────────
const URL_WEBHOOK = 'https://api.opaprof.com.br/api/asaas/webhook'
const EVENTOS_NECESSARIOS = { CHECKOUT_PAID: 'Checkout pago', PAYMENT_CONFIRMED: 'Cobrança confirmada', PAYMENT_RECEIVED: 'Cobrança recebida' }

// Lê o que o Asaas diz dos webhooks e explica, em português, o que ajustar no painel do Asaas
function diagnosticoWebhook(lista) {
  if (lista.length && lista[0].erro) return { ok: false, linhas: [`Não consegui ler os webhooks no Asaas: ${lista[0].erro}`] }
  const nosso = lista.find(w => (w.url || '').replace(/\/+$/, '') === URL_WEBHOOK)
  if (!nosso) {
    const outros = lista.map(w => w.url).filter(Boolean)
    return { ok: false, linhas: [
      outros.length ? `Há webhook cadastrado, mas com outro endereço: ${outros.join(', ')}.` : 'Nenhum webhook está cadastrado na conta do Asaas.',
      `No Asaas: Integrações, Webhooks, Adicionar (ou editar), com a URL ${URL_WEBHOOK}, versão v3, fila de sincronização ativada e a mesma senha que está no Render.`,
    ] }
  }
  const linhas = []
  if (nosso.ativo === false) linhas.push('O webhook está desativado. Edite e ative.')
  if (nosso.tem_token === false) linhas.push('O webhook está sem senha (token de autenticação). Edite e cole a mesma senha que está no Render; sem ela o OPA recusa os avisos.')
  if (nosso.fila_interrompida) linhas.push('A fila está pausada (o Asaas desistiu depois de erros). Edite o webhook e reative a fila de sincronização.')
  if (nosso.falhas) linhas.push(`O Asaas registrou ${nosso.falhas} tentativa(s) com erro. Se o log do webhook mostrar 401, a senha (token) no Asaas não é a mesma do Render.`)
  const faltam = Object.keys(EVENTOS_NECESSARIOS).filter(e => !(nosso.eventos || []).includes(e))
  if (faltam.length) linhas.push(`Faltam os eventos: ${faltam.map(e => EVENTOS_NECESSARIOS[e]).join(', ')}.`)
  return linhas.length ? { ok: false, linhas } : { ok: true, linhas: ['URL certa, ativo, fila funcionando e eventos de pagamento marcados.'] }
}
export function Assinaturas({ onAbrirUsuario, recarregar }) {
  const [status, setStatus] = useState('compras')
  const [res, setRes] = useState(null)
  const [conferindo, setConferindo] = useState(false)
  const [extra, setExtra] = useState(0)
  const [diag, setDiag] = useState(null)

  // Confere no Asaas as compras que ficaram "só abriu o checkout" e liga as que foram pagas (webhook perdido)
  const conferir = async () => {
    setConferindo(true)
    try {
      const { data: r } = await api.post('/api/asaas/conciliar')
      if (r.renovacoes) toast.success(`${r.renovacoes} cobrança(s) Pix de renovação enviada(s).`)
      if (r.ligadas) toast.success(`${r.ligadas} pagamento(s) reconhecido(s) agora.`)
      else toast(`Nenhum pagamento novo entre ${r.conferidas} checkout(s) abertos.`)
      setDiag(diagnosticoWebhook(r.webhooks || []))
      setExtra(n => n + 1)
    } catch (e) {
      toast.error(mensagemErro(e, 'Não foi possível conferir no Asaas.'))
    } finally { setConferindo(false) }
  }

  // Cadastra/corrige o webhook no Asaas com a senha do servidor: os próximos pagamentos entram sozinhos
  const [corrigindo, setCorrigindo] = useState(false)
  const corrigirWebhook = async () => {
    setCorrigindo(true)
    try {
      const { data: r } = await api.post('/api/asaas/webhook/configurar')
      toast.success(r.acao === 'criado' ? 'Webhook criado no Asaas.' : 'Webhook corrigido no Asaas.')
      setDiag(diagnosticoWebhook([r.webhook]))
    } catch (e) {
      toast.error(mensagemErro(e, 'Não foi possível configurar o webhook.'), { duration: 10000 })
    } finally { setCorrigindo(false) }
  }

  useEffect(() => {
    let vivo = true
    setRes(null)
    api.get('/api/admin/painel/pagamentos', { params: { limite: 100, ...(status ? { status } : {}) } })
      .then(x => vivo && setRes(x.data))
      .catch(e => { if (vivo) { toast.error(mensagemErro(e, 'Erro ao carregar pagamentos.')); setRes({ disponivel: true, itens: [] }) } })
    return () => { vivo = false }
  }, [status, recarregar, extra])

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 border-b" style={{ borderColor: 'var(--border)' }}>
        <p className="text-xs max-w-xl" style={{ color: 'var(--muted)' }}>
          Compras feitas pelo checkout do Asaas. As renovações automáticas do cartão aparecem como extensão da data "Válido até", não como linha nova.
          Quem só abriu o checkout e não pagou fica fora da lista; escolha "Só abriu o checkout" para ver.
        </p>
        <div className="flex items-center gap-2">
        <button onClick={conferir} disabled={conferindo} className="btn-ghost text-sm inline-flex items-center gap-1.5"
          title="Confere no Asaas se algum checkout aberto já foi pago">
          <RefreshCw size={14} className={conferindo ? 'animate-spin' : ''} /> Conferir pagamentos no Asaas
        </button>
        <button onClick={corrigirWebhook} disabled={corrigindo} className="btn-ghost text-sm inline-flex items-center gap-1.5"
          title="Cadastra ou corrige no Asaas o aviso automático de pagamento (webhook)">
          <RefreshCw size={14} className={corrigindo ? 'animate-spin' : ''} /> Corrigir aviso automático
        </button>
        <select value={status} onChange={e => setStatus(e.target.value)} className="input py-2 text-sm w-auto" aria-label="Status">
          <option value="compras">Compras</option>
          <option value="">Tudo, com checkouts abertos</option>
          <option value="pago">Pago</option>
          <option value="pendente">Só abriu o checkout</option>
          <option value="cancelado">Renovação desligada</option>
          <option value="expirado">Expirado</option>
        </select>
        </div>
      </div>
      {diag && (
        <div className="m-4 p-3 rounded-lg text-sm" style={diag.ok ? { background: '#f0fdf4', color: '#166534' } : { background: '#fef2f2', color: '#991b1b' }}>
          <p className="font-semibold mb-1">{diag.ok ? 'Aviso automático do Asaas (webhook): configurado certo.' : 'Aviso automático do Asaas (webhook): precisa de ajuste no Asaas'}</p>
          <ul className="list-disc ml-5 space-y-0.5">{diag.linhas.map((l, i) => <li key={i}>{l}</li>)}</ul>
        </div>
      )}
      {!res ? <Carregando /> : !res.disponivel ? (
        <p className="px-4 py-12 text-center text-sm" style={{ color: 'var(--muted)' }}>As tabelas de assinatura ainda não existem neste banco.</p>
      ) : res.itens.length === 0 ? (
        <p className="px-4 py-12 text-center text-sm" style={{ color: 'var(--muted)' }}>Nenhuma compra encontrada.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr style={{ background: 'var(--slate)' }}>
              {['Professor', 'Plano', 'Valor', 'Status', 'Criado', 'Pago em', 'Válido até', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide whitespace-nowrap" style={{ color: 'var(--muted)' }}>{h}</th>
              ))}
            </tr></thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {res.itens.map(a => (
                <tr key={a.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    {a.usuario ? (
                      <button onClick={() => onAbrirUsuario(a.usuario.id)} className="text-left">
                        <p className="font-medium hover:underline" style={{ color: 'var(--blue)' }}>{a.usuario.nome}</p>
                        <p className="text-xs break-all" style={{ color: 'var(--muted)' }}>{a.usuario.email}</p>
                      </button>
                    ) : <span style={{ color: 'var(--muted)' }}>Conta excluída</span>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {a.ciclo === 'anual' ? 'Anual' : 'Mensal'} · {a.metodo === 'pix' ? 'Pix' : 'Cartão'}
                    {a.fundador && <span className="badge ml-1" style={{ background: '#ede9fe', color: '#5b21b6' }}>Fundador</span>}
                  </td>
                  <td className="px-4 py-3 tabular-nums whitespace-nowrap">{brl(a.valor)}</td>
                  <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap">{dataHora(a.criado_em)}</td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap">{dataHora(a.pago_em)}</td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap">{data(a.valido_ate)}</td>
                  <td className="px-4 py-3">
                    {a.recibo_url && (
                      <a href={a.recibo_url} target="_blank" rel="noopener noreferrer" title="Abrir recibo no Asaas"
                        className="inline-flex p-1.5 rounded hover:bg-blue-50" style={{ color: 'var(--blue)' }}><ExternalLink size={14} /></a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ─── Ficha do usuário ─────────────────────────────────────────────────────────
function Linha({ rotulo, children }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <span style={{ color: 'var(--muted)' }}>{rotulo}</span>
      <span className="text-right break-all" style={{ color: 'var(--ink)' }}>{children}</span>
    </div>
  )
}

function UsoCota({ rotulo, uso, limite, periodo }) {
  if (limite == null) return null
  const pct = limite ? Math.round((100 * uso) / limite) : 0
  return (
    <div>
      <div className="flex justify-between text-xs mb-1"><span>{rotulo} ({periodo})</span><span className="tabular-nums">{num(uso)} de {num(limite)}</span></div>
      <Medidor pct={pct} />
    </div>
  )
}

export function FichaUsuario({ uid, onClose, onEditar }) {
  const [f, setF] = useState(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let vivo = true
    api.get(`/api/admin/painel/usuarios/${uid}`)
      .then(x => vivo && setF(x.data))
      .catch(e => vivo && setErro(mensagemErro(e, 'Erro ao carregar a ficha.')))
    return () => { vivo = false }
  }, [uid])

  useEffect(() => {
    const esc = e => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex justify-end" style={{ background: 'rgba(15,43,91,.35)' }} onClick={onClose}>
      <aside className="h-full w-full max-w-xl bg-white overflow-y-auto shadow-xl" onClick={e => e.stopPropagation()}
        role="dialog" aria-modal="true" aria-label="Ficha do usuário">
        <div className="sticky top-0 bg-white flex items-center justify-between gap-2 px-5 py-4 border-b z-10" style={{ borderColor: 'var(--border)' }}>
          <h2 className="font-display text-lg" style={{ color: 'var(--navy)' }}>{f ? f.usuario.nome : 'Ficha do usuário'}</h2>
          <div className="flex gap-1">
            {f && onEditar && (
              <button onClick={() => onEditar(f)} className="btn-ghost p-2" title="Editar"><Edit3 size={16} /></button>
            )}
            <button onClick={onClose} className="btn-ghost p-2" title="Fechar"><X size={18} /></button>
          </div>
        </div>
        {erro ? <p className="p-5 text-sm text-red-600">{erro}</p> : !f ? <Carregando /> : (
          <div className="p-5 space-y-6">
            <section>
              <div className="flex flex-wrap gap-1.5 mb-2">
                <PlanoBadge plano={f.plano.atual} />
                <span className={`badge ${f.usuario.ativo ? 'badge-teal' : 'badge-red'}`}>{f.usuario.ativo ? 'Ativo' : 'Desativado'}</span>
                {f.plano.fundador && <span className="badge" style={{ background: '#ede9fe', color: '#5b21b6' }}>Fundador</span>}
              </div>
              <Linha rotulo="Login">{f.usuario.username}</Linha>
              <Linha rotulo="E-mail">{f.usuario.email || '—'}</Linha>
              <Linha rotulo="Escola">{f.usuario.escola || '—'}</Linha>
              <Linha rotulo="Disciplina">{f.usuario.disciplina || '—'}</Linha>
              <Linha rotulo="Cadastro">{dataHora(f.usuario.criado_em)}</Linha>
              <Linha rotulo="Último login">{dataHora(f.usuario.ultimo_login)}</Linha>
              <Linha rotulo="Última atividade">{dataHora(f.usuario.ultima_atividade)} ({relativo(f.usuario.ultima_atividade)})</Linha>
            </section>

            <section>
              <h3 className="text-sm font-semibold mb-1" style={{ color: 'var(--navy)' }}>Assinatura</h3>
              <Linha rotulo="Plano">{f.plano.atual === 'professor' ? 'Professor' : f.plano.atual === 'admin' ? 'Admin' : 'Gratuito'}</Linha>
              <Linha rotulo="Válido até">{data(f.plano.valido_ate)}</Linha>
              <Linha rotulo="Renova sozinho">{f.plano.valido_ate ? (f.plano.renova_sozinho ? 'Sim (cartão)' : 'Não') : '—'}</Linha>
              {f.assinaturas.length > 0 && (
                <div className="mt-2 border rounded-lg divide-y" style={{ borderColor: 'var(--border)' }}>
                  {f.assinaturas.map(a => (
                    <div key={a.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                      <span>{a.ciclo === 'anual' ? 'Anual' : 'Mensal'} · {a.metodo === 'pix' ? 'Pix' : 'Cartão'} · {brl(a.valor)}</span>
                      <span className="flex items-center gap-2">
                        <StatusBadge status={a.status} />
                        <span style={{ color: 'var(--muted)' }}>{data(a.pago_em || a.criado_em)}</span>
                        {a.recibo_url && <a href={a.recibo_url} target="_blank" rel="noopener noreferrer" title="Recibo" style={{ color: 'var(--blue)' }}><ExternalLink size={12} /></a>}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h3 className="text-sm font-semibold mb-1" style={{ color: 'var(--navy)' }}>Planos de aula</h3>
              <div className="grid grid-cols-3 gap-2">
                <Kpi label="Total" value={num(f.planos.total)} />
                <Kpi label="Com IA" value={num(f.planos.com_ia)} />
                <Kpi label="Criados em 30 dias" value={num(f.planos.criados_30d)} />
              </div>
              <p className="text-[11px] mt-2" style={{ color: 'var(--muted)' }}>Por privacidade, o conteúdo dos planos não aparece no painel.</p>
            </section>

            {f.ia.disponivel && (
              <section className="space-y-3">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--navy)' }}>Uso de IA</h3>
                <UsoCota rotulo="Planos" uso={f.ia.uso.plano.hoje} limite={f.ia.uso.plano.limite_diario} periodo="hoje" />
                <UsoCota rotulo="Relatórios SAA" uso={f.ia.uso.saa.hoje} limite={f.ia.uso.saa.limite_diario} periodo="hoje" />
                <UsoCota rotulo="Planos" uso={f.ia.uso.plano.semana} limite={f.ia.uso.plano.limite_semanal} periodo="semana" />
                <UsoCota rotulo="Relatórios SAA" uso={f.ia.uso.saa.semana} limite={f.ia.uso.saa.limite_semanal} periodo="semana" />
                <UsoCota rotulo="Tokens" uso={f.ia.tokens_mes} limite={f.ia.limite_tokens_mes} periodo="mês" />
                <p className="text-xs" style={{ color: 'var(--muted)' }}>
                  30 dias: {num(f.ia.geracoes_30d)} gerações, {num(f.ia.falhas_30d)} falhas, custo estimado {brl(f.ia.custo_30d_brl)}.
                </p>
                <BarrasDiarias dados={f.ia.por_dia} valor={d => d.n} rotulo="Gerações por dia (30 dias)" altura={80} />
              </section>
            )}
          </div>
        )}
      </aside>
    </div>
  )
}
