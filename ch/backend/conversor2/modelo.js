// Modelo supervisionado local do Conversor 2.0.
// Implementado do zero em JavaScript: TF-IDF e regressão logística softmax.
// As avaliações humanas são grupos (fontes antigas selecionadas -> requisito novo).

const STOPWORDS = new Set(`a as o os um uma uns umas de da do das dos em no na nos nas por para com sem sobre ao aos e ou que se sua seu suas seus como mais menos pelo pela pelos pelas entre sua seu suas seus`.split(/\s+/));
const ACOES = new Set(`demonstrar realizar identificar explicar conhecer descrever participar construir aplicar reconhecer planejar organizar apresentar operar preparar produzir relatar mostrar comparar pesquisar executar ensinar`.split(/\s+/));

export function normalizar(texto = '') {
  return String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g, ' ').trim();
}

function palavras(texto) {
  return normalizar(texto).split(/\s+/).filter((p) => p.length > 2 && !STOPWORDS.has(p));
}

function trigramas(texto) {
  const base = `_${normalizar(texto).replace(/\s+/g, '_')}_`;
  const itens = new Set();
  for (let i = 0; i < base.length - 2; i += 1) itens.add(base.slice(i, i + 3));
  return itens;
}

function jaccard(a, b) {
  if (!a.size && !b.size) return 0;
  let intersecao = 0;
  for (const termo of a) if (b.has(termo)) intersecao += 1;
  return intersecao / (a.size + b.size - intersecao || 1);
}

function cosseno(a, b) {
  let produto = 0;
  let normaA = 0;
  let normaB = 0;
  for (const valor of a.values()) normaA += valor * valor;
  for (const valor of b.values()) normaB += valor * valor;
  for (const [termo, valor] of a) produto += valor * (b.get(termo) ?? 0);
  return normaA && normaB ? produto / Math.sqrt(normaA * normaB) : 0;
}

function extrairNumeros(texto) {
  return new Set((String(texto).match(/\b\d+\b/g) ?? []).map(Number));
}

function nomeFeatures(nome) {
  return new Set(palavras(nome));
}

function sobreposicaoDeAcao(a, b) {
  const acoesA = new Set(palavras(a).filter((p) => ACOES.has(p)));
  const acoesB = new Set(palavras(b).filter((p) => ACOES.has(p)));
  return jaccard(acoesA, acoesB);
}

function featuresPar(origem, destino, idf) {
  const termosA = palavras(origem.descricao);
  const termosB = palavras(destino.descricao);
  const conjuntoA = new Set(termosA);
  const conjuntoB = new Set(termosB);
  const vetorA = new Map();
  const vetorB = new Map();
  for (const termo of termosA) vetorA.set(termo, (vetorA.get(termo) ?? 0) + (idf.get(termo) ?? 1));
  for (const termo of termosB) vetorB.set(termo, (vetorB.get(termo) ?? 0) + (idf.get(termo) ?? 1));
  const comuns = [...conjuntoA].filter((termo) => conjuntoB.has(termo));
  const nomeA = nomeFeatures(origem.especialidade);
  const nomeB = nomeFeatures(destino.especialidade);
  const numeroA = extrairNumeros(origem.descricao);
  const numeroB = extrairNumeros(destino.descricao);
  const numerosComuns = [...numeroA].some((n) => numeroB.has(n));
  const ramoA = normalizar(origem.ramo ?? '');
  const ramoB = normalizar(destino.ramo ?? '');
  const coberturaOrigem = conjuntoA.size ? comuns.length / conjuntoA.size : 0;
  const coberturaDestino = conjuntoB.size ? comuns.length / conjuntoB.size : 0;
  const mesmoNome = normalizar(origem.especialidade) === normalizar(destino.especialidade);
  const nomeRelacionado = jaccard(nomeA, nomeB);
  return [
    cosseno(vetorA, vetorB),
    jaccard(conjuntoA, conjuntoB),
    coberturaOrigem,
    coberturaDestino,
    jaccard(trigramas(origem.descricao), trigramas(destino.descricao)),
    mesmoNome ? 1 : 0,
    nomeRelacionado,
    ramoA && ramoB && ramoA === ramoB ? 1 : 0,
    sobreposicaoDeAcao(origem.descricao, destino.descricao),
    numerosComuns ? 1 : 0,
    Math.min(origem.descricao.length, destino.descricao.length) / Math.max(origem.descricao.length, destino.descricao.length, 1),
  ];
}

function corpusIdf(fontes, destinos) {
  const documentos = [...fontes, ...destinos];
  const freq = new Map();
  for (const doc of documentos) {
    for (const termo of new Set(palavras(doc.descricao))) freq.set(termo, (freq.get(termo) ?? 0) + 1);
  }
  return new Map([...freq].map(([termo, df]) => [termo, Math.log(1 + (documentos.length + 1) / (df + 1))]));
}

function pontuarPar(x) {
  return x[0] * 0.34
    + x[1] * 0.13
    + x[2] * 0.05
    + x[3] * 0.10
    + x[4] * 0.15
    + x[5] * 0.08
    + x[6] * 0.06
    + x[7] * 0.02
    + x[8] * 0.05
    + x[9] * 0.01
    + x[10] * 0.01;
}

function agregarFeatures(fontes, destino, idf) {
  const pares = fontes.map((origem) => {
    const x = featuresPar(origem, destino, idf);
    return { origem, x, score: pontuarPar(x) };
  }).sort((a, b) => b.score - a.score);
  const melhores = pares.slice(0, 3);
  const melhor = melhores[0]?.x ?? Array(11).fill(0);
  const segundo = melhores[1]?.x ?? Array(11).fill(0);
  const segundoScore = melhores[1]?.score ?? 0;
  const terceiroScore = melhores[2]?.score ?? 0;
  // A melhor evidência define o núcleo da comparação; evidências adicionais
  // acrescentam apoio sem reduzir a pontuação de uma boa evidência isolada.
  const scoreInicial = Math.min(1, (melhores[0]?.score ?? 0) + segundoScore * 0.04 + terceiroScore * 0.02);
  const sinalTextual = melhor[0] >= 0.025
    || melhor[1] >= 0.03
    || melhor[2] >= 0.06
    || melhor[3] >= 0.04
    || melhor[4] >= 0.10
    || melhor[5] === 1;
  return {
    // Vetor de treinamento/inferência usa as mesmas informações de melhor
    // evidência, segunda evidência e terceira evidência. Removida a contagem
    // bruta de requisitos marcados, que diferia entre treino (1-3) e busca (N).
    x: [
      melhor[0], segundo[0],
      melhor[1], segundo[1],
      melhor[2], melhor[3], melhor[4],
      melhor[5], melhor[6], melhor[7], melhor[8], melhor[9],
      scoreInicial, segundoScore, terceiroScore,
    ],
    scoreInicial,
    sinalTextual,
    evidencias: melhores.map(({ origem, x, score }) => ({
      origem,
      pontuacaoTextual: x[0],
      pontuacaoComposta: score,
      coberturaOrigem: x[2],
      coberturaDestino: x[3],
    })),
  };
}

const rotulos = ['nao_pertinente', 'parcial', 'pertinente'];
const MINIMO_AVALIACOES = 12;
const MINIMO_POR_ROTULO = 2;

function treinar(exemplos) {
  const contagem = Object.fromEntries(rotulos.map((label) => [label, exemplos.filter((e) => e.label === label).length]));
  const ativo = exemplos.length >= MINIMO_AVALIACOES && rotulos.every((label) => contagem[label] >= MINIMO_POR_ROTULO);
  if (!ativo) return { ativo: false, total: exemplos.length, contagem, minimo: MINIMO_AVALIACOES, minimoPorRotulo: MINIMO_POR_ROTULO };

  const d = exemplos[0].x.length;
  const media = Array(d).fill(0);
  const desvio = Array(d).fill(0);
  for (const ex of exemplos) for (let j = 0; j < d; j += 1) media[j] += ex.x[j] / exemplos.length;
  for (const ex of exemplos) for (let j = 0; j < d; j += 1) desvio[j] += ((ex.x[j] - media[j]) ** 2) / exemplos.length;
  for (let j = 0; j < d; j += 1) desvio[j] = Math.sqrt(desvio[j]) || 1;
  const X = exemplos.map((ex) => ex.x.map((v, j) => (v - media[j]) / desvio[j]));
  const classe = (label) => rotulos.indexOf(label);
  const W = Array.from({ length: rotulos.length }, () => Array(d).fill(0));
  const bias = Array(rotulos.length).fill(0);
  const epochs = 700;
  const rate = 0.035;
  const regularizacao = 0.03;
  const pesosPorExemplo = exemplos.map((ex) => exemplos.length / (rotulos.length * contagem[ex.label]));
  const softmax = (z) => {
    const max = Math.max(...z);
    const exps = z.map((v) => Math.exp(Math.max(-30, v - max)));
    const total = exps.reduce((s, v) => s + v, 0);
    return exps.map((v) => v / total);
  };
  for (let epoch = 0; epoch < epochs; epoch += 1) {
    const gradW = W.map((linha) => Array(linha.length).fill(0));
    const gradB = Array(rotulos.length).fill(0);
    for (let i = 0; i < exemplos.length; i += 1) {
      const z = rotulos.map((_, c) => bias[c] + X[i].reduce((s, v, j) => s + v * W[c][j], 0));
      const p = softmax(z);
      const classeReal = classe(exemplos[i].label);
      for (let c = 0; c < rotulos.length; c += 1) {
        // Balanceia as classes para que muitos exemplos de uma categoria não
        // dominem a ordenação aprendida quando o objetivo é recuperar opções.
        const erro = (p[c] - (c === classeReal ? 1 : 0)) * pesosPorExemplo[i];
        gradB[c] += erro;
        for (let j = 0; j < d; j += 1) gradW[c][j] += erro * X[i][j];
      }
    }
    for (let c = 0; c < rotulos.length; c += 1) {
      bias[c] -= rate * gradB[c] / exemplos.length;
      for (let j = 0; j < d; j += 1) W[c][j] -= rate * (gradW[c][j] / exemplos.length + regularizacao * W[c][j]);
    }
  }
  return {
    ativo: true, total: exemplos.length, contagem, minimo: MINIMO_AVALIACOES, minimoPorRotulo: MINIMO_POR_ROTULO,
    prever(x) {
      const normalizado = x.map((v, j) => (v - media[j]) / desvio[j]);
      const z = rotulos.map((_, c) => bias[c] + normalizado.reduce((s, v, j) => s + v * W[c][j], 0));
      return softmax(z).reduce((obj, p, i) => ({ ...obj, [rotulos[i]]: p }), {});
    },
  };
}

function chaveRequisito(item) {
  return `${normalizar(item?.especialidade)}#${Number(item?.numero)}`;
}

function buscarAvaliacaoCorrespondente(avaliacoes, fontesMarcadas, destino) {
  const fontesAtuais = new Set(fontesMarcadas.map(chaveRequisito));
  return avaliacoes
    .filter((avaliacao) =>
      chaveRequisito(avaliacao.destino) === chaveRequisito(destino)
      && avaliacao.fontes.every((fonte) => fontesAtuais.has(chaveRequisito(fonte))),
    )
    // Se houver avaliações para subconjuntos diferentes, usa a mais específica.
    // Em caso de empate, usa a avaliação mais recente.
    .sort((a, b) => {
      const diferencaDeEspecificidade = b.fontes.length - a.fontes.length;
      if (diferencaDeEspecificidade) return diferencaDeEspecificidade;
      return new Date(b.atualizadoEm ?? b.criadoEm ?? 0) - new Date(a.atualizadoEm ?? a.criadoEm ?? 0);
    })[0] ?? null;
}

function prioridadeDaMemoria(rotulo) {
  if (rotulo === 'pertinente') return 0;
  if (rotulo === 'parcial') return 1;
  if (rotulo === 'nao_pertinente') return 3;
  return 2;
}

export function gerarSugestoesConversor2({ requisitosAntigosMarcados, requisitosNovos, corpusAntigo = [], avaliacoes = [], limite = 80 }) {
  const fontes = Array.isArray(requisitosAntigosMarcados) ? requisitosAntigosMarcados : [];
  const destinos = Array.isArray(requisitosNovos) ? requisitosNovos : [];
  if (!fontes.length) throw new Error('Marque ao menos um requisito antigo para buscar sugestões.');
  if (!destinos.length) throw new Error('Não há requisitos do plano novo para analisar.');

  const avaliaveis = avaliacoes
    .filter((a) => rotulos.includes(a.rotulo) && Array.isArray(a.fontes) && a.fontes.length && a.destino)
    .map((a) => ({ label: a.rotulo, fontes: a.fontes, destino: a.destino, atualizadoEm: a.atualizadoEm, criadoEm: a.criadoEm }));
  const idf = corpusIdf(corpusAntigo.length ? corpusAntigo : fontes, destinos);
  const treinoRows = avaliaveis.map((a) => ({ ...agregarFeatures(a.fontes, a.destino, idf), label: a.label }));
  const modelo = treinar(treinoRows);
  const candidatos = destinos.map((destino) => {
    const agregado = agregarFeatures(fontes, destino, idf);
    const avaliacaoSalva = buscarAvaliacaoCorrespondente(avaliaveis, fontes, destino);
    const predicao = modelo.ativo ? modelo.prever(agregado.x) : null;
    const scoreInicial = agregado.scoreInicial;
    const score = predicao ? predicao.pertinente + predicao.parcial * 0.65 : scoreInicial;
    const evidencias = agregado.evidencias.map(({ origem, pontuacaoTextual, pontuacaoComposta, coberturaOrigem, coberturaDestino }) => ({
      especialidade: origem.especialidade,
      numero: Number(origem.numero),
      descricao: origem.descricao,
      pontuacaoTextual: Number(pontuacaoTextual.toFixed(4)),
      pontuacaoComposta: Number(pontuacaoComposta.toFixed(4)),
      coberturaOrigem: Number(coberturaOrigem.toFixed(4)),
      coberturaDestino: Number(coberturaDestino.toFixed(4)),
    }));
    // Mantém visíveis as evidências exatas que receberam avaliação humana,
    // mesmo quando não estão entre as três maiores pontuações lexicais.
    for (const fonteSalva of avaliacaoSalva?.fontes ?? []) {
      if (!evidencias.some((fonte) => chaveRequisito(fonte) === chaveRequisito(fonteSalva))) {
        evidencias.push({
          especialidade: fonteSalva.especialidade,
          numero: Number(fonteSalva.numero),
          descricao: fonteSalva.descricao,
          pontuacaoTextual: 0,
          pontuacaoComposta: 0,
          coberturaOrigem: 0,
          coberturaDestino: 0,
        });
      }
    }
    return {
      destino: { especialidade: destino.especialidade, numero: Number(destino.numero), descricao: destino.descricao, ramo: destino.ramo ?? '' },
      fontes: evidencias,
      avaliacaoSalva: avaliacaoSalva ? {
        rotulo: avaliacaoSalva.label,
        fontes: avaliacaoSalva.fontes.map(({ especialidade, numero }) => ({ especialidade, numero: Number(numero) })),
        atualizadoEm: avaliacaoSalva.atualizadoEm ?? avaliacaoSalva.criadoEm ?? null,
      } : null,
      rotuloSugerido: predicao
        ? Object.entries(predicao).sort((a, b) => b[1] - a[1])[0][0]
        : 'revisar',
      pontuacoesModelo: predicao,
      scoreInterno: Number(score.toFixed(4)),
      modo: modelo.ativo ? 'modelo_treinado' : 'busca_inicial',
      sinalTextual: agregado.sinalTextual,
    };
  }).filter((c) => c.avaliacaoSalva || (c.sinalTextual && (modelo.ativo || c.scoreInterno >= 0.02)))
    .sort((a, b) => prioridadeDaMemoria(a.avaliacaoSalva?.rotulo) - prioridadeDaMemoria(b.avaliacaoSalva?.rotulo)
      || b.scoreInterno - a.scoreInterno
      || a.destino.especialidade.localeCompare(b.destino.especialidade, 'pt-BR')
      || a.destino.numero - b.destino.numero)
    .slice(0, Math.max(1, Math.min(Number(limite) || 80, 20000)));

  for (const candidato of candidatos) {
    candidato.chaveAvaliacao = criarChaveAvaliacao(candidato.fontes, candidato.destino);
    const fontesCandidatas = new Set(candidato.fontes.map(chaveRequisito));
    const avaliacaoSalva = avaliaveis.find((a) =>
      chaveRequisito(a.destino) === chaveRequisito(candidato.destino)
      && a.fontes.every((f) => fontesCandidatas.has(chaveRequisito(f))),
    );
    candidato.rotuloSalvo = candidato.avaliacaoSalva?.rotulo ?? avaliacaoSalva?.label ?? null;
  }
  return {
    modelo: { ativo: modelo.ativo, totalAvaliacoes: modelo.total, contagem: modelo.contagem, minimo: modelo.minimo, minimoPorRotulo: modelo.minimoPorRotulo },
    candidatos,
    totalRequisitosNovos: destinos.length,
    totalCandidatosApresentados: candidatos.length,
    aviso: modelo.ativo
      ? 'O modelo foi treinado com as avaliações salvas. Pontuações ordenam sugestões e não representam validação automática.'
      : `Busca inicial por características textuais. O classificador será treinado após ${modelo.minimo} avaliações e pelo menos ${modelo.minimoPorRotulo} em cada categoria.`,
  };
}

export function criarChaveAvaliacao(fontes, destino) {
  const lista = [...(fontes ?? [])]
    .map((f) => `${normalizar(f.especialidade)}#${Number(f.numero)}`)
    .sort();
  const destinoKey = `${normalizar(destino?.especialidade)}#${Number(destino?.numero)}`;
  return `${lista.join('|')}=>${destinoKey}`;
}

export const ROTULOS_CONVERSOR2 = Object.freeze(['pertinente', 'parcial', 'nao_pertinente']);
