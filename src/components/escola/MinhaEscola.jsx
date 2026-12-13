// src/components/escola/MinhaEscola.jsx
// Cartão "Minha escola" em Configurações: o professor escolhe a escola na lista (busca aproximada por nome e cidade)
// ou cadastra uma nova, e envia o logo. Escolas novas ficam "aguardando conferência" até o admin verificar.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Building2, Upload, Loader2, Search, Plus, Check, ArrowLeft, MapPin } from 'lucide-react'
import { api, mensagemErro } from '../../services/api'
import { useAuthStore } from '../../store/authStore'
import { erroLogo, urlLogo, UFS } from './logo'

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } }

function LinhaEscola({ e, acao, onClick, ocupado }) {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
      <Building2 size={16} className="flex-shrink-0" style={{ color: e.tem_logo ? 'var(--teal)' : 'var(--muted)' }} />
      <div className="flex-1 min-w-0">
        <p className="text-sm break-words" style={{ color: 'var(--ink)' }}>{e.nome}</p>
        <p className="text-xs" style={{ color: 'var(--muted)' }}>
          {[e.cidade, e.uf].filter(Boolean).join('/') || 'Cidade não informada'}
          {e.tem_logo ? ' · com logo' : ''}
          {e.verificada === false ? ' · aguardando conferência' : ''}
        </p>
      </div>
      <button type="button" onClick={onClick} disabled={ocupado} className="btn-outline text-xs py-1.5 flex-shrink-0">
        {acao}
      </button>
    </div>
  )
}

function EscolherEscola({ inicial, onPronto, onCancelar }) {
  const [nome, setNome] = useState(inicial || '')
  const [cidade, setCidade] = useState('')
  const [uf, setUf] = useState('')
  const [logo, setLogo] = useState(null)
  const [resultados, setResultados] = useState([])
  const [buscando, setBuscando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [parecidas, setParecidas] = useState(null)   // sugestões devolvidas pelo backend antes de criar

  useEffect(() => {
    setParecidas(null)
    if (nome.trim().length < 3) { setResultados([]); return }
    const t = setTimeout(() => {
      setBuscando(true)
      api.get('/api/schools/search', { params: { q: nome.trim(), cidade: cidade.trim() } })
        .then(r => setResultados(r.data || []))
        .catch(() => setResultados([]))
        .finally(() => setBuscando(false))
    }, 350)
    return () => clearTimeout(t)
  }, [nome, cidade])

  const escolher = async (e) => {
    setEnviando(true)
    try {
      const r = await api.put('/api/schools/minha', { school_id: e.id })
      toast.success('Escola vinculada!')
      onPronto(r.data)
    } catch (err) {
      toast.error(mensagemErro(err, 'Não foi possível vincular a escola.'))
    } finally { setEnviando(false) }
  }

  const cadastrar = async (confirmar = false) => {
    if (nome.trim().length < 3) return toast.error('Informe o nome da escola.')
    if (cidade.trim().length < 2) return toast.error('Informe a cidade da escola.')
    const erro = erroLogo(logo)
    if (erro) return toast.error(erro)
    setEnviando(true)
    try {
      const fd = new FormData()
      fd.append('nome', nome.trim())
      fd.append('cidade', cidade.trim())
      fd.append('uf', uf)
      fd.append('confirmar_nova', confirmar ? 'true' : 'false')
      if (logo) fd.append('logo', logo)
      const r = await api.post('/api/schools', fd, multipart)
      toast.success('Escola cadastrada! O administrador vai conferir os dados.')
      onPronto(r.data)
    } catch (err) {
      const d = err?.response?.data?.detail
      if (d?.code === 'ESCOLA_EXISTE') {
        setParecidas([d.escola])
        toast('Esta escola já está cadastrada. Selecione-a abaixo.', { icon: 'ℹ️' })
      } else if (d?.code === 'ESCOLA_PARECIDA') {
        setParecidas(d.sugestoes || [])
      } else {
        toast.error(mensagemErro(err, 'Não foi possível cadastrar a escola.'))
      }
    } finally { setEnviando(false) }
  }

  const lista = parecidas || resultados
  return (
    <div className="flex flex-col gap-3">
      <div>
        <label className="label">Nome da escola</label>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }} />
          <input className="input pl-9" placeholder="Ex: E.E. Tiradentes" value={nome} autoFocus
            onChange={e => setNome(e.target.value)} maxLength={200} />
        </div>
      </div>
      <div className="grid grid-cols-[1fr_90px] gap-2">
        <div>
          <label className="label">Cidade</label>
          <input className="input" placeholder="Ex: Belo Horizonte" value={cidade}
            onChange={e => setCidade(e.target.value)} maxLength={120} />
        </div>
        <div>
          <label className="label">UF</label>
          <select className="input" value={uf} onChange={e => setUf(e.target.value)}>
            <option value="">—</option>
            {UFS.map(u => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
      </div>

      {(buscando || lista.length > 0) && (
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: parecidas ? '#f59e0b' : 'var(--border)' }}>
          <p className="px-3 py-2 text-xs font-semibold border-b"
            style={{ color: parecidas ? '#92400e' : 'var(--muted)', borderColor: 'var(--border)',
                     background: parecidas ? '#fffbeb' : 'transparent' }}>
            {buscando ? 'Buscando escolas…' : parecidas ? 'Encontramos escolas parecidas. É alguma destas?' : 'Já cadastradas no OPA. É alguma destas?'}
          </p>
          {lista.map(e => <LinhaEscola key={e.id} e={e} acao="É esta" ocupado={enviando} onClick={() => escolher(e)} />)}
        </div>
      )}

      {nome.trim().length >= 3 && !buscando && (
        <div className="rounded-xl p-3" style={{ background: 'var(--slate)' }}>
          <p className="text-xs mb-2" style={{ color: 'var(--muted)' }}>
            {lista.length ? 'Não é nenhuma delas? ' : 'Nenhuma escola parecida no OPA. '}
            Cadastre <strong style={{ color: 'var(--navy)' }}>{nome.trim()}</strong>
            {cidade.trim() ? ` em ${cidade.trim()}${uf ? '/' + uf : ''}` : ''}. O administrador confere os dados depois.
          </p>
          <label className="label">Logo da escola (opcional · PNG, JPG ou WebP até 5 MB)</label>
          <input type="file" accept=".png,.jpg,.jpeg,.webp" className="input py-2 text-sm cursor-pointer mb-2"
            onChange={e => {
              const f = e.target.files[0] || null
              const erro = erroLogo(f)
              if (erro) { toast.error(erro); e.target.value = ''; setLogo(null) } else setLogo(f)
            }} />
          <button type="button" onClick={() => cadastrar(!!parecidas)} disabled={enviando} className="btn-primary gap-2 text-sm">
            {enviando ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            {parecidas ? 'Não, é outra escola: cadastrar' : 'Cadastrar nova escola'}
          </button>
        </div>
      )}

      {onCancelar && (
        <button type="button" onClick={onCancelar} className="btn-ghost text-sm gap-2 self-start">
          <ArrowLeft size={14} /> Voltar
        </button>
      )}
    </div>
  )
}

export default function MinhaEscola() {
  const { user, token, setAuth } = useAuthStore()
  const [dados, setDados] = useState(null)
  const [trocando, setTrocando] = useState(false)
  const [enviandoLogo, setEnviandoLogo] = useState(false)
  const inputLogo = useRef(null)

  const aplicar = (d) => {
    setDados(d)
    setTrocando(false)
    if (user && token) setAuth({ ...user, escola: d.escola?.nome || d.escola_texto || '' }, token)
  }

  useEffect(() => {
    api.get('/api/schools/minha').then(r => setDados(r.data)).catch(() => setDados({ escola: null, erro: true }))
  }, [])

  const enviarLogo = async (arquivo) => {
    const erro = erroLogo(arquivo)
    if (erro) return toast.error(erro)
    setEnviandoLogo(true)
    try {
      const fd = new FormData()
      fd.append('logo', arquivo)
      const r = await api.post('/api/schools/minha/logo', fd, multipart)
      toast.success('Logo enviado!')
      setDados(r.data)
    } catch (err) {
      toast.error(mensagemErro(err, 'Não foi possível enviar o logo.'))
    } finally {
      setEnviandoLogo(false)
      if (inputLogo.current) inputLogo.current.value = ''
    }
  }

  if (!dados) {
    return <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--muted)' }}>
      <Loader2 size={14} className="animate-spin" /> Carregando…
    </div>
  }

  const e = dados.escola
  if (!e || trocando) {
    return (
      <div>
        {!e && (
          <p className="text-sm mb-4" style={{ color: 'var(--muted)' }}>
            {dados.escola_texto
              ? <>Você informou <strong>{dados.escola_texto}</strong> no cadastro. Encontre sua escola na lista ou cadastre-a para usar o logo nos PDFs.</>
              : 'Encontre sua escola na lista ou cadastre-a para usar o logo nos PDFs.'}
          </p>
        )}
        <EscolherEscola inicial={e ? '' : dados.escola_texto} onPronto={aplicar} onCancelar={e ? () => setTrocando(false) : null} />
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-start gap-4">
        <div className="w-20 h-20 rounded-xl border flex items-center justify-center flex-shrink-0 overflow-hidden bg-gray-50"
          style={{ borderColor: 'var(--border)' }}>
          {e.logo_url
            ? <img src={urlLogo(e.logo_url)} alt={`Logo de ${e.nome}`} className="w-full h-full object-contain p-1" />
            : <Building2 size={28} style={{ color: 'var(--border)' }} />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold break-words" style={{ color: 'var(--navy)' }}>{e.nome}</p>
          <p className="text-xs flex items-center gap-1 mt-0.5" style={{ color: 'var(--muted)' }}>
            <MapPin size={12} /> {[e.cidade, e.uf].filter(Boolean).join('/') || 'Cidade não informada'}
          </p>
          {e.verificada
            ? <span className="badge badge-teal text-xs mt-2 inline-flex items-center gap-1"><Check size={11} /> Conferida</span>
            : <span className="badge badge-amber text-xs mt-2 inline-block">Aguardando conferência do administrador</span>}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mt-5">
        {dados.pode_enviar_logo && (
          <label className="btn-outline text-sm py-2 gap-2 cursor-pointer">
            {enviandoLogo ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {e.tem_logo ? 'Trocar logo' : 'Enviar logo'}
            <input ref={inputLogo} type="file" accept=".png,.jpg,.jpeg,.webp" className="hidden"
              disabled={enviandoLogo} onChange={ev => enviarLogo(ev.target.files[0])} />
          </label>
        )}
        <button type="button" onClick={() => setTrocando(true)} className="btn-ghost text-sm py-2">
          Trocar de escola
        </button>
      </div>

      <p className="text-xs mt-4" style={{ color: 'var(--muted)' }}>
        {!e.tem_logo
          ? 'Envie o logo em PNG, JPG ou WebP (até 5 MB). Fundo transparente ou branco fica melhor no PDF.'
          : dados.pode_enviar_logo
            ? 'O logo aparece no cabeçalho dos PDFs dos planos.'
            : 'O logo desta escola foi conferido pelo administrador. Para trocá-lo, fale com o suporte.'}
        {!dados.logo_no_pdf && (
          <> No seu plano atual, o logo não sai no PDF. <Link to="/precos" className="underline">Conheça o plano Professor</Link>.</>
        )}
      </p>
    </div>
  )
}
