// Mantém o formato de relatório que a tela de resultados já consome.
export function adaptarRelatorio(relatorio) {
  const grupos = new Map();
  const obterGrupo = item => {
    const id = item.idEspecialidadeNova || item.especialidadeNova;
    if (!grupos.has(id)) {
      grupos.set(id, { especialidadeNova: item.especialidadeNova, requisitos: [], semEvidencia: 0 });
    }
    return grupos.get(id);
  };

  for (const sugestao of relatorio.sugestoes) {
    obterGrupo(sugestao).requisitos.push({
      especialidadeNova: sugestao.especialidadeNova,
      requisitoNovo: sugestao.requisitoNovo,
      classificacao: sugestao.grau === 'forte' ? 'validavel_direto' : 'requer_atencao',
      pontuacao: { coberturaDirecional: sugestao.coberturaTematica },
      evidenciasAntigas: sugestao.evidenciasAntigas.map(evidencia => ({
        especialidade: evidencia.especialidade,
        requisito: evidencia.numero,
        descricao: evidencia.descricao,
      })),
      justificativa: [sugestao.rotulo, sugestao.justificativa, ...sugestao.confirmar].filter(Boolean).join(' '),
      grau: sugestao.grau,
      rotulo: sugestao.rotulo,
      confirmar: sugestao.confirmar,
    });
  }

  for (const item of relatorio.semEvidencia) {
    const grupo = obterGrupo(item);
    grupo.semEvidencia += 1;
    grupo.requisitos.push({
      especialidadeNova: item.especialidadeNova,
      requisitoNovo: item.requisitoNovo,
      classificacao: 'sem_evidencia',
      pontuacao: null,
      evidenciasAntigas: [],
      justificativa: item.motivo,
      motivos: [item.motivo],
    });
  }

  const especialidadesNovas = [...grupos.values()]
    .map(grupo => ({
      ...grupo,
      requisitos: grupo.requisitos.sort((a, b) => Number(a.requisitoNovo.numero) - Number(b.requisitoNovo.numero)),
    }))
    .sort((a, b) => a.especialidadeNova.localeCompare(b.especialidadeNova, 'pt-BR'));

  return {
    aviso: relatorio.aviso,
    versaoAlgoritmo: relatorio.versao,
    resumo: {
      requisitosNovosAvaliados: relatorio.resumo.requisitosNovosRecebidos,
      validavel_direto: relatorio.resumo.sugestoes.forte,
      requer_atencao: relatorio.resumo.sugestoes.revisar,
      sem_evidencia: relatorio.resumo.semEvidencia.total,
      semEvidenciaExibidas: relatorio.semEvidencia.length,
    },
    especialidadesNovas,
    avisos: [
      ...relatorio.avisos,
      ...relatorio.naoAvaliaveis.map(item =>
        `${item.especialidadeNova}, requisito ${item.requisitoNovo.numero}: ${item.motivo}`
      ),
    ],
    rejeitadas: relatorio.rejeitados,
  };
}
