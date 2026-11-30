// API pública do conversor: validação, orquestração e montagem do relatório com totais consistentes.
import { CONFIG, AVISO_RELATORIO } from './config.js';
import { compilarFamilias } from './texto.js';
import { FAMILIAS } from './lexico.js';
import { analisarRequisito, construirEstatisticas, prepararAntigo, avaliarRequisitoNovo } from './motor.js';

export class ErroEntrada extends Error {
  constructor(mensagem, detalhes) {
    super(mensagem);
    this.name = 'ErroEntrada';
    this.detalhes = detalhes;
  }
}

const ESCOPOS = new Set(['especialidades_com_sugestao', 'todas']);

function sanear(r) {
  if (!r || typeof r !== 'object') return { erro: 'Item não é um objeto.' };
  const esp = typeof r.especialidade === 'string' ? r.especialidade.trim() : '';
  if (!esp) return { erro: 'Campo "especialidade" ausente ou inválido.' };
  const numero = typeof r.numero === 'number'
    ? r.numero
    : (typeof r.numero === 'string' && /^\d+$/.test(r.numero.trim()) ? Number(r.numero.trim()) : NaN);
  if (!Number.isInteger(numero) || numero < 0) return { erro: 'Campo "numero" ausente ou inválido.' };
  const idBruto = (typeof r.idEspecialidade === 'string' || typeof r.idEspecialidade === 'number')
    ? String(r.idEspecialidade).trim() : '';
  const grupo = idBruto || esp;
  const descricao = typeof r.descricao === 'string' ? r.descricao.trim() : '';
  return { item: { especialidade: esp, numero, descricao, grupo, chave: `${grupo}#${numero}` } };
}

const porEspecialidadeENumero = (a, b) =>
  a.especialidadeNova.localeCompare(b.especialidadeNova, 'pt-BR') || a.requisitoNovo.numero - b.requisitoNovo.numero;

export function converterRequisitos(entrada, opcoes = {}) {
  const LIM = CONFIG.limitesEntrada;
  if (!entrada || typeof entrada !== 'object') throw new ErroEntrada('Entrada inválida.');
  const { requisitosAntigosMarcados, requisitosNovos, corpusAdicional } = entrada;
  if (!Array.isArray(requisitosAntigosMarcados) || requisitosAntigosMarcados.length === 0) {
    throw new ErroEntrada('"requisitosAntigosMarcados" deve ser um array não vazio.');
  }
  if (!Array.isArray(requisitosNovos) || requisitosNovos.length === 0) {
    throw new ErroEntrada('"requisitosNovos" deve ser um array não vazio.');
  }
  if (requisitosAntigosMarcados.length > LIM.maxMarcados) throw new ErroEntrada(`Máximo de ${LIM.maxMarcados} requisitos marcados.`);
  if (requisitosNovos.length > LIM.maxNovos) throw new ErroEntrada(`Máximo de ${LIM.maxNovos} requisitos novos.`);

  const escopo = opcoes?.escopoSemEvidencia ?? CONFIG.relatorio.escopoSemEvidenciaPadrao;
  if (!ESCOPOS.has(escopo)) throw new ErroEntrada(`"escopoSemEvidencia" inválido: use ${[...ESCOPOS].join(' ou ')}.`);

  const avisos = [];
  const rejeitados = [];

  // --- marcados (únicos que podem servir de evidência)
  const marcados = [];
  const chavesMarcados = new Set();
  requisitosAntigosMarcados.forEach((r, i) => {
    const s = sanear(r);
    if (s.erro || !s.item.descricao) {
      rejeitados.push({ origem: 'requisitosAntigosMarcados', indice: i, motivo: s.erro ?? 'Descrição ausente ou vazia.' });
      return;
    }
    if (chavesMarcados.has(s.item.chave)) {
      avisos.push(`Requisito antigo duplicado ignorado: ${s.item.especialidade} #${s.item.numero}.`);
      return;
    }
    chavesMarcados.add(s.item.chave);
    marcados.push({ ...s.item, analise: analisarRequisito(s.item.descricao) });
  });
  if (!marcados.length) throw new ErroEntrada('Nenhum requisito antigo marcado válido.', { rejeitados });

  // --- novos
  const novos = [];
  const naoAvaliaveis = [];
  const chavesNovos = new Set();
  requisitosNovos.forEach((r, i) => {
    const s = sanear(r);
    if (s.erro) { rejeitados.push({ origem: 'requisitosNovos', indice: i, motivo: s.erro }); return; }
    if (chavesNovos.has(s.item.chave)) {
      avisos.push(`Requisito novo duplicado ignorado: ${s.item.especialidade} #${s.item.numero}.`);
      return;
    }
    chavesNovos.add(s.item.chave);
    const base = {
      especialidadeNova: s.item.especialidade, idEspecialidadeNova: s.item.grupo,
      requisitoNovo: { numero: s.item.numero, descricao: s.item.descricao }, chave: s.item.chave,
    };
    if (!s.item.descricao) {
      naoAvaliaveis.push({ ...base, motivo: 'Descrição do requisito novo ausente ou vazia.' });
      return;
    }
    const analise = analisarRequisito(s.item.descricao);
    if (!analise.componentes.length) {
      naoAvaliaveis.push({ ...base, motivo: 'A descrição não contém conteúdo comparável.' });
      return;
    }
    novos.push({ ...s.item, base, analise });
  });
  const totalNovosRecebidos = novos.length + naoAvaliaveis.length;
  if (totalNovosRecebidos === 0) throw new ErroEntrada('Nenhum requisito novo válido.', { rejeitados });

  // --- estatísticas do corpus (marcados + novos + corpus adicional opcional)
  const docs = [];
  marcados.forEach((m) => docs.push({ grupo: `antigo:${m.grupo}`, termos: m.analise.termos }));
  novos.forEach((n) => docs.push({ grupo: `novo:${n.grupo}`, termos: n.analise.termos }));
  if (corpusAdicional !== undefined) {
    if (!Array.isArray(corpusAdicional)) avisos.push('"corpusAdicional" ignorado: deve ser um array.');
    else {
      const vistos = new Set(chavesMarcados);
      for (const r of corpusAdicional.slice(0, LIM.maxCorpusAdicional)) {
        const s = sanear(r);
        if (s.erro || !s.item.descricao || vistos.has(s.item.chave)) continue;
        vistos.add(s.item.chave);
        docs.push({ grupo: `antigo:${s.item.grupo}`, termos: analisarRequisito(s.item.descricao).termos });
      }
    }
  }
  const stats = construirEstatisticas(docs);
  const extras = Array.isArray(opcoes?.familiasExtras) ? opcoes.familiasExtras : [];
  const familias = compilarFamilias([...FAMILIAS, ...extras]);
  const ctx = { stats, familias };
  const antigos = marcados.map((m) => prepararAntigo(m, m.analise, stats));

  // --- avaliação
  const sugestoes = [];
  const semEv = [];
  for (const n of novos) {
    const res = avaliarRequisitoNovo(n.analise, antigos, ctx);
    if (res.tipo === 'sugestao') sugestoes.push({ ...n.base, ...res.dados });
    else semEv.push({ ...n.base, motivo: res.motivo });
  }
  sugestoes.sort(porEspecialidadeENumero);
  semEv.sort(porEspecialidadeENumero);
  naoAvaliaveis.sort(porEspecialidadeENumero);

  // --- escopo de "sem evidência"
  const gruposComSugestao = new Set(sugestoes.map((s) => s.idEspecialidadeNova));
  let listados = semEv;
  let omitidos = [];
  if (escopo === 'especialidades_com_sugestao') {
    listados = semEv.filter((s) => gruposComSugestao.has(s.idEspecialidadeNova));
    omitidos = semEv.filter((s) => !gruposComSugestao.has(s.idEspecialidadeNova));
  }

  // --- por especialidade (sempre a partir das listas finais)
  const todosItens = [...sugestoes, ...listados, ...naoAvaliaveis];
  const gruposExibidos = escopo === 'todas' ? new Set(todosItens.map((i) => i.idEspecialidadeNova)) : gruposComSugestao;
  const porEspecialidade = [...gruposExibidos].map((g) => {
    const nome = todosItens.find((i) => i.idEspecialidadeNova === g).especialidadeNova;
    const comSugestao = sugestoes.filter((s) => s.idEspecialidadeNova === g).length;
    const semE = listados.filter((s) => s.idEspecialidadeNova === g).length;
    const naoA = naoAvaliaveis.filter((s) => s.idEspecialidadeNova === g).length;
    return { especialidadeNova: nome, idEspecialidadeNova: g, totalRequisitos: comSugestao + semE + naoA, comSugestao, semEvidencia: semE, naoAvaliaveis: naoA };
  }).sort((a, b) => a.especialidadeNova.localeCompare(b.especialidadeNova, 'pt-BR'));

  const relatorio = {
    versao: CONFIG.versao,
    aviso: AVISO_RELATORIO,
    resumo: {
      legenda: {
        requisitosNovosRecebidos: 'Todos os requisitos novos recebidos e aceitos (avaliados + não avaliáveis).',
        sugestoes: 'Requisitos novos com alguma relação possível; "forte" e "revisar" indicam o grau, nenhum é aprovação.',
        semEvidencia: 'Requisitos novos sem suporte suficiente nos itens antigos marcados. "listados" aparecem em "semEvidencia"; "omitidos" ficaram de fora pelo escopo escolhido.',
        naoAvaliaveis: 'Requisitos novos que não puderam ser comparados (sem descrição ou sem conteúdo comparável).',
        porEspecialidade: 'Contagens das especialidades exibidas, calculadas a partir das listas devolvidas.',
      },
      requisitosAntigosMarcadosUsados: marcados.length,
      requisitosNovosRecebidos: totalNovosRecebidos,
      sugestoes: {
        total: sugestoes.length,
        forte: sugestoes.filter((s) => s.grau === 'forte').length,
        revisar: sugestoes.filter((s) => s.grau === 'revisar').length,
      },
      especialidadesComSugestao: gruposComSugestao.size,
      semEvidencia: { total: listados.length + omitidos.length, listados: listados.length, omitidos: omitidos.length },
      naoAvaliaveis: { total: naoAvaliaveis.length },
      escopoSemEvidencia: escopo,
      especialidadesOmitidas: new Set(omitidos.map((o) => o.idEspecialidadeNova)).size,
    },
    sugestoes,
    semEvidencia: listados,
    naoAvaliaveis,
    porEspecialidade,
    avisos,
    rejeitados,
  };

  verificarConsistencia(relatorio, totalNovosRecebidos);
  return relatorio;
}

// Confere as invariantes entre totais e listas. Lança Error se houver divergência.
export function verificarConsistencia(rel, totalEsperado) {
  const problemas = [];
  const { resumo: r } = rel;
  if (r.sugestoes.total !== rel.sugestoes.length) problemas.push('sugestoes.total difere da lista');
  if (r.sugestoes.forte + r.sugestoes.revisar !== r.sugestoes.total) problemas.push('forte + revisar difere de sugestoes.total');
  if (r.sugestoes.forte !== rel.sugestoes.filter((s) => s.grau === 'forte').length) problemas.push('contagem forte difere da lista');
  if (r.semEvidencia.listados !== rel.semEvidencia.length) problemas.push('semEvidencia.listados difere da lista');
  if (r.semEvidencia.listados + r.semEvidencia.omitidos !== r.semEvidencia.total) problemas.push('semEvidencia.total inconsistente');
  if (r.naoAvaliaveis.total !== rel.naoAvaliaveis.length) problemas.push('naoAvaliaveis.total difere da lista');
  if (r.sugestoes.total + r.semEvidencia.total + r.naoAvaliaveis.total !== r.requisitosNovosRecebidos) problemas.push('soma das categorias difere de requisitosNovosRecebidos');
  if (totalEsperado !== undefined && r.requisitosNovosRecebidos !== totalEsperado) problemas.push('requisitosNovosRecebidos difere do total processado');

  const chaves = [...rel.sugestoes, ...rel.semEvidencia, ...rel.naoAvaliaveis].map((i) => i.chave);
  if (new Set(chaves).size !== chaves.length) problemas.push('há requisito repetido entre as listas');

  for (const e of rel.porEspecialidade) {
    const cs = rel.sugestoes.filter((s) => s.idEspecialidadeNova === e.idEspecialidadeNova).length;
    const se = rel.semEvidencia.filter((s) => s.idEspecialidadeNova === e.idEspecialidadeNova).length;
    const na = rel.naoAvaliaveis.filter((s) => s.idEspecialidadeNova === e.idEspecialidadeNova).length;
    if (e.comSugestao !== cs || e.semEvidencia !== se || e.naoAvaliaveis !== na || e.totalRequisitos !== cs + se + na) {
      problemas.push(`contagem de "${e.especialidadeNova}" difere das listas`);
    }
  }
  if (problemas.length) throw new Error(`Inconsistência interna no relatório: ${problemas.join('; ')}.`);
  return true;
}