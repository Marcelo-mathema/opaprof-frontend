// src/components/AvisoUsuario.jsx
// Aviso do 1º acesso: mostra o nome de usuário gerado e pede para anotá-lo.
// Só fecha no X (sem clicar fora, sem Esc). Ao fechar, o backend guarda que foi visto (vale em qualquer aparelho).
import { useEffect, useState } from 'react'
import { X, Copy, Check, KeyRound } from 'lucide-react'
import { api, authAPI } from '../services/api'
import { useAuthStore } from '../store/authStore'

const chaveLocal = (id) => `opa_aviso_usuario_${id}`

export default function AvisoUsuario() {
  const { user, token, setAuth } = useAuthStore()
  const [info, setInfo] = useState(null)        // { username, login_google }
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    if (!user || !token || user.role === 'admin') return
    if (user.aviso_usuario_visto === true || localStorage.getItem(chaveLocal(user.id))) return
    if (user.aviso_usuario_visto === false) {
      setInfo({ username: user.username, login_google: !!user.login_google })
      return
    }
    // Logo após o login a store ainda não sabe: pergunta ao backend uma vez.
    let ativo = true
    authAPI.me().then((me) => {
      if (!ativo) return
      setAuth({ ...user, ...me }, token)
      if (!me.aviso_usuario_visto) setInfo({ username: me.username, login_google: !!me.login_google })
    }).catch(() => {})
    return () => { ativo = false }
  }, [user?.id, user?.aviso_usuario_visto, token])

  if (!info) return null

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(info.username)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch { /* navegador sem permissão: o professor anota à mão */ }
  }

  const fechar = () => {
    setInfo(null)
    localStorage.setItem(chaveLocal(user.id), '1')     // se a rede falhar, ao menos neste aparelho não volta
    setAuth({ ...user, aviso_usuario_visto: true }, token)
    api.post('/api/auth/me/aviso-usuario-visto').catch(() => {})
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true"
      aria-labelledby="aviso-usuario-titulo">
      {/* Fundo sem onClick: o aviso só fecha no X */}
      <div className="absolute inset-0 bg-black/50" />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md fade-in">
        <button onClick={fechar} aria-label="Fechar aviso"
          className="absolute right-3 top-3 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100">
          <X size={20} />
        </button>
        <div className="px-6 pt-6 pb-5">
          <div className="w-12 h-12 rounded-full flex items-center justify-center mb-4" style={{ background: 'var(--sage)' }}>
            <KeyRound size={22} style={{ color: 'var(--teal)' }} />
          </div>
          <h3 id="aviso-usuario-titulo" className="font-display text-xl mb-1" style={{ color: 'var(--navy)' }}>
            Anote seu nome de usuário
          </h3>
          <p className="text-sm mb-4" style={{ color: 'var(--muted)' }}>
            {info.login_google
              ? 'Você entra pelo botão "Entrar com Google". Guarde também o seu usuário: ele identifica a sua conta no OPA e no suporte.'
              : 'Você vai precisar dele, junto com a sua senha, para entrar no OPA.'}
          </p>
          <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: 'var(--slate)' }}>
            <p className="flex-1 font-mono font-bold text-lg break-all" style={{ color: 'var(--navy)' }}>{info.username}</p>
            <button onClick={copiar} className="btn-outline text-xs gap-1.5 py-1.5 flex-shrink-0">
              {copiado ? <Check size={13} /> : <Copy size={13} />}
              {copiado ? 'Copiado' : 'Copiar'}
            </button>
          </div>
          <p className="text-xs mt-4" style={{ color: 'var(--muted)' }}>
            Ele também fica em Configurações. Este aviso aparece só uma vez: feche no X quando tiver anotado.
          </p>
        </div>
      </div>
    </div>
  )
}
