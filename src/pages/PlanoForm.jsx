// src/pages/PlanoForm.jsx
import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import {
  Sparkles, Download, Eye, Save, ChevronDown, ChevronUp,
  UserCheck, AlertCircle, Loader2, ArrowLeft, Lock, Unlock, Info
} from 'lucide-react'
import toast from 'react-hot-toast'
import { planosAPI, mensagemErro } from '../services/api'
import { useAuthStore } from '../store/authStore'
import { useBNCC } from '../hooks/useBNCC'
import PDFPreviewModal from '../components/PDFPreviewModal'
import AvisoCotaIA, { avisoDeCota } from '../components/AvisoCotaIA'
import CompetenciasSelector from '../components/forms/CompetenciasSelector'
import Layout from '../components/layout/Layout'
import BNCCSelector from '../components/forms/BNCCSelector'

const DISCIPLINAS = [
  'Matemática', 'Português', 'História', 'Geografia', 'Ciências',
  'Biologia', 'Física', 'Química', 'Arte', 'Educação Física',
  'Inglês', 'Filosofia', 'Sociologia', 'Ensino Religioso',
  'Linguagens', 'Ciências Humanas', 'Ciências da Natureza', 'Outra',
]
// Valores idênticos aos do campo "serie" no bncc_data.json.
// Qualquer divergência aqui quebra o filtro de habilidades.
// Apenas anos simples. As faixas multi-ano da BNCC (1º ao 5º, 6º ao 9º etc.)
// são incluídas automaticamente pelo filtro em useBNCC.
const SERIES = [
  '1º Ano', '2º Ano', '3º Ano', '4º Ano', '5º Ano',
  '6º Ano', '7º Ano', '8º Ano', '9º Ano',
  '1ª Série EM', '2ª Série EM', '3ª Série EM',
]
// Nomes do formulario/cadastro -> nomes da base BNCC (bncc_data.json).
// No Fundamental a base usa o COMPONENTE ("Língua Portuguesa"); no Ensino Médio usa a ÁREA
// ("Linguagens", "Ciências Humanas", "Ciências da Natureza"). Só afeta a busca BNCC:
// o plano continua salvo com o nome que o professor escolheu.
const BNCC_FUNDAMENTAL = {
  'Português': 'Língua Portuguesa', 'Inglês': 'Língua Inglesa',
  'Biologia': 'Ciências', 'Física': 'Ciências', 'Química': 'Ciências',
}
const BNCC_MEDIO = {
  'Português': 'Linguagens', 'Língua Portuguesa': 'Linguagens', 'Inglês': 'Linguagens',
  'Língua Inglesa': 'Linguagens', 'Arte': 'Linguagens', 'Educação Física': 'Linguagens',
  'Biologia': 'Ciências da Natureza', 'Física': 'Ciências da Natureza',
  'Química': 'Ciências da Natureza', 'Ciências': 'Ciências da Natureza',
  'História': 'Ciências Humanas', 'Geografia': 'Ciências Humanas',
  'Filosofia': 'Ciências Humanas', 'Sociologia': 'Ciências Humanas',
}
function disciplinaParaBNCC(disciplina, serie) {
  if (!disciplina) return ''
  const ehMedio = /\bEM\b|Médio/i.test(serie || '')
  const mapa = ehMedio ? BNCC_MEDIO : BNCC_FUNDAMENTAL
  return mapa[disciplina] || disciplina
}
const NECESSIDADES_OPTS = [
  'Deficiência Visual', 'Deficiência Auditiva', 'Deficiência Intelectual',
  'TEA (Autismo)', 'TDAH', 'Deficiência Física', 'Superdotação/AH',
  'Dislexia', 'Discalculia', 'Outra',
]

function Section({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-gray-50 transition-colors"
      >
        <span className="font-semibold text-sm" style={{ color: 'var(--navy)' }}>{title}</span>
        {open ? <ChevronUp size={16} style={{ color: 'var(--muted)' }} />
               : <ChevronDown size={16} style={{ color: 'var(--muted)' }} />}
      </button>
      {open && (
        <div className="px-6 pb-6 border-t" style={{ borderColor: 'var(--border)' }}>
          <div className="pt-5">{children}</div>
        </div>
      )}
    </div>
  )
}

function LockableTextarea({ label, fieldName, register, locked, onToggleLock }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="label mb-0">{label}</label>
        <button
          type="button"
          onClick={onToggleLock}
          className="flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors"
          style={{ color: locked ? 'var(--teal)' : 'var(--muted)', background: locked ? 'var(--sage)' : 'transparent' }}
        >
          {locked ? <Lock size={11} /> : <Unlock size={11} />}
          {locked ? 'Travado' : 'Livre'}
        </button>
      </div>
      <textarea
        className="textarea"
        disabled={locked}
        style={locked ? { background: 'var(--sage)', color: 'var(--ink)', cursor: 'default' } : {}}
        rows={5}
        {...register(fieldName)}
      />
    </div>
  )
}

// Campo somente leitura para dados do usuário
// Nome que aparece no plano e no PDF: o nome de exibição; o nome de usuário só se não houver outro.
function nomeProfessor(user) {
  return (user?.nome_completo || user?.username || '').trim()
}

function ReadonlyField({ label, value, adminOnly }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        <label className="label mb-0">{label}</label>
        {adminOnly && (
          <span className="flex items-center gap-1 text-xs px-1.5 py-0.5 rounded"
            style={{ background: '#fef3c7', color: '#92400e' }}>
            <Lock size={9} />
            Admin
          </span>
        )}
      </div>
      <div
        className="input flex items-center min-w-0"
        style={{ background: 'var(--slate)', color: value ? 'var(--ink)' : 'var(--muted)', cursor: 'default' }}
        title={value || ''}
      >
        <span className="truncate">{value || '—'}</span>
      </div>
    </div>
  )
}

export default function PlanoForm() {
  const { id } = useParams()
  const isEditing = !!id && id !== 'novo'
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const { competencias } = useBNCC()

  const [loadingIA, setLoadingIA]   = useState(false)
  const [loadingSAA, setLoadingSAA] = useState(false)
  // Cota de IA esgotada: aviso fixo perto do botão que foi usado ({ ...detalhe, kind: 'plano' | 'saa' })
  const [avisoCota, setAvisoCota] = useState(null)
  const [loadingPDF, setLoadingPDF] = useState(false)
  // Pré-visualização do PDF
  const [preview, setPreview] = useState({ open: false, url: '', filename: '' })
  const [loadingSave, setLoadingSave] = useState(false)

  const [temPAEE, setTemPAEE]     = useState(false)
  const [necessidades, setNecessidades] = useState([])
  const [recursos, setRecursos]   = useState('')
  const [outraDesc, setOutraDesc] = useState('')
  // "Outra" vira "Outra: <texto digitado>" ao salvar e ao gerar o SAA
  const necessidadesFinais = () =>
    necessidades.map(n => (n === 'Outra' ? `Outra: ${outraDesc.trim()}` : n))

  // Vira true quando a IA é usada neste plano (planejamento ou SAA); conta no cartão "Com IA"
  const [usouIA, setUsouIA] = useState(false)

  const [locked, setLocked] = useState({
    objetivos: false, desenvolvimento: false, conclusao: false
  })

  const { register, handleSubmit, setValue, getValues, reset, watch } = useForm({
    defaultValues: {
      // Dados do professor pré-preenchidos e só-leitura
      professor: nomeProfessor(user),
      disciplina: user?.disciplina || '',
      escola: user?.escola || '',
      masp: user?.masp || '',
    }
  })

  const serieAtual = watch('serie')
  // Disciplina é livre em cada plano (professor do Fundamental I dá várias disciplinas).
  // O cadastro só sugere a disciplina inicial; nome, escola e MASP continuam travados.
  const disciplinaAtual = watch('disciplina') || ''
  // Planos antigos ou cadastros podem ter um nome fora da lista: mantém como opção.
  const opcoesDisciplina = disciplinaAtual && !DISCIPLINAS.includes(disciplinaAtual)
    ? [disciplinaAtual, ...DISCIPLINAS] : DISCIPLINAS
  const disciplinaBNCC = disciplinaParaBNCC(disciplinaAtual, serieAtual)

  // Carrega plano existente ao editar
  useEffect(() => {
    if (isEditing) {
      planosAPI.get(id).then((p) => {
        reset({
          disciplina: p.disciplina || user?.disciplina || '', serie: p.serie, turma: p.turma,
          data_aula: p.data_aula, tema: p.tema, duracao: p.duracao,
          competencias: p.competencias, descricao: p.descricao,
          codigos: p.codigos, habilidades: p.habilidades,
          objetivos: p.objetivos, desenvolvimento: p.desenvolvimento,
          conclusao: p.conclusao, observacao: p.observacao,
          bibliografia: p.bibliografia, saa_text: p.saa_text || '',
          escola: user?.escola || '',
          professor: nomeProfessor(user),
          masp: user?.masp || '',
        })
        setUsouIA(!!p.usou_ia)
        if (p.inclusion_data?.paee) {
          setTemPAEE(true)
          const nec = p.inclusion_data.necessidades || []
          const outra = nec.find(n => typeof n === 'string' && n.startsWith('Outra: '))
          setNecessidades(nec.map(n => (typeof n === 'string' && n.startsWith('Outra: ') ? 'Outra' : n)))
          if (outra) setOutraDesc(outra.slice(7))
          setRecursos((p.inclusion_data.recursos || []).join(', '))
        }
      }).catch(() => toast.error('Erro ao carregar plano.'))
    }
  }, [id])

  const handleGerarIA = async () => {
    const v = getValues()
    if (!v.tema) return toast.error('Informe o Tema antes de usar a IA.')
    setLoadingIA(true); setAvisoCota(null)
    try {
      const result = await planosAPI.gerarIA({
        disciplina: v.disciplina, serie: v.serie, tema: v.tema,
        duracao: v.duracao, competencias: v.competencias,
        codigos: v.codigos, habilidades: v.habilidades,
      })
      setValue('objetivos', result.objetivos)
      setValue('desenvolvimento', result.desenvolvimento)
      setValue('conclusao', result.conclusao)
      setValue('bibliografia', result.bibliografia)
      // Sem duração informada, a IA planeja 1 aula e devolve a soma dos tempos das etapas.
      if (!(v.duracao || '').trim() && result.duracao) setValue('duracao', result.duracao)
      setUsouIA(true)
      toast.success('Planejamento gerado com IA!')
    } catch (e) {
      const cota = avisoDeCota(e)
      if (cota) setAvisoCota({ ...cota, kind: 'plano' })
      else toast.error(mensagemErro(e, 'Erro ao usar IA.'), { duration: e.response?.status === 429 ? 10000 : 4000 })
    } finally {
      setLoadingIA(false)
    }
  }

  const handleGerarSAA = async () => {
    const v = getValues()
    if (!v.tema) return toast.error('Informe o Tema antes de gerar o relatório.')
    if (necessidades.includes('Outra') && !outraDesc.trim())
      return toast.error("Descreva a necessidade em 'Outra' ou desmarque-a.")
    setLoadingSAA(true); setAvisoCota(null)
    try {
      const result = await planosAPI.gerarSAA({
        disciplina: v.disciplina, serie: v.serie, tema: v.tema,
        necessidades: necessidadesFinais(), recursos: recursos ? [recursos] : [],
        observacao: v.observacao || '',
      })
      setValue('saa_text', result.saa_text)
      setUsouIA(true)
      toast.success('Relatório de inclusão gerado!')
    } catch (e) {
      const cota = avisoDeCota(e)
      if (cota) setAvisoCota({ ...cota, kind: 'saa' })
      else toast.error(mensagemErro(e, 'Erro ao gerar relatório de inclusão.'), { duration: e.response?.status === 429 ? 10000 : 4000 })
    } finally {
      setLoadingSAA(false)
    }
  }

  const onSubmit = async (data) => {
    if (temPAEE && necessidades.includes('Outra') && !outraDesc.trim()) {
      toast.error("Descreva a necessidade em 'Outra' ou desmarque-a.")
      return
    }
    setLoadingSave(true)
    try {
      const payload = {
        ...data,
        inclusion_data: temPAEE ? {
          paee: true, necessidades: necessidadesFinais(),
          recursos: recursos ? recursos.split(',').map(s => s.trim()).filter(Boolean) : [],
          observacao: data.observacao || '',
        } : null,
        saa_text: data.saa_text || '',
        usou_ia: usouIA,
      }
      if (isEditing) {
        await planosAPI.update(id, payload)
        toast.success('Plano atualizado!')
      } else {
        const criado = await planosAPI.create(payload)
        toast.success('Plano salvo!')
        navigate(`/plano/${criado.id}`)
      }
    } catch {
      toast.error('Erro ao salvar plano.')
    } finally {
      setLoadingSave(false)
    }
  }

  const handlePDF = async () => {
    if (!isEditing) {
      toast('Salve o plano antes de gerar o PDF.', { icon: '💡' })
      return
    }
    setLoadingPDF(true)
    try {
      // Gera o PDF e abre no modal em vez de baixar direto
      const { url, filename } = await planosAPI.gerarPDFBlob({
        plano_id: parseInt(id),
        escola: getValues('escola') || user?.escola || '',
        professor_nome: nomeProfessor(user),
      })
      setPreview({ open: true, url, filename })
    } catch {
      toast.error('Erro ao gerar PDF.')
    } finally {
      setLoadingPDF(false)
    }
  }

  // Fecha o modal e libera a memória do blob
  const fecharPreview = () => {
    if (preview.url) URL.revokeObjectURL(preview.url)
    setPreview({ open: false, url: '', filename: '' })
  }

  const toggleNecessidade = (n) => {
    setNecessidades(prev =>
      prev.includes(n) ? prev.filter(x => x !== n) : [...prev, n]
    )
  }

  const isAdmin = user?.role === 'admin'

  return (
    <Layout>
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="max-w-4xl mx-auto px-4 lg:px-6 py-8">

          {/* Header */}
          <div className="flex items-center justify-between mb-8 gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => navigate('/dashboard')} className="btn-ghost p-2 rounded-lg">
                <ArrowLeft size={18} />
              </button>
              <div>
                <h1 className="font-display text-2xl" style={{ color: 'var(--navy)' }}>
                  {isEditing ? 'Editar Plano' : 'Novo Plano de Aula'}
                </h1>
                <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                  Integrado à BNCC · Geração com IA disponível
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button type="button" onClick={handleGerarIA} disabled={loadingIA}
                className="btn gap-2 text-white" style={{ background: '#6d28d9' }}>
                {loadingIA ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                {loadingIA ? 'Gerando…' : 'Gerar com IA'}
              </button>
              <button type="button" onClick={handlePDF} disabled={loadingPDF} className="btn-outline gap-2">
                {loadingPDF ? <Loader2 size={15} className="animate-spin" /> : <Eye size={15} />}
                {loadingPDF ? 'Gerando…' : 'Ver PDF'}
              </button>
              <button type="submit" disabled={loadingSave} className="btn-primary gap-2">
                {loadingSave ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                Salvar
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-4">

            {avisoCota?.kind === 'plano' && (
              <AvisoCotaIA aviso={avisoCota} onFechar={() => setAvisoCota(null)} />
            )}

            {/* 1. Identificação */}
            <Section title="1. Identificação">

              {/* Aviso campos bloqueados */}
              <div className="flex items-start gap-2 p-3 rounded-lg mb-5 text-xs"
                style={{ background: '#fef3c7', border: '1px solid #fde68a', color: '#92400e' }}>
                <Info size={14} className="flex-shrink-0 mt-0.5" />
                <span>
                  Os campos <strong>Professor, Escola e MASP</strong> são preenchidos automaticamente
                  com os dados do seu cadastro. {isAdmin
                    ? 'Como administrador, você pode editar esses campos.'
                    : 'Para alterá-los, entre em contato com o administrador.'}
                  {!isAdmin && (!user?.escola || !user?.masp) && (
                    <> <strong>Seu cadastro ainda está sem {!user?.escola && !user?.masp ? 'escola e MASP' : !user?.escola ? 'escola' : 'MASP'}.</strong> Você pode
                    criar e salvar planos normalmente, mas esses campos vão sair em branco no PDF até o administrador completar seu cadastro.</>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                {/* Campos somente-leitura (dados do cadastro) */}
                {isAdmin ? (
                  <>
                    <div>
                      <label className="label">Escola</label>
                      <input className="input" {...register('escola')} />
                    </div>
                    <div>
                      <label className="label">Professor(a)</label>
                      <input className="input" {...register('professor')} />
                    </div>
                    <div>
                      <label className="label">MASP / Matrícula</label>
                      <input className="input" {...register('masp')} />
                    </div>
                  </>
                ) : (
                  <>
                    <ReadonlyField label="Escola"          value={user?.escola}      adminOnly />
                    <ReadonlyField label="Professor(a)"    value={nomeProfessor(user)} adminOnly />
                    <ReadonlyField label="MASP / Matrícula" value={user?.masp}       adminOnly />
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                {/* Disciplina — editável por todos, em cada plano */}
                <div>
                  <label className="label">Disciplina</label>
                  <select className="select" {...register('disciplina')}>
                    <option value="">Selecione…</option>
                    {opcoesDisciplina.map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>

                {/* Série — editável por todos */}
                <div>
                  <label className="label">Série / Ano</label>
                  <select className="select" {...register('serie')}>
                    <option value="">Selecione…</option>
                    {SERIES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>

                <div>
                  <label className="label">Turma</label>
                  <input className="input" placeholder="Ex: A, B, 301…" {...register('turma')} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="label">Data da Aula</label>
                  <input className="input" type="date" {...register('data_aula')} />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Tema / Conteúdo</label>
                  <input className="input" placeholder="Ex: Frações e operações com frações" {...register('tema')} />
                </div>
              </div>

              <div className="mt-4">
                <label className="label">Duração</label>
                <input className="input" placeholder="Ex: 50 minutos / 2 aulas de 50 min" {...register('duracao')} />
              </div>
            </Section>

            {/* 2. BNCC */}
            <Section title="2. BNCC — Competências e Habilidades">

              {/* Competências — selecionadas manualmente pelo professor */}
              <div className="mb-5">
                <div className="flex items-center gap-2 mb-2">
                  <label className="label mb-0">Competências específicas</label>
                </div>
                <CompetenciasSelector
                  disciplina={disciplinaBNCC}
                  serie={serieAtual}
                  competencias={competencias}
                  value={getValues('competencias')}
                  onChange={(texto) => setValue('competencias', texto)}
                />
                {/* Campo oculto que carrega o texto para o formulário */}
                <input type="hidden" {...register('competencias')} />
              </div>

              {/* Seletor BNCC */}
              <BNCCSelector
                disciplina={disciplinaBNCC}
                serie={serieAtual}
                initialCodigos={isEditing ? getValues('codigos') : ''}
                onChange={({ codigos, habilidades }) => {
                  setValue('codigos', codigos)
                  setValue('habilidades', habilidades)
                }}
              />

              <div className="mt-4">
                <label className="label">Descrição complementar</label>
                <textarea className="textarea" rows={2}
                  placeholder="Informações adicionais sobre o conteúdo…"
                  {...register('descricao')} />
              </div>
            </Section>

            {/* 3. Planejamento */}
            <Section title="3. Planejamento da Aula">
              <div className="flex items-start gap-3 p-3 rounded-lg mb-5"
                style={{ background: '#f5f3ff', border: '1px solid #ddd6fe' }}>
                <Sparkles size={16} style={{ color: '#7c3aed', marginTop: 2, flexShrink: 0 }} />
                <p className="text-xs leading-relaxed" style={{ color: '#5b21b6' }}>
                  Use o botão <strong>"Gerar com IA"</strong> no topo para preencher automaticamente
                  os campos abaixo com base no tema e nas habilidades da BNCC selecionadas.
                </p>
              </div>
              <div className="flex flex-col gap-4">
                <LockableTextarea label="Objetivos" fieldName="objetivos" register={register}
                  locked={locked.objetivos} onToggleLock={() => setLocked(l => ({ ...l, objetivos: !l.objetivos }))} />
                <LockableTextarea label="Desenvolvimento" fieldName="desenvolvimento" register={register}
                  locked={locked.desenvolvimento} onToggleLock={() => setLocked(l => ({ ...l, desenvolvimento: !l.desenvolvimento }))} />
                <LockableTextarea label="Conclusão" fieldName="conclusao" register={register}
                  locked={locked.conclusao} onToggleLock={() => setLocked(l => ({ ...l, conclusao: !l.conclusao }))} />
                <div>
                  <label className="label">Observações</label>
                  <textarea className="textarea" rows={3} {...register('observacao')} />
                </div>
                <div>
                  <label className="label">Bibliografia</label>
                  <textarea className="textarea" rows={3} {...register('bibliografia')} />
                  <p className="text-xs text-amber-700 mt-1">
                    Referências sugeridas pela IA podem conter erros. Confira autor, título e editora antes de imprimir.
                  </p>
                </div>
              </div>
            </Section>

            {/* 4. Inclusão / AEE */}
            <Section title="4. Inclusão, AEE e Superdotação" defaultOpen={false}>
              <div className="flex items-center gap-3 mb-5">
                <button
                  type="button"
                  onClick={() => setTemPAEE(!temPAEE)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 text-sm font-semibold transition-all`}
                  style={temPAEE
                    ? { background: 'var(--teal)', borderColor: 'var(--teal)', color: 'white' }
                    : { background: 'white', borderColor: 'var(--border)', color: 'var(--muted)' }}
                >
                  <UserCheck size={16} />
                  {temPAEE ? 'Turma com alunos PAEE/Superdotação' : 'Há alunos com necessidades na turma?'}
                </button>
              </div>

              {temPAEE && (
                <div className="fade-in">
                  <div className="p-4 rounded-lg mb-5"
                    style={{ background: 'var(--sage)', border: '1px solid #a7f3d0' }}>
                    <div className="flex items-start gap-2">
                      <AlertCircle size={14} style={{ color: 'var(--teal)', marginTop: 2, flexShrink: 0 }} />
                      <p className="text-xs" style={{ color: 'var(--teal)' }}>
                        Selecione as necessidades e clique em <strong>"Gerar Relatório SAA"</strong> para que a IA
                        produza sugestões de atividades adaptadas.
                      </p>
                    </div>
                  </div>
                  <label className="label">Necessidades / Perfil</label>
                  <div className="flex flex-wrap gap-2 mb-5">
                    {NECESSIDADES_OPTS.map(n => (
                      <button key={n} type="button" onClick={() => toggleNecessidade(n)}
                        className="px-3 py-1.5 rounded-full text-xs font-medium border transition-all"
                        style={necessidades.includes(n)
                          ? { background: 'var(--teal)', borderColor: 'var(--teal)', color: 'white' }
                          : { background: 'white', borderColor: 'var(--border)', color: 'var(--muted)' }}>
                        {n}
                      </button>
                    ))}
                  </div>
                  <div className="mb-4">
                    {necessidades.includes('Outra') && (
                      <div className="mb-4 fade-in">
                        <label className="label">Descreva a necessidade (Outra) <span className="text-red-400">*</span></label>
                        <input className="input" maxLength={120}
                          placeholder="Ex: transtorno de processamento auditivo, baixa visão…"
                          value={outraDesc} onChange={e => setOutraDesc(e.target.value)} />
                        <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                          Essa descrição será usada pela IA e aparecerá no relatório.
                        </p>
                      </div>
                    )}
                    <label className="label">Recursos / Apoios disponíveis</label>
                    <input className="input"
                      placeholder="Ex: sala de recursos, intérprete de Libras…"
                      value={recursos} onChange={e => setRecursos(e.target.value)} />
                  </div>
                  <button type="button" onClick={handleGerarSAA}
                    disabled={loadingSAA || necessidades.length === 0}
                    className="btn-teal gap-2 mb-5">
                    {loadingSAA ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                    {loadingSAA ? 'Gerando relatório…' : 'Gerar Relatório SAA com IA'}
                  </button>
                  {avisoCota?.kind === 'saa' && (
                    <div className="mb-5">
                      <AvisoCotaIA aviso={avisoCota} onFechar={() => setAvisoCota(null)} />
                    </div>
                  )}
                  {watch('saa_text') && (
                    <div>
                      <label className="label">Sugestão de Atividade Adaptada (SAA)</label>
                      <p className="text-xs mb-2" style={{ color: 'var(--muted)' }}>
                        Este texto é protegido e será incluído no PDF do plano. Para ajustá-lo, use o campo
                        Observações e gere novamente.
                      </p>
                      <textarea
                        className="textarea"
                        rows={8}
                        readOnly
                        spellCheck={false}
                        onCopy={(e) => e.preventDefault()}
                        onCut={(e) => e.preventDefault()}
                        onContextMenu={(e) => e.preventDefault()}
                        onDragStart={(e) => e.preventDefault()}
                        style={{ userSelect: 'none', WebkitUserSelect: 'none', cursor: 'default', background: 'var(--sage)' }}
                        {...register('saa_text')}
                      />
                    </div>
                  )}
                </div>
              )}
            </Section>
          </div>

          {/* Footer */}
          <div className="flex flex-wrap justify-end gap-3 mt-6 pt-6 border-t" style={{ borderColor: 'var(--border)' }}>
            <button type="button" onClick={() => navigate('/dashboard')} className="btn-ghost">
              Cancelar
            </button>
            <button type="button" onClick={handlePDF} disabled={loadingPDF} className="btn-outline gap-2">
              {loadingPDF ? <Loader2 size={15} className="animate-spin" /> : <Eye size={15} />}
              {loadingPDF ? 'Gerando…' : 'Ver PDF'}
            </button>
            <button type="submit" disabled={loadingSave} className="btn-primary gap-2 px-8">
              {loadingSave ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              {isEditing ? 'Salvar alterações' : 'Salvar plano'}
            </button>
          </div>
        </div>
      </form>
    
      {/* Modal de pré-visualização do PDF */}
      <PDFPreviewModal
        open={preview.open}
        url={preview.url}
        filename={preview.filename}
        onClose={fecharPreview}
      />
    </Layout>
  )
}