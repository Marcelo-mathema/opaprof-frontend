// Busca de habilidades BNCC (relato de 12/12/2026). Executar: node --test tests/
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buscarHabilidades, situacaoDoCodigo, radical, normalizar } from '../src/lib/bnccBusca.js'

const SEXTO = [
  { codigo: 'EF06MA07', descricao: 'Compreender, comparar e ordenar frações associadas às ideias de partes de inteiros e resultado de divisão.' },
  { codigo: 'EF06MA08', descricao: 'Reconhecer que os números racionais positivos podem ser expressos nas formas fracionária e decimal.' },
  { codigo: 'EF06MA11', descricao: 'Resolver e elaborar problemas com números racionais positivos na representação decimal, envolvendo as quatro operações fundamentais e a potenciação.' },
]
const SETIMO = [
  { codigo: 'EF07MA01', descricao: 'Resolver e elaborar problemas com números naturais, envolvendo as noções de divisor e de múltiplo.' },
]
const TODAS = [...SEXTO, ...SETIMO]

test('trecho da descrição acha a habilidade mesmo sem ser a frase exata', () => {
  const r = buscarHabilidades(SEXTO, 'operações com números racionais')
  assert.deepEqual(r.map(h => h.codigo), ['EF06MA11'])
})

test('ignora acentos e aceita singular/plural', () => {
  assert.deepEqual(buscarHabilidades(SEXTO, 'operacao numeros racionais').map(h => h.codigo), ['EF06MA11'])
  assert.ok(buscarHabilidades(SEXTO, 'frações').map(h => h.codigo).includes('EF06MA07'))  // também acha "fracionária"
  assert.equal(radical('operações'), radical('operação'))
  assert.equal(normalizar('Ação'), 'acao')
})

test('busca por código ou começo do código, só na série escolhida', () => {
  assert.deepEqual(buscarHabilidades(SEXTO, 'EF06MA0').map(h => h.codigo), ['EF06MA07', 'EF06MA08'])
  assert.deepEqual(buscarHabilidades(SEXTO, 'ef06ma11').map(h => h.codigo), ['EF06MA11'])
  assert.deepEqual(buscarHabilidades(SEXTO, 'EF07MA01'), [])
})

test('código de outra série é reconhecido mas não pertence à série', () => {
  assert.equal(situacaoDoCodigo('EF06MA08', SEXTO, TODAS), 'nesta-serie')
  assert.equal(situacaoDoCodigo('ef07ma01', SEXTO, TODAS), 'outra-serie')
  assert.equal(situacaoDoCodigo('EF09MA99', SEXTO, TODAS), 'inexistente')
})

test('consultas curtas ou só com palavras de ligação não listam tudo', () => {
  assert.deepEqual(buscarHabilidades(SEXTO, 'a'), [])
  assert.deepEqual(buscarHabilidades(SEXTO, 'com de e'), [])
  assert.deepEqual(buscarHabilidades(SEXTO, 'xyzabc'), [])
})

test('reconhece códigos completos de EF e EM', async () => {
  const { codigoCompleto } = await import('../src/lib/bnccBusca.js')
  assert.ok(codigoCompleto('EF06MA11')); assert.ok(codigoCompleto('em13mat101'))
  assert.ok(!codigoCompleto('EF06MA1')); assert.ok(!codigoCompleto('EM13MAT1'))
})
