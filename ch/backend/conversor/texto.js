// Normalização de texto em português e compilação dos recursos do léxico.
import { CONFIG } from './config.js';
import * as LEX from './lexico.js';

export function normalizar(texto) {
  if (typeof texto !== 'string') return '';
  return texto
    .slice(0, CONFIG.texto.tamanhoMaximoDescricao)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function tokenizar(texto) {
  const normalizado = normalizar(texto);
  return normalizado ? normalizado.split(' ') : [];
}

// Radicalização simples e previsível; não é um stemmer completo.
export function radical(palavra) {
  let s = palavra;
  if (/^\d+$/.test(s)) return s;
  if (s.length > 6 && s.endsWith('mente')) s = s.slice(0, -5);
  if (s.length > 4 && s.endsWith('coes')) s = s.slice(0, -4) + 'cao';
  else if (s.length > 4 && s.endsWith('oes')) s = s.slice(0, -3) + 'ao';
  else if (s.length > 4 && s.endsWith('ais')) s = s.slice(0, -3) + 'al';
  else if (s.length > 4 && s.endsWith('eis')) s = s.slice(0, -3) + 'el';
  else if (s.length > 4 && s.endsWith('res')) s = s.slice(0, -2);
  else if (s.length > 3 && s.endsWith('ns')) s = s.slice(0, -2) + 'm';
  else if (s.length > 3 && s.endsWith('s')) s = s.slice(0, -1);
  return s;
}

export function similarMorfologico(a, b) {
  if (a === b) return true;
  if (/^\d/.test(a) || /^\d/.test(b)) return false;
  const menor = Math.min(a.length, b.length);
  if (menor < CONFIG.termos.prefixoMinimo) return false;
  let prefixo = 0;
  while (prefixo < menor && a[prefixo] === b[prefixo]) prefixo += 1;
  return prefixo >= CONFIG.termos.prefixoMinimo && prefixo / menor >= CONFIG.termos.razaoPrefixoMinima;
}

const compilarConjunto = lista => new Set(lista.map(palavra => radical(normalizar(palavra))).filter(Boolean));

export const STOPWORDS = new Set(LEX.STOPWORDS_TEXTO.split(/\s+/));
export const GENERICAS = compilarConjunto(LEX.GENERICAS_BRUTAS);
export const ENTREGAS = compilarConjunto(LEX.ENTREGAS_BRUTAS);
export const CONDICOES = compilarConjunto(LEX.CONDICOES_BRUTAS);
export const CONTEXTO = new Set(LEX.CONTEXTO_MARCADORES);
export const NUMEROS = LEX.NUMEROS_EXTENSO;

const CONJUGACOES = {
  ar: '(?:ar|e|em|ando|ado)',
  er: '(?:er|a|am|endo|ido)',
  ir: '(?:ir|a|am|indo|ido)',
};
const VERBOS = LEX.ACOES.map(acao => ({
  id: acao.id,
  nivel: acao.nivel,
  re: new RegExp(`^(?:${acao.raizes.join('|')})${CONJUGACOES[acao.grupo]}$`),
  excluir: new Set(acao.excluir ?? []),
}));

export function identificarAcao(palavra) {
  if (palavra.length < 3) return null;
  for (const verbo of VERBOS) {
    if (verbo.re.test(palavra) && !verbo.excluir.has(palavra)) {
      return { id: verbo.id, nivel: verbo.nivel };
    }
  }
  return null;
}

// Radical -> conjunto dos identificadores de famílias relacionadas.
export function compilarFamilias(listas) {
  const mapa = new Map();
  listas.forEach((familia, indice) => {
    if (!Array.isArray(familia)) return;
    for (const palavra of familia) {
      if (typeof palavra !== 'string') continue;
      const termo = radical(normalizar(palavra));
      if (!termo) continue;
      if (!mapa.has(termo)) mapa.set(termo, new Set());
      mapa.get(termo).add(indice);
    }
  });
  return mapa;
}

export function mesmaFamilia(mapa, a, b) {
  const familiasA = mapa.get(a);
  const familiasB = mapa.get(b);
  if (!familiasA || !familiasB) return false;
  for (const familia of familiasA) if (familiasB.has(familia)) return true;
  return false;
}
