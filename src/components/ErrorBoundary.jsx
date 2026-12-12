// src/components/ErrorBoundary.jsx
// Se algum componente quebrar, mostra uma tela simples com "Recarregar" em vez de deixar a página em branco.
import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { erro: null }
  }

  static getDerivedStateFromError(erro) {
    return { erro }
  }

  componentDidCatch(erro, info) {
    console.error('Erro na tela:', erro, info?.componentStack)
  }

  render() {
    if (!this.state.erro) return this.props.children
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#f8fafc' }}>
        <div style={{ maxWidth: 420, textAlign: 'center', fontFamily: 'system-ui, sans-serif', color: '#0f2a5c' }}>
          <img src="/logo_opa.png" alt="OPA" style={{ height: 48, margin: '0 auto 16px' }} />
          <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Algo deu errado nesta tela</h1>
          <p style={{ fontSize: 14, color: '#475569', marginBottom: 20 }}>
            Seus planos salvos não foram afetados. Recarregue a página para continuar.
          </p>
          <button onClick={() => window.location.reload()}
            style={{ background: '#1d4ed8', color: '#fff', border: 0, borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
            Recarregar
          </button>
        </div>
      </div>
    )
  }
}
