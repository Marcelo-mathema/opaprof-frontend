// src/pages/Admin.jsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users, Building2, Edit3, Trash2, Upload,
  Plus, X, Check, Loader2, ArrowLeft,
  Eye, EyeOff, RefreshCw, Link as LinkIcon,
  Pencil, LayoutDashboard, CreditCard, GitMerge, ShieldCheck, Search
} from 'lucide-react'
import toast from 'react-hot-toast'
import { api, mensagemErro } from '../services/api'
import { useAuthStore } from '../store/authStore'
import Layout from '../components/layout/Layout'
import { VisaoGeral, UsuariosBusca, Assinaturas, FichaUsuario } from './admin/Painel'
import { erroLogo, urlLogo, UFS } from '../components/escola/logo'

const DISCIPLINAS = [
  'Matemática','Português','História','Geografia','Ciências',
  'Biologia','Física','Química','Arte','Educação Física',
  'Inglês','Filosofia','Sociologia','Ensino Religioso','Outra',
]

function Tab({ label, icon: Icon, active, onClick, badge }) {
  return (
    <button onClick={onClick}
      className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-5 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-all ${
        active ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500 hover:text-gray-700'
      }`}>
      <Icon size={16} />
      {label}
      {badge != null && <span className={`badge ${active ? 'badge-blue' : 'bg-gray-100 text-gray-500'}`}>{badge}</span>}
    </button>
  )
}

function EditUserModal({ user, schools, onClose, onSave }) {
  const [form, setForm] = useState({
    role: user.role,
    is_active: user.is_active,
    nome_completo: user.nome_completo || '',
    disciplina: user.disciplina || '',
    school_id: user.school_id || '',
    masp: user.masp || '',
    email: user.email || '',
    new_password: '',
  })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)

  const save = async () => {
    setLoading(true)
    try {
      const payload = { ...form }
      if (!payload.new_password) delete payload.new_password
      if (!payload.school_id) delete payload.school_id
      else payload.school_id = parseInt(payload.school_id)
      await api.put(`/api/admin/users/${user.id}`, payload)
      toast.success('Usuário atualizado!')
      onSave(); onClose()
    } catch (e) {
      toast.error(mensagemErro(e, 'Erro ao atualizar.'))
    } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md fade-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-white" style={{ borderColor: 'var(--border)' }}>
          <h3 className="font-display text-lg" style={{ color: 'var(--navy)' }}>
            Editar: <span className="text-blue-600">{user.username}</span>
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="px-6 py-5 flex flex-col gap-4">
          <div>
            <label className="label">Nome completo</label>
            <input className="input" placeholder="Nome com acentos e espaços"
              value={form.nome_completo}
              onChange={e => setForm(f => ({ ...f, nome_completo: e.target.value }))} />
            <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
              Este nome aparece no PDF do plano de aula
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Perfil</label>
              <select className="select" value={form.role}
                onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                <option value="user">Professor</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select className="select" value={String(form.is_active)}
                onChange={e => setForm(f => ({ ...f, is_active: e.target.value === 'true' }))}>
                <option value="true">Ativo</option>
                <option value="false">Inativo</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">Disciplina</label>
            <select className="select" value={form.disciplina}
              onChange={e => setForm(f => ({ ...f, disciplina: e.target.value }))}>
              <option value="">Selecione…</option>
              {DISCIPLINAS.map(d => <option key={d}>{d}</option>)}
            </select>
          </div>

          <div>
            <label className="label flex items-center gap-1">
              <LinkIcon size={11} /> Escola vinculada
            </label>
            <select className="select" value={form.school_id}
              onChange={e => setForm(f => ({ ...f, school_id: e.target.value }))}>
              <option value="">Sem escola vinculada</option>
              {schools.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
            </select>
            <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
              A logo desta escola aparece no PDF do professor
            </p>
          </div>

          <div>
            <label className="label">MASP</label>
            <input className="input" value={form.masp}
              onChange={e => setForm(f => ({ ...f, masp: e.target.value }))} />
          </div>

          {/* ─── E-MAIL ─────────────────────────── */}
          <div>
            <label className="label">E-mail</label>
            <input className="input" type="email" autoComplete="off"
              placeholder="email@exemplo.com"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value.trim().toLowerCase() }))} />
            <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
              Usado para notificações e recuperação de conta
            </p>
          </div>
          {/* ──────────────────────────────────────── */}

          <div>
            <label className="label">Nova senha (opcional)</label>
            <div className="relative">
              <input className="input pr-10" type={showPw ? 'text' : 'password'} autoComplete="new-password"
                placeholder="Deixe em branco para não alterar"
                value={form.new_password}
                onChange={e => setForm(f => ({ ...f, new_password: e.target.value }))} />
              <button type="button" onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 px-6 pb-5 sticky bottom-0 bg-white border-t pt-4" style={{ borderColor: 'var(--border)' }}>
          <button onClick={onClose} className="btn-ghost">Cancelar</button>
          <button onClick={save} disabled={loading} className="btn-primary gap-2">
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            Salvar
          </button>
        </div>
      </div>
    </div>
  )
}

function CamposCidade({ cidade, setCidade, uf, setUf }) {
  return (
    <div className="grid grid-cols-[1fr_90px] gap-2">
      <div>
        <label className="label">Cidade</label>
        <input className="input" value={cidade} onChange={e => setCidade(e.target.value)} maxLength={120} />
      </div>
      <div>
        <label className="label">UF</label>
        <select className="input" value={uf} onChange={e => setUf(e.target.value)}>
          <option value="">—</option>
          {UFS.map(u => <option key={u} value={u}>{u}</option>)}
        </select>
      </div>
    </div>
  )
}

function NewSchoolModal({ onClose, onSave }) {
  const [nome, setNome] = useState('')
  const [cidade, setCidade] = useState('')
  const [uf, setUf] = useState('')
  const [logo, setLogo] = useState(null)
  const [loading, setLoading] = useState(false)

  const save = async () => {
    if (!nome.trim()) return toast.error('Informe o nome da escola.')
    setLoading(true)
    try {
      const fd = new FormData()
      fd.append('nome', nome.trim())
      fd.append('cidade', cidade.trim())
      fd.append('uf', uf)
      if (logo) fd.append('logo', logo)
      await api.post('/api/admin/schools', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      toast.success('Escola cadastrada!')
      onSave(); onClose()
    } catch (e) {
      toast.error(mensagemErro(e, 'Erro ao cadastrar.'))
    } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <h3 className="font-display text-lg" style={{ color: 'var(--navy)' }}>Nova Escola</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="px-6 py-5 flex flex-col gap-4">
          <div>
            <label className="label">Nome da escola</label>
            <input className="input" placeholder="Ex: E.E. João Paulo II"
              value={nome} onChange={e => setNome(e.target.value)} />
          </div>
          <CamposCidade cidade={cidade} setCidade={setCidade} uf={uf} setUf={setUf} />
          <div>
            <label className="label">Logo (PNG/JPG)</label>
            <input type="file" accept=".png,.jpg,.jpeg,.webp"
              className="input py-2 text-sm cursor-pointer"
              onChange={e => {
                const f = e.target.files[0] || null
                const erro = erroLogo(f)
                if (erro) { toast.error(erro); e.target.value = ''; setLogo(null) } else setLogo(f)
              }} />
            {logo && <p className="text-xs mt-1 text-green-600">✓ {logo.name}</p>}
          </div>
        </div>
        <div className="flex justify-end gap-2 px-6 pb-5">
          <button onClick={onClose} className="btn-ghost">Cancelar</button>
          <button onClick={save} disabled={loading} className="btn-primary gap-2">
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            Cadastrar
          </button>
        </div>
      </div>
    </div>
  )
}

function EditSchoolModal({ school, onClose, onSave }) {
  const [nome, setNome] = useState(school.nome)
  const [cidade, setCidade] = useState(school.cidade || '')
  const [uf, setUf] = useState(school.uf || '')
  const [verificada, setVerificada] = useState(school.verificada !== false)
  const [loading, setLoading] = useState(false)

  const save = async () => {
    if (!nome.trim()) return toast.error('Informe o nome da escola.')
    setLoading(true)
    try {
      const fd = new FormData()
      fd.append('nome', nome.trim())
      fd.append('cidade', cidade.trim())
      fd.append('uf', uf)
      fd.append('verificada', verificada ? 'true' : 'false')
      await api.put(`/api/admin/schools/${school.id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      toast.success('Escola atualizada!')
      onSave(); onClose()
    } catch (e) {
      toast.error(mensagemErro(e, 'Erro ao atualizar escola.'))
    } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <h3 className="font-display text-lg" style={{ color: 'var(--navy)' }}>Editar Escola</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="px-6 py-5 flex flex-col gap-4">
          <div>
            <label className="label">Nome da escola</label>
            <input className="input" value={nome} onChange={e => setNome(e.target.value)} />
          </div>
          <CamposCidade cidade={cidade} setCidade={setCidade} uf={uf} setUf={setUf} />
          <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: 'var(--ink)' }}>
            <input type="checkbox" checked={verificada} onChange={e => setVerificada(e.target.checked)} />
            Escola conferida (só o admin troca o logo)
          </label>
          {school.criada_por_nome && (
            <p className="text-xs" style={{ color: 'var(--muted)' }}>Cadastrada pelo professor {school.criada_por_nome}.</p>
          )}
        </div>
        <div className="flex justify-end gap-2 px-6 pb-5">
          <button onClick={onClose} className="btn-ghost">Cancelar</button>
          <button onClick={save} disabled={loading} className="btn-primary gap-2">
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
            Salvar
          </button>
        </div>
      </div>
    </div>
  )
}

function MesclarSchoolModal({ school, schools, onClose, onSave }) {
  const [destinoId, setDestinoId] = useState('')
  const [parecidas, setParecidas] = useState([])
  const [filtro, setFiltro] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/api/schools/search', { params: { q: school.nome, cidade: school.cidade || '' } })
      .then(r => setParecidas((r.data || []).filter(e => e.id !== school.id)))
      .catch(() => {})
  }, [school.id])

  const outras = schools.filter(s => s.id !== school.id &&
    (!filtro || `${s.nome} ${s.cidade}`.toLowerCase().includes(filtro.toLowerCase())))
  const destino = schools.find(s => String(s.id) === String(destinoId))

  const mesclar = async () => {
    if (!destino) return toast.error('Escolha a escola que fica.')
    setLoading(true)
    try {
      const r = await api.post(`/api/admin/schools/${school.id}/mesclar`, { destino_id: destino.id }).then(x => x.data)
      toast.success(`Mesclada: ${r.professores_movidos} professor(es) e ${r.planos_movidos} plano(s) movidos.`)
      onSave(); onClose()
    } catch (e) {
      toast.error(mensagemErro(e, 'Erro ao mesclar.'))
    } finally { setLoading(false) }
  }

  // Homônimas já levam "(Cidade/UF)" no nome: não repete.
  const rotulo = s => `${s.nome}${s.cidade && !s.nome.trim().endsWith(')') ? ` (${s.cidade}${s.uf ? '/' + s.uf : ''})` : ''}`
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <h3 className="font-display text-lg" style={{ color: 'var(--navy)' }}>Mesclar escola duplicada</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="px-6 py-5 flex flex-col gap-4 text-sm">
          <p style={{ color: 'var(--muted)' }}>
            <strong style={{ color: 'var(--navy)' }}>{rotulo(school)}</strong> será apagada. Os {school.users_count} professor(es)
            e {school.planos_count || 0} plano(s) dela passam para a escola escolhida abaixo. Se a escolhida não tiver logo, herda o desta.
          </p>
          {parecidas.length > 0 && (
            <div>
              <p className="label">Parecidas</p>
              <div className="flex flex-col gap-1">
                {parecidas.map(e => (
                  <label key={e.id} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="destino" checked={String(destinoId) === String(e.id)}
                      onChange={() => setDestinoId(e.id)} />
                    <span>{rotulo(e)}{e.verificada === false ? ' · não verificada' : ''}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <div>
            <p className="label">Ou procure qualquer escola</p>
            <input className="input mb-2" placeholder="Filtrar por nome ou cidade" value={filtro} onChange={e => setFiltro(e.target.value)} />
            <select className="input" size={5} value={destinoId} onChange={e => setDestinoId(e.target.value)}>
              {outras.map(s => <option key={s.id} value={s.id}>{rotulo(s)}</option>)}
            </select>
          </div>
          {destino && (
            <p className="text-xs p-3 rounded-lg bg-amber-50 text-amber-800">
              Fica: <strong>{rotulo(destino)}</strong>. Esta ação não pode ser desfeita.
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2 px-6 pb-5">
          <button onClick={onClose} className="btn-ghost">Cancelar</button>
          <button onClick={mesclar} disabled={loading || !destino} className="btn-primary gap-2">
            {loading ? <Loader2 size={14} className="animate-spin" /> : <GitMerge size={14} />}
            Mesclar
          </button>
        </div>
      </div>
    </div>
  )
}

function DeleteSchoolModal({ school, onClose, onConfirm }) {
  const [loading, setLoading] = useState(false)

  const confirm = async () => {
    setLoading(true)
    await onConfirm()
    setLoading(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm fade-in">
        <div className="px-6 py-5">
          <h3 className="font-display text-lg mb-2" style={{ color: '#ef4444' }}>Deletar Escola</h3>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            Tem certeza que deseja remover <strong style={{ color: 'var(--navy)' }}>{school.nome}</strong>?
            Esta ação não pode ser desfeita.
          </p>
          {school.users_count > 0 && (
            <p className="text-xs mt-3 p-3 bg-red-50 rounded-lg text-red-600">
              ⚠ Esta escola possui {school.users_count} professor{school.users_count !== 1 ? 'es' : ''} vinculado{school.users_count !== 1 ? 's' : ''}.
              Desvincule-os antes de deletar.
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2 px-6 pb-5">
          <button onClick={onClose} className="btn-ghost">Cancelar</button>
          <button
            onClick={confirm}
            disabled={loading || school.users_count > 0}
            className="px-4 py-2 rounded-lg text-white text-sm font-medium disabled:opacity-50"
            style={{ background: '#ef4444' }}
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : 'Deletar'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Admin() {
  const navigate = useNavigate()
  const user = useAuthStore(s => s.user)
  const [tab, setTab]         = useState('visao')
  const [schools, setSchools] = useState([])
  const [loading, setLoading] = useState(true)
  const [recarregar, setRecarregar] = useState(0)   // muda a cada "Atualizar": as abas do painel buscam de novo
  const [fichaUid, setFichaUid] = useState(null)
  const [editUser, setEditUser]       = useState(null)
  const [newSchool, setNewSchool]     = useState(false)
  const [editSchool, setEditSchool]   = useState(null)
  const [deleteSchool, setDeleteSchool] = useState(null)
  const [mesclarSchool, setMesclarSchool] = useState(null)
  const [filtroEscolas, setFiltroEscolas] = useState('')
  const [soNaoVerificadas, setSoNaoVerificadas] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(null)

  useEffect(() => {
    if (user && user.role !== 'admin') {
      navigate('/dashboard')
      toast.error('Acesso restrito a administradores.')
    }
  }, [user])

  const fetchAll = async () => {
    setLoading(true)
    setRecarregar(n => n + 1)
    try {
      setSchools(await api.get('/api/admin/schools').then(r => r.data))
    } catch { toast.error('Erro ao carregar escolas.') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchAll() }, [])

  const handleDeleteUser = async (uid) => {
    if (!confirm('Excluir este usuário permanentemente? Isso também apaga TODOS os planos de aula e o histórico dele. Se quiser preservar os dados, use "Desativar" em vez de excluir.')) return
    try {
      await api.delete(`/api/admin/users/${uid}`)
      toast.success('Usuário removido.')
      fetchAll()
    } catch (e) { toast.error(mensagemErro(e, 'Erro.')) }
  }

  const handleVerificar = async (s) => {
    try {
      await api.post(`/api/admin/schools/${s.id}/verificar`)
      toast.success('Escola marcada como conferida.')
      fetchAll()
    } catch (e) { toast.error(mensagemErro(e, 'Erro ao verificar.')) }
  }

  const handleUploadLogo = async (schoolId, file) => {
    if (!file) return
    const erro = erroLogo(file)
    if (erro) return toast.error(erro)
    setUploadingLogo(schoolId)
    try {
      const fd = new FormData()
      fd.append('logo', file)
      await api.post(`/api/admin/schools/${schoolId}/logo`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      toast.success('Logo atualizada!')
      fetchAll()
    } catch (e) { toast.error(mensagemErro(e, 'Erro ao enviar logo.')) }
    finally { setUploadingLogo(null) }
  }

  const handleDeleteSchool = async () => {
    try {
      await api.delete(`/api/admin/schools/${deleteSchool.id}`)
      toast.success('Escola removida!')
      setDeleteSchool(null)
      fetchAll()
    } catch (e) {
      toast.error(mensagemErro(e, 'Erro ao remover escola.'))
    }
  }

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 lg:px-6 py-8">
        {/* Header */}
        <div className="flex items-start gap-2 sm:gap-3 mb-6 sm:mb-8">
          <button onClick={() => navigate('/dashboard')} className="btn-ghost p-2 rounded-lg flex-shrink-0" title="Voltar">
            <ArrowLeft size={18} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl sm:text-3xl leading-tight break-words" style={{ color: 'var(--navy)' }}>Painel Administrativo</h1>
            <p className="text-sm mt-0.5" style={{ color: 'var(--muted)' }}>
              Professores, assinaturas, uso de IA e escolas do OPA
            </p>
          </div>
          <button onClick={fetchAll} className="btn-ghost gap-2 flex-shrink-0 p-2 sm:px-4" title="Atualizar">
            <RefreshCw size={15} /> <span className="hidden sm:inline">Atualizar</span>
          </button>
        </div>

        <div className="card overflow-hidden">
          <div className="flex border-b px-2 overflow-x-auto" style={{ borderColor: 'var(--border)' }}>
            <Tab label="Visão geral" icon={LayoutDashboard} active={tab === 'visao'}
              onClick={() => setTab('visao')} />
            <Tab label="Usuários" icon={Users} active={tab === 'usuarios'}
              onClick={() => setTab('usuarios')} />
            <Tab label="Assinaturas" icon={CreditCard} active={tab === 'assinaturas'}
              onClick={() => setTab('assinaturas')} />
            <Tab label="Escolas" icon={Building2} active={tab === 'escolas'}
              onClick={() => setTab('escolas')} badge={schools.length} />
          </div>

          {tab === 'visao' ? (
            <VisaoGeral onAbrirUsuario={setFichaUid} recarregar={recarregar} />
          ) : tab === 'usuarios' ? (
            <UsuariosBusca onAbrirUsuario={setFichaUid} recarregar={recarregar}
              onEditar={u => setEditUser({ ...u, is_active: u.ativo })} onExcluir={handleDeleteUser} />
          ) : tab === 'assinaturas' ? (
            <Assinaturas onAbrirUsuario={setFichaUid} recarregar={recarregar} />
          ) : loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 size={28} className="animate-spin" style={{ color: 'var(--blue)' }} />
            </div>
          ) : (
            <div>
              <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
                <div className="relative flex-1 min-w-[180px]">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
                  <input className="input pl-9 py-2 text-sm" placeholder="Buscar escola ou cidade"
                    value={filtroEscolas} onChange={e => setFiltroEscolas(e.target.value)} />
                </div>
                <button onClick={() => setSoNaoVerificadas(v => !v)}
                  className={`text-sm px-3 py-2 rounded-lg border ${soNaoVerificadas ? 'bg-amber-50 border-amber-300 text-amber-800' : ''}`}
                  style={soNaoVerificadas ? {} : { borderColor: 'var(--border)', color: 'var(--muted)' }}>
                  Não verificadas ({schools.filter(s => s.verificada === false).length})
                </button>
                <button onClick={() => setNewSchool(true)} className="btn-primary gap-2 text-sm">
                  <Plus size={14} /> Nova Escola
                </button>
              </div>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {schools.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-3">
                    <Building2 size={32} style={{ color: 'var(--border)' }} />
                    <p style={{ color: 'var(--muted)' }}>Nenhuma escola cadastrada</p>
                    <button onClick={() => setNewSchool(true)} className="btn-primary gap-2 text-sm">
                      <Plus size={14} /> Cadastrar escola
                    </button>
                  </div>
                ) : schools.filter(s => (!soNaoVerificadas || s.verificada === false) &&
                    (!filtroEscolas || `${s.nome} ${s.cidade || ''} ${s.uf || ''}`.toLowerCase().includes(filtroEscolas.toLowerCase())))
                  .map(s => (
                  <div key={s.id} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-4 sm:px-5 py-4 hover:bg-gray-50">
                    <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                    {/* Logo */}
                    <div className="w-14 h-14 rounded-xl border flex items-center justify-center flex-shrink-0 overflow-hidden bg-gray-50"
                      style={{ borderColor: 'var(--border)' }}>
                      {s.logo_path ? (
                        <img
                          src={urlLogo(s.logo_path)}
                          alt={s.nome} className="w-full h-full object-contain p-1" />
                      ) : (
                        <Building2 size={22} style={{ color: 'var(--border)' }} />
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm break-words" style={{ color: 'var(--navy)' }}>{s.nome}</p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                        {s.verificada === false && <span className="badge badge-amber text-xs">Não verificada</span>}
                        <span className="badge badge-blue text-xs">{s.plan_type}</span>
                        {(s.cidade || s.uf) && (
                          <span className="text-xs" style={{ color: 'var(--muted)' }}>{[s.cidade, s.uf].filter(Boolean).join('/')}</span>
                        )}
                        <span className="text-xs" style={{ color: 'var(--muted)' }}>
                          {s.users_count} professor{s.users_count !== 1 ? 'es' : ''}
                        </span>
                        {s.logo_path
                          ? <span className="text-xs font-medium" style={{ color: 'var(--teal)' }}>✓ Logo cadastrada</span>
                          : <span className="text-xs" style={{ color: '#d97706' }}>⚠ Sem logo</span>
                        }
                        {s.criada_por_nome && (
                          <span className="text-xs" style={{ color: 'var(--muted)' }}>· cadastrada por {s.criada_por_nome}</span>
                        )}
                      </div>
                    </div>
                    </div>

                    {/* Ações: embaixo do nome no celular, à direita no computador */}
                    <div className="flex items-center gap-2 flex-shrink-0 pl-[68px] sm:pl-0">
                      {/* Upload logo */}
                      <label className="btn-outline gap-2 text-xs cursor-pointer">
                        {uploadingLogo === s.id
                          ? <Loader2 size={13} className="animate-spin" />
                          : <Upload size={13} />}
                        {s.logo_path ? 'Trocar logo' : 'Enviar logo'}
                        <input type="file" accept=".png,.jpg,.jpeg,.webp" className="hidden"
                          onChange={e => handleUploadLogo(s.id, e.target.files[0])} />
                      </label>

                      {s.verificada === false && (
                        <button onClick={() => handleVerificar(s)} className="p-2 rounded-lg hover:bg-green-50 transition-colors"
                          title="Marcar como conferida" style={{ color: 'var(--teal)' }}>
                          <ShieldCheck size={15} />
                        </button>
                      )}

                      {/* Mesclar duplicata */}
                      <button onClick={() => setMesclarSchool(s)} className="p-2 rounded-lg hover:bg-blue-50 transition-colors"
                        title="Mesclar com outra escola (duplicata)" style={{ color: 'var(--blue)' }}>
                        <GitMerge size={15} />
                      </button>

                      {/* Editar */}
                      <button
                        onClick={() => setEditSchool(s)}
                        className="p-2 rounded-lg hover:bg-blue-50 transition-colors"
                        title="Editar escola"
                        style={{ color: 'var(--blue)' }}
                      >
                        <Pencil size={15} />
                      </button>

                      {/* Deletar */}
                      <button
                        onClick={() => setDeleteSchool(s)}
                        className="p-2 rounded-lg hover:bg-red-50 transition-colors"
                        title="Deletar escola"
                        style={{ color: '#ef4444' }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {fichaUid && <FichaUsuario uid={fichaUid} onClose={() => setFichaUid(null)} />}
      {editUser && <EditUserModal user={editUser} schools={schools} onClose={() => setEditUser(null)} onSave={fetchAll} />}
      {newSchool && <NewSchoolModal onClose={() => setNewSchool(false)} onSave={fetchAll} />}
      {editSchool && <EditSchoolModal school={editSchool} onClose={() => setEditSchool(null)} onSave={fetchAll} />}
      {mesclarSchool && <MesclarSchoolModal school={mesclarSchool} schools={schools} onClose={() => setMesclarSchool(null)} onSave={fetchAll} />}
      {deleteSchool && <DeleteSchoolModal school={deleteSchool} onClose={() => setDeleteSchool(null)} onConfirm={handleDeleteSchool} />}
    </Layout>
  )
}
