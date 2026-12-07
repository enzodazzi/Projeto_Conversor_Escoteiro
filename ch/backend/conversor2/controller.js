import { getPlanoAntigo } from '../models/PlanoAntigo.js';
import { getPlanoNovo1 } from '../models/PlanoNovo1.js';
import { adaptarMarcacoes, adaptarPlano } from './adaptador.js';
import { criarChaveAvaliacao, gerarSugestoesConversor2, ROTULOS_CONVERSOR2 } from './modelo.js';
import { listarAvaliacoes, salvarAvaliacao } from './repository.js';

const idRequisito = (especialidade, numero) => `${String(especialidade).trim().toLocaleLowerCase('pt-BR')}#${Number(numero)}`;

function adaptarPlanoComRamo(documentos) {
  return (Array.isArray(documentos) ? documentos : []).flatMap((documento) =>
    (Array.isArray(documento.requisitos) ? documento.requisitos : []).map((requisito) => ({
      idEspecialidade: documento._id != null ? String(documento._id) : undefined,
      especialidade: documento.especialidade,
      ramo: documento.ramo ?? documento.Ramo ?? '',
      numero: requisito.numero,
      descricao: requisito.descricao,
    })),
  );
}

function incluirRamo(requisitos, documentos) {
  const mapaRamos = new Map((documentos ?? []).map((documento) => [
    String(documento.especialidade ?? '').toLocaleLowerCase('pt-BR'), documento.ramo ?? documento.Ramo ?? '',
  ]));
  return requisitos.map((requisito) => ({
    ...requisito,
    ramo: mapaRamos.get(String(requisito.especialidade ?? '').toLocaleLowerCase('pt-BR')) ?? '',
  }));
}

function chaveRequisito(especialidade, numero) {
  return `${String(especialidade ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim()}#${Number(numero)}`;
}

async function analisarSelecao(body, limite) {
  if (!Array.isArray(body?.especialidades)) {
    const error = new Error('Envie "especialidades" como um array.');
    error.status = 400;
    throw error;
  }
  const [planoAntigo, planoNovo, avaliacoes] = await Promise.all([
    getPlanoAntigo(), getPlanoNovo1(), listarAvaliacoes(),
  ]);
  const adaptadas = adaptarMarcacoes(body, planoAntigo);
  if (!adaptadas.requisitosAntigosMarcados.length) {
    const error = new Error('Marque ao menos um requisito antigo válido.');
    error.status = 400;
    error.detalhes = adaptadas.rejeitadas;
    throw error;
  }
  const requisitosNovos = adaptarPlano(planoNovo);
  const relatorio = gerarSugestoesConversor2({
    requisitosAntigosMarcados: incluirRamo(adaptadas.requisitosAntigosMarcados, planoAntigo),
    requisitosNovos,
    corpusAntigo: adaptarPlano(planoAntigo),
    avaliacoes,
    limite: limite ?? requisitosNovos.length,
  });
  return { planoNovo, requisitosNovos, relatorio, adaptadas, avaliacoes };
}

function adaptarResultadoPrincipal({ requisitosNovos, relatorio, adaptadas }) {
  const porRequisito = new Map(relatorio.candidatos.map((candidato) => [
    chaveRequisito(candidato.destino.especialidade, candidato.destino.numero), candidato,
  ]));
  const linhas = requisitosNovos.map((requisito) => {
    const candidato = porRequisito.get(chaveRequisito(requisito.especialidade, requisito.numero));
    const avaliacaoNegativa = candidato?.avaliacaoSalva?.rotulo === 'nao_pertinente';
    if (candidato && !avaliacaoNegativa) {
      const evidenciasUsadas = candidato.avaliacaoSalva?.fontes?.length
        ? candidato.fontes.filter((fonte) => candidato.avaliacaoSalva.fontes.some((salva) =>
          chaveRequisito(fonte.especialidade, fonte.numero) === chaveRequisito(salva.especialidade, salva.numero)))
        : candidato.fontes.slice(0, 3);
      return {
        especialidadeNova: requisito.especialidade,
        requisitoNovo: { numero: Number(requisito.numero), descricao: requisito.descricao },
        classificacao: 'requer_atencao',
        pontuacao: { coberturaDirecional: Math.max(0, ...evidenciasUsadas.map((fonte) => fonte.coberturaDestino ?? 0)) },
        evidenciasAntigas: evidenciasUsadas.map((fonte) => ({
          especialidade: fonte.especialidade,
          requisito: Number(fonte.numero),
          descricao: fonte.descricao,
        })),
        justificativa: candidato.avaliacaoSalva
          ? `Sugestão priorizada por uma avaliação humana salva como "${candidato.avaliacaoSalva.rotulo}". Confirme se as evidências se aplicam a este jovem.`
          : 'Sugestão do Conversor 2.0 baseada na comparação dos textos. Revise as evidências antes de decidir.',
      };
    }
    return {
      especialidadeNova: requisito.especialidade,
      requisitoNovo: { numero: Number(requisito.numero), descricao: requisito.descricao },
      classificacao: 'sem_evidencia',
      pontuacao: null,
      evidenciasAntigas: [],
      justificativa: avaliacaoNegativa
        ? 'Uma avaliação humana salva marcou esta combinação como não pertinente.'
        : 'O Conversor 2.0 não encontrou evidência suficiente entre os requisitos antigos marcados.',
    };
  });

  const comSugestao = linhas.filter((linha) => linha.classificacao === 'requer_atencao');
  const gruposComSugestao = new Set(comSugestao.map((linha) => linha.especialidadeNova));
  const exibidos = linhas.filter((linha) => gruposComSugestao.has(linha.especialidadeNova));
  const especialidadesNovas = [...gruposComSugestao].sort((a, b) => a.localeCompare(b, 'pt-BR')).map((nome) => ({
    especialidadeNova: nome,
    requisitos: exibidos.filter((linha) => linha.especialidadeNova === nome)
      .sort((a, b) => a.requisitoNovo.numero - b.requisitoNovo.numero),
  }));

  return {
    versaoAlgoritmo: 'conversor-2.0-local',
    aviso: 'O Conversor 2.0 usa avaliações humanas salvas e semelhanças textuais para sugerir requisitos. As sugestões não validam nem aprovam requisitos automaticamente.',
    resumo: {
      requisitosNovosAvaliados: requisitosNovos.length,
      validavel_direto: 0,
      requer_atencao: comSugestao.length,
      sem_evidencia: linhas.length - comSugestao.length,
      semEvidenciaExibidas: exibidos.filter((linha) => linha.classificacao === 'sem_evidencia').length,
    },
    especialidadesNovas,
    avisos: adaptadas.avisos,
    rejeitadas: adaptadas.rejeitadas,
  };
}

function resumirAvaliacoes(avaliacoes) {
  const contagem = Object.fromEntries(ROTULOS_CONVERSOR2.map((label) => [label, 0]));
  for (const avaliacao of avaliacoes) if (contagem[avaliacao.rotulo] !== undefined) contagem[avaliacao.rotulo] += 1;
  return {
    total: avaliacoes.length,
    contagem,
    minimoParaTreino: 12,
    minimoPorCategoria: 2,
    modeloTreinado: avaliacoes.length >= 12 && ROTULOS_CONVERSOR2.every((label) => contagem[label] >= 2),
  };
}

export async function controllerStatusConversor2(_req, res) {
  try {
    const avaliacoes = await listarAvaliacoes();
    return res.status(200).json({ status: 'ok', avaliacoes: resumirAvaliacoes(avaliacoes) });
  } catch (error) {
    console.error('Falha ao consultar o estado do Conversor 2.0:', error.message);
    return res.status(503).json({ error: 'Não foi possível acessar as avaliações do Conversor 2.0.' });
  }
}

export async function controllerGerarSugestoesConversor2(req, res) {
  try {
    const { relatorio, adaptadas, avaliacoes } = await analisarSelecao(req.body, req.body?.limite ?? 150);
    return res.status(200).json({
      ...relatorio,
      avisos: adaptadas.avisos,
      rejeitadas: adaptadas.rejeitadas,
      avaliacoes: resumirAvaliacoes(avaliacoes),
    });
  } catch (error) {
    console.error('Falha ao gerar sugestões do Conversor 2.0:', error.message);
    return res.status(error.status ?? 500).json({ error: error.message || 'Não foi possível analisar os requisitos.', detalhes: error.detalhes });
  }
}

export async function controllerConversaoPrincipalConversor2(req, res) {
  try {
    const dados = await analisarSelecao(req.body, Number.MAX_SAFE_INTEGER);
    return res.status(200).json(adaptarResultadoPrincipal(dados));
  } catch (error) {
    console.error('Falha ao gerar o resultado principal do Conversor 2.0:', error.message);
    return res.status(error.status ?? 500).json({ error: error.message || 'Não foi possível analisar os requisitos.', detalhes: error.detalhes });
  }
}

export async function controllerSalvarAvaliacaoConversor2(req, res) {
  try {
    const { rotulo, destino: destinoBruto, fontes: fontesBrutas } = req.body ?? {};
    if (!ROTULOS_CONVERSOR2.includes(rotulo)) {
      return res.status(400).json({ error: 'Classificação inválida. Use pertinente, parcial ou nao_pertinente.' });
    }
    if (!destinoBruto?.especialidade || !Number.isInteger(Number(destinoBruto.numero))) {
      return res.status(400).json({ error: 'Requisito novo inválido.' });
    }
    if (!Array.isArray(fontesBrutas) || !fontesBrutas.length || fontesBrutas.length > 3) {
      return res.status(400).json({ error: 'Selecione entre uma e três evidências antigas.' });
    }

    const [planoAntigo, planoNovo] = await Promise.all([getPlanoAntigo(), getPlanoNovo1()]);
    const fontesValidas = adaptarPlanoComRamo(planoAntigo);
    const destinosValidos = adaptarPlanoComRamo(planoNovo);
    const destino = destinosValidos.find((item) => idRequisito(item.especialidade, item.numero) === idRequisito(destinoBruto.especialidade, destinoBruto.numero));
    if (!destino) return res.status(400).json({ error: 'O requisito novo não existe no catálogo atual.' });

    const fontes = [];
    for (const fonteBruta of fontesBrutas) {
      const fonte = fontesValidas.find((item) => idRequisito(item.especialidade, item.numero) === idRequisito(fonteBruta.especialidade, fonteBruta.numero));
      if (!fonte) return res.status(400).json({ error: 'Uma das evidências antigas não existe no catálogo atual.' });
      if (!fontes.some((item) => idRequisito(item.especialidade, item.numero) === idRequisito(fonte.especialidade, fonte.numero))) fontes.push(fonte);
    }
    const chave = criarChaveAvaliacao(fontes, destino);
    const documento = {
      chave,
      rotulo,
      fontes,
      destino,
      origem: 'tela_treinamento_conversor2',
      versaoModelo: 'conversor2-logistico-v1',
    };
    const total = await salvarAvaliacao(documento);
    const avaliacoes = await listarAvaliacoes();
    return res.status(200).json({ status: 'salva', total, avaliacoes: resumirAvaliacoes(avaliacoes) });
  } catch (error) {
    console.error('Falha ao salvar avaliação do Conversor 2.0:', error.message);
    return res.status(500).json({ error: 'Não foi possível salvar a avaliação. Confira a conexão com o MongoDB.' });
  }
}
