// Regras do logo no navegador (o backend confere de novo: extensão, 5 MB, conteúdo real e tamanho em pixels).
export const LOGO_TIPOS = ['image/png', 'image/jpeg', 'image/webp']
export const LOGO_MAX_MB = 5

export function erroLogo(arquivo) {
  if (!arquivo) return null
  if (!LOGO_TIPOS.includes(arquivo.type)) return 'Use uma imagem PNG, JPG ou WebP.'
  if (arquivo.size > LOGO_MAX_MB * 1024 * 1024) return `A imagem passa de ${LOGO_MAX_MB} MB. Reduza e tente de novo.`
  return null
}

export function urlLogo(caminho) {
  if (!caminho) return ''
  if (caminho.startsWith('http')) return caminho
  const base = import.meta.env.VITE_API_URL || ''
  return caminho.startsWith('/') ? `${base}${caminho}` : `${base}/uploads/${caminho}`
}

export const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI',
  'RJ','RN','RS','RO','RR','SC','SP','SE','TO']
