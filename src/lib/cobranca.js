// src/lib/cobranca.js
// Assinatura pelo Asaas LIGADA (aprovada pelo professor em 13/12/2026): preços, checkout e "Minha assinatura".
// Para esconder de novo sem mexer no código: VITE_COBRANCA_ATIVA=0 no build (Vercel).
// O plano gratuito continua completo até 28/02/2027; as regras novas são decididas no backend (core/regras_plano.py).
export const COBRANCA_ATIVA = import.meta.env.VITE_COBRANCA_ATIVA !== '0'
