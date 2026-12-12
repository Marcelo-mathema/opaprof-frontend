// src/lib/bnccBusca.js
// Busca pura (sem React) de habilidades BNCC por código ou por trecho da descrição.
// - ignora acentos e maiúsculas;
// - busca por palavras (todas precisam aparecer, em qualquer ordem), sem exigir a frase exata;
// - tolera singular/plural ("operação" acha "operações");
// - ignora palavras curtas de ligação ("com", "de", "e"...).

const LIGACAO = new Set([
  'a', 'o', 'as', 'os', 'e', 'ou', 'de', 'do', 'da', 'dos', 'das', 'com', 'sem', 'em', 'no', 'na',
  'nos', 'nas', 'um', 'uma', 'uns', 'umas', 'para', 'por', 'pelo', 'pela', 'ao', 'aos', 'que', 'se',
])

const SUFIXOS = ['coes', 'cao', 'oes', 'aes', 'ais', 'eis', 'ns', 'es', 's', 'ao', 'a', 'o', 'e']

export function normalizar(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

// Radical simples: "operacoes" e "operacao" -> "opera"; "racionais" -> "racion"
export function radical(palavra) {
  const p = normalizar(palavra)
  if (p.length <= 4) return p
  for (const s of SUFIXOS) {
    if (p.endsWith(s) && p.length - s.length >= 4) return p.slice(0, -s.length)
  }
  return p
}

export function termosDaBusca(query) {
  return normalizar(query)
    .split(/[^a-z0-9]+/)
    .filter(t => t && !LIGACAO.has(t))
    .map(t => (/\d/.test(t) ? t : radical(t)))
}

// Começo de código BNCC: EF06MA, EF06MA1, EM13MAT1...
export const pareceCodigo = (q) => /^[A-Z]{2}\d{2}[A-Z]{2,3}\d{0,3}$/i.test(String(q || '').trim())
// Código inteiro: EF06MA11 (EF) ou EM13MAT101 (EM)
export const codigoCompleto = (q) =>
  /^(EF\d{2}[A-Z]{2}\d{2}|EI\d{2}[A-Z]{2}\d{2}|EM\d{2}[A-Z]{2}\d{2}|EM\d{2}[A-Z]{3}\d{3})$/i.test(String(q || '').trim())

// lista: [{codigo, descricao}] já filtrada pela disciplina e série escolhidas.
export function buscarHabilidades(lista, query, max = 12) {
  const q = String(query || '').trim()
  if (q.length < 2 || !Array.isArray(lista)) return []
  if (pareceCodigo(q)) {
    const cod = q.toUpperCase()
    return lista.filter(h => h.codigo.toUpperCase().startsWith(cod)).slice(0, max)
  }
  const termos = termosDaBusca(q)
  if (!termos.length) return []
  return lista
    .filter(h => {
      const alvo = normalizar(`${h.codigo} ${h.descricao}`)
      return termos.every(t => alvo.includes(t))
    })
    .slice(0, max)
}

// Situação de um código digitado por inteiro, em relação à série escolhida.
// 'nesta-serie' | 'outra-serie' | 'inexistente'
export function situacaoDoCodigo(codigo, listaDaSerie, todas) {
  const cod = String(codigo || '').trim().toUpperCase()
  if (listaDaSerie.some(h => h.codigo === cod)) return 'nesta-serie'
  if (todas.some(h => h.codigo === cod)) return 'outra-serie'
  return 'inexistente'
}
