// Adapta a seleção do frontend e os documentos MongoDB ao formato do conversor.
import { normalizar } from './texto.js';

export const MAPA_CAMPOS = Object.freeze({
  id: '_id',
  especialidade: 'especialidade',
  requisitos: 'requisitos',
  numero: 'numero',
  descricao: 'descricao',
});

export function adaptarPlano(docs, mapa = MAPA_CAMPOS) {
  const saida = [];
  for (const doc of Array.isArray(docs) ? docs : []) {
    const requisitos = doc?.[mapa.requisitos];
    if (!Array.isArray(requisitos)) continue;
    const idBruto = doc?.[mapa.id];
    for (const requisito of requisitos) {
      saida.push({
        idEspecialidade: idBruto !== undefined && idBruto !== null ? String(idBruto) : undefined,
        especialidade: doc?.[mapa.especialidade],
        numero: requisito?.[mapa.numero],
        descricao: requisito?.[mapa.descricao],
      });
    }
  }
  return saida;
}

export function adaptarMarcacoes(selecao, docsAntigos, mapa = MAPA_CAMPOS) {
  const avisos = [];
  const rejeitadas = [];
  const marcadosPorDocumento = new Map();
  const indice = new Map();

  for (const doc of Array.isArray(docsAntigos) ? docsAntigos : []) {
    const chave = normalizar(doc?.[mapa.especialidade]);
    if (!chave) continue;
    if (!indice.has(chave)) indice.set(chave, []);
    indice.get(chave).push(doc);
  }

  if (!Array.isArray(selecao?.especialidades)) {
    throw new TypeError('A seleção deve conter "especialidades" como um array.');
  }

  for (const item of selecao.especialidades) {
    const nome = typeof item?.nome === 'string' ? item.nome.trim() : '';
    const chave = normalizar(nome);
    if (!chave) {
      rejeitadas.push({ nome: nome || null, motivo: 'Nome ausente ou inválido.' });
      continue;
    }

    const documentos = indice.get(chave) ?? [];
    if (documentos.length === 0) {
      rejeitadas.push({ nome, motivo: 'Especialidade não encontrada no plano antigo.' });
      continue;
    }
    if (documentos.length > 1) {
      rejeitadas.push({ nome, motivo: 'Nome ambíguo: há mais de uma especialidade antiga com esse nome.' });
      continue;
    }
    if (!Array.isArray(item.requisitosCumpridos)) {
      rejeitadas.push({ nome, motivo: '"requisitosCumpridos" deve ser um array de números.' });
      continue;
    }

    const doc = documentos[0];
    const chaveDocumento = doc?.[mapa.id] != null ? String(doc[mapa.id]) : chave;
    const requisitos = Array.isArray(doc?.[mapa.requisitos]) ? doc[mapa.requisitos] : [];
    const existentes = new Map(requisitos.map(requisito => [Number(requisito?.[mapa.numero]), requisito]));
    if (!marcadosPorDocumento.has(chaveDocumento)) {
      marcadosPorDocumento.set(chaveDocumento, { doc, numeros: new Set() });
    }
    const marcacao = marcadosPorDocumento.get(chaveDocumento);

    for (const bruto of item.requisitosCumpridos) {
      const numero = typeof bruto === 'number'
        ? bruto
        : (typeof bruto === 'string' && /^\d+$/.test(bruto.trim()) ? Number(bruto.trim()) : NaN);
      if (!Number.isInteger(numero) || numero < 1 || !existentes.has(numero)) {
        avisos.push(`Requisito ${JSON.stringify(bruto)} não existe em "${nome}"; ignorado.`);
        continue;
      }
      marcacao.numeros.add(numero);
    }
  }

  const requisitosAntigosMarcados = [];
  for (const { doc, numeros } of marcadosPorDocumento.values()) {
    const requisitos = Array.isArray(doc?.[mapa.requisitos]) ? doc[mapa.requisitos] : [];
    for (const requisito of requisitos) {
      const numero = Number(requisito?.[mapa.numero]);
      if (!numeros.has(numero)) continue;
      if (typeof requisito?.[mapa.descricao] !== 'string' || !requisito[mapa.descricao].trim()) {
        avisos.push(`O requisito ${numero} de "${doc[mapa.especialidade]}" não tem descrição e foi ignorado.`);
        continue;
      }
      const idBruto = doc?.[mapa.id];
      requisitosAntigosMarcados.push({
        idEspecialidade: idBruto !== undefined && idBruto !== null ? String(idBruto) : undefined,
        especialidade: doc?.[mapa.especialidade],
        numero,
        descricao: requisito[mapa.descricao],
      });
    }
    if (numeros.size === 0) avisos.push(`"${doc[mapa.especialidade]}" não tem requisitos marcados válidos; ignorada.`);
  }

  return { requisitosAntigosMarcados, avisos, rejeitadas };
}
