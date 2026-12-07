// Camada de adaptação entre a seleção do navegador e os documentos do MongoDB.
import { normalizar } from './modelo.js';

const CAMPOS = Object.freeze({
  id: '_id',
  especialidade: 'especialidade',
  requisitos: 'requisitos',
  numero: 'numero',
  descricao: 'descricao',
});

export function adaptarPlano(documentos, mapa = CAMPOS) {
  return (Array.isArray(documentos) ? documentos : []).flatMap((documento) =>
    (Array.isArray(documento?.[mapa.requisitos]) ? documento[mapa.requisitos] : []).map((requisito) => ({
      idEspecialidade: documento?.[mapa.id] != null ? String(documento[mapa.id]) : undefined,
      especialidade: documento?.[mapa.especialidade],
      ramo: documento?.ramo ?? documento?.Ramo ?? '',
      numero: requisito?.[mapa.numero],
      descricao: requisito?.[mapa.descricao],
    })),
  );
}

export function adaptarMarcacoes(selecao, documentosAntigos, mapa = CAMPOS) {
  const avisos = [];
  const rejeitadas = [];
  const porNome = new Map();
  for (const documento of Array.isArray(documentosAntigos) ? documentosAntigos : []) {
    const nome = normalizar(documento?.[mapa.especialidade]);
    if (!nome) continue;
    if (!porNome.has(nome)) porNome.set(nome, []);
    porNome.get(nome).push(documento);
  }

  if (!Array.isArray(selecao?.especialidades)) {
    throw new TypeError('A seleção deve conter "especialidades" como um array.');
  }

  const marcadosPorDocumento = new Map();
  for (const item of selecao.especialidades) {
    const nomeOriginal = typeof item?.nome === 'string' ? item.nome.trim() : '';
    const nomeNormalizado = normalizar(nomeOriginal);
    if (!nomeNormalizado) {
      rejeitadas.push({ nome: nomeOriginal || null, motivo: 'Nome ausente ou inválido.' });
      continue;
    }
    const documentos = porNome.get(nomeNormalizado) ?? [];
    if (!documentos.length) {
      rejeitadas.push({ nome: nomeOriginal, motivo: 'Especialidade não encontrada no plano antigo.' });
      continue;
    }
    if (documentos.length > 1) {
      rejeitadas.push({ nome: nomeOriginal, motivo: 'Nome ambíguo: há mais de uma especialidade antiga com esse nome.' });
      continue;
    }
    if (!Array.isArray(item.requisitosCumpridos)) {
      rejeitadas.push({ nome: nomeOriginal, motivo: '"requisitosCumpridos" deve ser um array de números.' });
      continue;
    }

    const documento = documentos[0];
    const requisitos = Array.isArray(documento?.[mapa.requisitos]) ? documento[mapa.requisitos] : [];
    const existentes = new Map(requisitos.map((requisito) => [Number(requisito?.[mapa.numero]), requisito]));
    const idDocumento = documento?.[mapa.id] != null ? String(documento[mapa.id]) : nomeNormalizado;
    if (!marcadosPorDocumento.has(idDocumento)) marcadosPorDocumento.set(idDocumento, { documento, numeros: new Set() });
    const marcacao = marcadosPorDocumento.get(idDocumento);

    for (const bruto of item.requisitosCumpridos) {
      const numero = typeof bruto === 'number'
        ? bruto
        : (typeof bruto === 'string' && /^\d+$/.test(bruto.trim()) ? Number(bruto.trim()) : NaN);
      if (!Number.isInteger(numero) || numero < 1 || !existentes.has(numero)) {
        avisos.push(`Requisito ${JSON.stringify(bruto)} não existe em "${nomeOriginal}"; ignorado.`);
        continue;
      }
      marcacao.numeros.add(numero);
    }
  }

  const requisitosAntigosMarcados = [];
  for (const { documento, numeros } of marcadosPorDocumento.values()) {
    const requisitos = Array.isArray(documento?.[mapa.requisitos]) ? documento[mapa.requisitos] : [];
    for (const requisito of requisitos) {
      const numero = Number(requisito?.[mapa.numero]);
      if (!numeros.has(numero)) continue;
      const descricao = requisito?.[mapa.descricao];
      if (typeof descricao !== 'string' || !descricao.trim()) {
        avisos.push(`O requisito ${numero} de "${documento[mapa.especialidade]}" não tem descrição e foi ignorado.`);
        continue;
      }
      requisitosAntigosMarcados.push({
        idEspecialidade: documento?.[mapa.id] != null ? String(documento[mapa.id]) : undefined,
        especialidade: documento?.[mapa.especialidade],
        ramo: documento?.ramo ?? documento?.Ramo ?? '',
        numero,
        descricao,
      });
    }
    if (!numeros.size) avisos.push(`"${documento[mapa.especialidade]}" não tem requisitos marcados válidos; ignorada.`);
  }

  return { requisitosAntigosMarcados, avisos, rejeitadas };
}
