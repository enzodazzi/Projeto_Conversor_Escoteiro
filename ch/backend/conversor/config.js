// Parâmetros heurísticos iniciais; calibrar com casos reais do programa.
export const CONFIG = Object.freeze({
  versao: 'conversor-2.0-heuristico',
  texto: Object.freeze({ tamanhoMaximoDescricao: 4000 }),
  pesos: Object.freeze({ idf: 0.4, dispersao: 0.6 }),
  termos: Object.freeze({
    minimoGruposDispersao: 8,
    dispersaoMinimaAncora: 0.30,
    pesoMinimoAncora: 0.35,
    maxAncoras: 3,
    prefixoMinimo: 5,
    razaoPrefixoMinima: 0.7,
  }),
  forcaCasamento: Object.freeze({ exato: 1, morfologico: 0.8, familia: 0.7 }),
  evidencias: Object.freeze({ maxPorRequisito: 3, maxPorComponente: 2, ganhoMinimo: 0.10 }),
  limiares: Object.freeze({
    temaCobertoMin: 0.80,
    temaParcialMin: 0.30,
    forcaModeradaMin: 0.50,
    relevanciaReversaMin: 0.15,
  }),
  indice: Object.freeze({
    fatorAcaoParcial: 0.7,
    fatorAcaoNaoVerificavel: 0.6,
    fatorEntregaPendente: 0.75,
    fatorTangencial: 0.8,
  }),
  limitesEntrada: Object.freeze({ maxMarcados: 500, maxNovos: 20000, maxCorpusAdicional: 50000 }),
  relatorio: Object.freeze({ escopoSemEvidenciaPadrao: 'especialidades_com_sugestao' }),
});

export const AVISO_RELATORIO =
  'Relatório gerado por métricas textuais determinísticas e um léxico local, sem compreensão semântica. ' +
  'As sugestões apoiam a avaliação do chefe; não são validação nem aprovação automática. ' +
  '"Sem evidência suficiente" significa apenas que os itens antigos marcados não ofereceram suporte, ' +
  'não que o requisito nunca tenha sido realizado.';
