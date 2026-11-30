// Motor de comparação: análise de requisitos, estatísticas do corpus e avaliação por faceta.
import { CONFIG } from './config.js';
import {
  tokenizar, radical, STOPWORDS, GENERICAS, ENTREGAS, CONDICOES, CONTEXTO, NUMEROS,
  identificarAcao, mesmaFamilia, similarMorfologico,
} from './texto.js';

const F = CONFIG.forcaCasamento;
const r2 = (x) => Math.round(x * 100) / 100;
const pct = (x) => `${Math.round(x * 100)}%`;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------------------------------------------------------------------------
// 1) Análise de um requisito em componentes
// ---------------------------------------------------------------------------
function novoComponente() {
  return {
    acoes: [], tema: new Map(), contexto: new Map(), entregas: new Map(),
    quantidades: [], condicoes: new Set(),
  };
}
const temConteudo = (c) => c.tema.size > 0 || c.contexto.size > 0 || c.entregas.size > 0;
const vazio = (c) => !c.acoes.length && !temConteudo(c) && !c.quantidades.length && !c.condicoes.size;

export function analisarRequisito(descricao) {
  const componentes = [];
  let atual = novoComponente();
  let emContexto = false;

  for (const p of tokenizar(descricao)) {
    if (CONTEXTO.has(p)) { emContexto = true; continue; }
    if (/^\d+$/.test(p)) { atual.quantidades.push(Number(p)); continue; }
    if (NUMEROS[p] !== undefined) { atual.quantidades.push(NUMEROS[p]); continue; }
    if (STOPWORDS.has(p)) continue;

    const acao = identificarAcao(p);
    if (acao) {
      // Verbos consecutivos sem conteúdo entre eles ("planejar e aplicar X") formam um só componente.
      if (temConteudo(atual)) { componentes.push(atual); atual = novoComponente(); }
      atual.acoes.push(acao);
      emContexto = false;
      continue;
    }

    const r = radical(p);
    if (CONDICOES.has(r)) { atual.condicoes.add(r); continue; }
    if (GENERICAS.has(r)) continue;
    if (ENTREGAS.has(r)) { if (!atual.entregas.has(r)) atual.entregas.set(r, p); continue; }
    const alvo = emContexto ? atual.contexto : atual.tema;
    if (!alvo.has(r)) alvo.set(r, p);
  }
  if (!vazio(atual)) componentes.push(atual);

  const termos = new Map();
  for (const c of componentes) {
    for (const mapa of [c.tema, c.contexto, c.entregas]) {
      for (const [r, orig] of mapa) if (!termos.has(r)) termos.set(r, orig);
    }
  }
  return { componentes, termos };
}

// ---------------------------------------------------------------------------
// 2) Estatísticas do corpus: IDF por requisito + dispersão por especialidade
// ---------------------------------------------------------------------------
export function construirEstatisticas(docs) {
  const T = CONFIG.termos;
  const dfReq = new Map();
  const gruposPorTermo = new Map();
  const todosGrupos = new Set();
  let N = 0;

  for (const d of docs) {
    N += 1;
    todosGrupos.add(d.grupo);
    for (const t of d.termos.keys()) {
      dfReq.set(t, (dfReq.get(t) ?? 0) + 1);
      let g = gruposPorTermo.get(t);
      if (!g) { g = new Set(); gruposPorTermo.set(t, g); }
      g.add(d.grupo);
    }
  }
  const G = todosGrupos.size;
  const dispersaoAtiva = G >= T.minimoGruposDispersao;
  const cache = new Map();

  return {
    requisitos: N,
    grupos: G,
    dispersaoAtiva,
    info(t) {
      let i = cache.get(t);
      if (i) return i;
      const df = dfReq.get(t) ?? 0;
      const dg = gruposPorTermo.get(t)?.size ?? 0;
      const idf = N > 0 ? Math.log((N + 1) / (df + 1)) / Math.log(N + 1) : 0.5;
      const disp = dispersaoAtiva ? Math.log((G + 1) / (dg + 1)) / Math.log(G + 1) : 0.5;
      const peso = clamp(CONFIG.pesos.idf * idf + CONFIG.pesos.dispersao * disp, 0, 1);
      const dispersaoOk = disp >= T.dispersaoMinimaAncora;
      i = {
        peso,
        dispersao: disp,
        dispersaoOk,
        ancoraElegivel: dispersaoOk && (!dispersaoAtiva || peso >= T.pesoMinimoAncora),
      };
      cache.set(t, i);
      return i;
    },
  };
}

// ---------------------------------------------------------------------------
// 3) Preparação dos requisitos antigos marcados
// ---------------------------------------------------------------------------
export function prepararAntigo(item, analise, stats) {
  const termos = new Map();
  for (const [r, orig] of analise.termos) termos.set(r, { orig, info: stats.info(r) });
  const ancoras = [...termos.entries()]
    .filter(([, t]) => t.info.ancoraElegivel)
    .sort((a, b) => b[1].info.peso - a[1].info.peso)
    .slice(0, CONFIG.termos.maxAncoras)
    .map(([r, t]) => ({ r, peso: t.info.peso }));
  return {
    ref: { especialidade: item.especialidade, numero: item.numero, descricao: item.descricao, chave: item.chave },
    termos,
    acoes: analise.componentes.flatMap((c) => c.acoes),
    quantidades: analise.componentes.flatMap((c) => c.quantidades),
    condicoes: new Set(analise.componentes.flatMap((c) => [...c.condicoes])),
    ancoras,
  };
}

// ---------------------------------------------------------------------------
// 4) Casamento de termos (exato > morfológico > família)
// ---------------------------------------------------------------------------
function casarTermo(r, antigo, ctx) {
  const exato = antigo.termos.get(r);
  if (exato) return { forca: F.exato, tipo: 'exato', termoAntigo: exato.orig };
  if (/^\d/.test(r) || !ctx.stats.info(r).dispersaoOk) return null;

  let melhor = null;
  for (const [r2t, t2] of antigo.termos) {
    if (!t2.info.dispersaoOk || /^\d/.test(r2t)) continue;
    let forca = 0;
    let tipo = null;
    if (mesmaFamilia(ctx.familias, r, r2t)) { forca = F.familia; tipo = 'familia'; }
    if (similarMorfologico(r, r2t) && F.morfologico > forca) { forca = F.morfologico; tipo = 'morfologico'; }
    if (forca > 0 && (!melhor || forca > melhor.forca)) melhor = { forca, tipo, termoAntigo: t2.orig };
  }
  return melhor;
}

// Relevância reversa: as âncoras do requisito antigo aparecem no requisito novo?
function relevanciaReversa(antigo, termosNovo, ctx) {
  if (!antigo.ancoras.length) return 1;
  let total = 0;
  let achados = 0;
  for (const an of antigo.ancoras) {
    total += an.peso;
    let achou = termosNovo.has(an.r);
    if (!achou && ctx.stats.info(an.r).dispersaoOk) {
      for (const r of termosNovo.keys()) {
        if (/^\d/.test(r) || !ctx.stats.info(r).dispersaoOk) continue;
        if (mesmaFamilia(ctx.familias, an.r, r) || similarMorfologico(an.r, r)) { achou = true; break; }
      }
    }
    if (achou) achados += an.peso;
  }
  return total > 0 ? achados / total : 1;
}

const resumirComponente = (comp) => {
  const verbos = comp.acoes.length ? comp.acoes.map((a) => a.id).join(' e ') : 'ação não identificada';
  const termos = [...comp.tema.values()];
  const alvo = termos.length ? termos : [...comp.entregas.values()];
  return `${verbos}: ${alvo.join(', ') || '(sem termos)'}`;
};

const ORDEM_ACAO = ['nao_identificada', 'parcial_teorica', 'parcial_nivel', 'nao_verificavel'];
const MSG_SEM_TERMOS = 'O requisito novo não tem termos específicos suficientes para comparação automática.';
const MSG_SEM_EVIDENCIA =
  'Os requisitos antigos marcados não oferecem suporte suficiente: nenhum conceito central deste requisito foi encontrado neles.';

// ---------------------------------------------------------------------------
// 5) Avaliação de um requisito novo
// ---------------------------------------------------------------------------
export function avaliarRequisitoNovo(novo, antigos, ctx) {
  const { stats } = ctx;
  const E = CONFIG.evidencias;
  const L = CONFIG.limiares;
  const T = CONFIG.termos;
  const X = CONFIG.indice;

  const usados = new Map(); // índice do antigo -> Set(índices de componentes)
  const resultados = [];

  novo.componentes.forEach((comp, ci) => {
    const resumo = resumirComponente(comp);
    const termos = [...comp.tema.entries()].map(([r, orig]) => ({ r, orig, ...stats.info(r) }));
    const ancoras = termos
      .filter((t) => t.ancoraElegivel)
      .sort((a, b) => b.peso - a.peso)
      .slice(0, T.maxAncoras);
    if (!ancoras.length) { resultados.push({ ci, comp, resumo, estado: 'sem_ancora' }); return; }
    const pesoTotal = termos.reduce((s, t) => s + t.peso, 0) || 1e-9;

    // Candidatos: requisitos antigos que casam ao menos uma âncora (portão de âncora).
    const cands = [];
    antigos.forEach((a, idx) => {
      const matches = new Map();
      for (const t of termos) {
        const m = casarTermo(t.r, a, ctx);
        if (m) matches.set(t.r, m);
      }
      if (ancoras.some((an) => matches.has(an.r))) cands.push({ idx, a, matches });
    });

    // Seleção gulosa por ganho marginal (cada termo é contado uma única vez).
    const cobertura = new Map();
    const escolhidos = [];
    while (escolhidos.length < E.maxPorComponente) {
      const novosNoComp = escolhidos.filter((c) => !usados.has(c.idx)).length;
      let melhor = null;
      for (const c of cands) {
        if (escolhidos.includes(c)) continue;
        if (!usados.has(c.idx) && usados.size + novosNoComp >= E.maxPorRequisito) continue;
        let ganho = 0;
        let ganhaAncora = false;
        for (const t of termos) {
          const m = c.matches.get(t.r);
          if (!m) continue;
          const prev = cobertura.get(t.r)?.forca ?? 0;
          if (m.forca > prev) {
            ganho += t.peso * (m.forca - prev);
            if (ancoras.includes(t)) ganhaAncora = true;
          }
        }
        const aceita = escolhidos.length === 0 ? ganhaAncora : ganho / pesoTotal >= E.ganhoMinimo;
        if (aceita && (!melhor || ganho > melhor.ganho)) melhor = { c, ganho };
      }
      if (!melhor) break;
      escolhidos.push(melhor.c);
      for (const t of termos) {
        const m = melhor.c.matches.get(t.r);
        if (m && m.forca > (cobertura.get(t.r)?.forca ?? 0)) cobertura.set(t.r, { ...m, idx: melhor.c.idx });
      }
    }

    const coberturaTema =
      termos.reduce((s, t) => s + t.peso * (cobertura.get(t.r)?.forca ?? 0), 0) / pesoTotal;
    const ancorasCasadas = ancoras.filter((an) => cobertura.has(an.r));
    if (!escolhidos.length || !ancorasCasadas.length || coberturaTema < L.temaParcialMin) {
      resultados.push({ ci, comp, resumo, estado: 'sem_evidencia' });
      return;
    }
    escolhidos.forEach((c) => {
      if (!usados.has(c.idx)) usados.set(c.idx, new Set());
      usados.get(c.idx).add(ci);
    });

    const temaEstado =
      coberturaTema >= L.temaCobertoMin && ancorasCasadas.length === ancoras.length ? 'coberto' : 'parcial';

    // Ação
    const nivelReq = comp.acoes.length ? Math.max(...comp.acoes.map((a) => a.nivel)) : 0;
    const acoesEv = escolhidos.flatMap((c) => c.a.acoes);
    let acaoEstado;
    if (!nivelReq) acaoEstado = 'nao_identificada';
    else if (!acoesEv.length) acaoEstado = 'nao_verificavel';
    else {
      const idsReq = new Set(comp.acoes.map((a) => a.id));
      const nivelEv = Math.max(...acoesEv.map((a) => a.nivel));
      if (acoesEv.some((a) => idsReq.has(a.id)) || nivelEv >= nivelReq) acaoEstado = 'compativel';
      else if (nivelReq >= 4 && nivelEv <= 2) acaoEstado = 'parcial_teorica';
      else acaoEstado = 'parcial_nivel';
    }

    // Entrega esperada
    let entrega = { estado: 'nao_se_aplica', itens: [] };
    if (comp.entregas.size) {
      const itens = [...comp.entregas.entries()];
      const faltam = itens.filter(([r]) => !escolhidos.some((c) => casarTermo(r, c.a, ctx))).map(([, o]) => o);
      entrega = { estado: faltam.length ? 'pendente' : 'coberta', itens: itens.map(([, o]) => o), faltam };
    }

    // Contexto (só reduz confiança; nunca cria evidência)
    let contexto = { estado: 'nao_se_aplica', itens: [] };
    const ctxTermos = [...comp.contexto.entries()]
      .map(([r, orig]) => ({ r, orig, ...stats.info(r) }))
      .filter((t) => t.ancoraElegivel);
    if (ctxTermos.length) {
      const faltam = ctxTermos.filter((t) => !escolhidos.some((c) => casarTermo(t.r, c.a, ctx))).map((t) => t.orig);
      contexto = { estado: faltam.length ? 'pendente' : 'coberto', itens: ctxTermos.map((t) => t.orig), faltam };
    }

    const aspectos = [];
    for (const t of termos) {
      const m = cobertura.get(t.r);
      if (!m) continue;
      const ref = antigos[m.idx].ref;
      aspectos.push({
        termoNovo: t.orig, termoAntigo: m.termoAntigo, tipo: m.tipo, ancora: ancoras.includes(t),
        evidencia: { especialidade: ref.especialidade, numero: ref.numero },
      });
    }

    resultados.push({
      ci, comp, resumo, estado: 'com_evidencia',
      coberturaTema, temaEstado,
      naoCobertos: termos.filter((t) => !cobertura.has(t.r)).map((t) => t.orig),
      tiposAncora: ancorasCasadas.map((an) => cobertura.get(an.r).tipo),
      acao: {
        estado: acaoEstado,
        requerida: comp.acoes.map((a) => a.id),
        evidencia: [...new Set(acoesEv.map((a) => a.id))],
      },
      entrega, contexto, aspectos,
    });
  });

  const comEv = resultados.filter((r) => r.estado === 'com_evidencia');
  if (!comEv.length) {
    const todosSemAncora = resultados.every((r) => r.estado === 'sem_ancora');
    return { tipo: 'sem_evidencia', motivo: todosSemAncora ? MSG_SEM_TERMOS : MSG_SEM_EVIDENCIA };
  }

  // Evidências efetivamente usadas
  const idxsUsados = [...usados.keys()].sort((a, b) => a - b);
  const evidenciasAntigas = idxsUsados.map((idx) => {
    const a = antigos[idx];
    const rev = relevanciaReversa(a, novo.termos, ctx);
    return {
      especialidade: a.ref.especialidade,
      numero: a.ref.numero,
      descricao: a.ref.descricao,
      usadoEm: [...usados.get(idx)].map((ci) => resultados[ci].resumo),
      tangencial: rev < L.relevanciaReversaMin,
    };
  });
  const aEv = idxsUsados.map((i) => antigos[i]);

  // Quantidade e condições (só quando o requisito novo as menciona)
  const qNovo = novo.componentes.flatMap((c) => c.quantidades);
  let quantidade = { estado: 'nao_se_aplica' };
  if (qNovo.length && Math.max(...qNovo) > 0) {
    const exigida = Math.max(...qNovo);
    const qEv = aEv.flatMap((a) => a.quantidades);
    const mE = qEv.length ? Math.max(...qEv) : 0;
    quantidade = { estado: mE >= exigida ? 'coberta' : 'pendente', exigida, evidencia: mE || null };
  }
  const cNovo = new Set(novo.componentes.flatMap((c) => [...c.condicoes]));
  let condicoes = { estado: 'nao_se_aplica' };
  if (cNovo.size) {
    const cEv = new Set(aEv.flatMap((a) => [...a.condicoes]));
    const faltam = [...cNovo].filter((x) => !cEv.has(x));
    condicoes = { estado: faltam.length ? 'pendente' : 'coberta', itens: [...cNovo], faltam };
  }

  // Pendências ("confirmar") e grau
  const confirmar = [];
  for (const r of resultados) {
    if (r.estado === 'sem_evidencia') {
      confirmar.push(`Nenhum requisito antigo marcado sustenta esta parte do requisito novo: ${r.resumo}.`);
    } else if (r.estado === 'sem_ancora') {
      confirmar.push(`Esta parte não pôde ser comparada automaticamente (poucos termos específicos): ${r.resumo}.`);
    } else {
      if (r.temaEstado === 'parcial') {
        const falta = r.naoCobertos.length ? ` Sem correspondência: ${r.naoCobertos.slice(0, 5).join(', ')}.` : '';
        confirmar.push(`Cobertura parcial do assunto em "${r.resumo}" (${pct(r.coberturaTema)}).${falta}`);
      }
      const verbosReq = r.acao.requerida.join(' e ');
      if (r.acao.estado === 'nao_identificada') confirmar.push(`A ação pedida em "${r.resumo}" não foi identificada; confirme o que o requisito exige.`);
      else if (r.acao.estado === 'parcial_teorica') confirmar.push(`Os requisitos antigos indicam conhecimento ou explicação; confirme a execução prática ("${verbosReq}").`);
      else if (r.acao.estado === 'parcial_nivel') confirmar.push(`A ação pedida ("${verbosReq}") é mais exigente que a registrada nos requisitos antigos (${r.acao.evidencia.join(', ')}); confirme.`);
      else if (r.acao.estado === 'nao_verificavel') confirmar.push('O requisito antigo não indica claramente o que foi feito (ação não identificada); confirme.');
      if (r.entrega.estado === 'pendente') confirmar.push(`Confirme a produção do que o requisito novo pede: ${r.entrega.faltam.join(', ')}.`);
      if (r.contexto.estado === 'pendente') confirmar.push(`Confirme o contexto exigido: ${r.contexto.faltam.join(', ')}.`);
      if (r.tiposAncora.includes('familia')) confirmar.push('Parte da relação vem de termos aparentados (família de conceito), não de termos idênticos; confirme.');
    }
  }
  if (quantidade.estado === 'pendente') {
    confirmar.push(quantidade.evidencia
      ? `Quantidade exigida: ${quantidade.exigida}; os requisitos antigos indicam ${quantidade.evidencia}.`
      : `Quantidade exigida: ${quantidade.exigida}; os requisitos antigos não indicam quantidade.`);
  }
  if (condicoes.estado === 'pendente') confirmar.push(`Condição ou restrição do requisito novo não aparece nas evidências: ${condicoes.faltam.join(', ')}.`);
  const tangenciais = evidenciasAntigas.filter((e) => e.tangencial);
  if (tangenciais.length) confirmar.push(`O requisito antigo ${tangenciais.map((e) => `${e.especialidade} #${e.numero}`).join(', ')} trata principalmente de outros assuntos; relação tangencial.`);

  const grau = confirmar.length === 0 ? 'forte' : 'revisar';

  // Força da evidência (média da cobertura nos componentes comparáveis) e índice de ordenação
  const comparaveis = resultados.filter((r) => r.estado !== 'sem_ancora');
  const media = comparaveis.reduce((s, r) => s + (r.estado === 'com_evidencia' ? r.coberturaTema : 0), 0) / comparaveis.length;
  const forcaEvidencia = media >= L.temaCobertoMin ? 'alta' : media >= L.forcaModeradaMin ? 'moderada' : 'fraca';
  const fatorAcao = { compativel: 1, parcial_teorica: X.fatorAcaoParcial, parcial_nivel: X.fatorAcaoParcial, nao_verificavel: X.fatorAcaoNaoVerificavel, nao_identificada: X.fatorAcaoNaoVerificavel };
  let indice = comparaveis.reduce((s, r) => {
    if (r.estado !== 'com_evidencia') return s;
    return s + r.coberturaTema * fatorAcao[r.acao.estado] * (r.entrega.estado === 'pendente' ? X.fatorEntregaPendente : 1);
  }, 0) / comparaveis.length;
  if (tangenciais.length) indice *= X.fatorTangencial;

  const piorAcao = ORDEM_ACAO.find((e) => comEv.some((r) => r.acao.estado === e)) ?? 'compativel';
  const facetas = {
    tema: comEv.length === resultados.length && comEv.every((r) => r.temaEstado === 'coberto') ? 'coberto' : 'parcial',
    acao: piorAcao,
    entrega: comEv.some((r) => r.entrega.estado === 'pendente') ? 'pendente' : comEv.some((r) => r.entrega.estado === 'coberta') ? 'coberta' : 'nao_se_aplica',
    contexto: comEv.some((r) => r.contexto.estado === 'pendente') ? 'pendente' : comEv.some((r) => r.contexto.estado === 'coberto') ? 'coberto' : 'nao_se_aplica',
    quantidade: quantidade.estado,
    condicoes: condicoes.estado,
  };

  const aspectosRelacionados = comEv.flatMap((r) => r.aspectos);
  const termosCentrais = [...new Set(aspectosRelacionados.filter((a) => a.ancora).map((a) => a.termoNovo))].slice(0, 5).join(', ');
  const justificativa = grau === 'forte'
    ? `Os requisitos antigos indicados cobrem os conceitos centrais do requisito novo (${termosCentrais}), com ação compatível. É uma sugestão para o chefe considerar; a decisão é dele.`
    : `Há relação com o requisito novo em: ${termosCentrais}. A evidência é ${forcaEvidencia} e há pontos a confirmar (veja "confirmar"). Não é validação automática.`;

  return {
    tipo: 'sugestao',
    dados: {
      grau,
      rotulo: grau === 'forte' ? 'Sugestão forte (a confirmar pelo chefe)' : 'Sugestão para revisão',
      forcaEvidencia,
      coberturaTematica: r2(media),
      indiceOrdenacao: r2(indice),
      facetas,
      componentes: resultados.map((r) => ({
        resumo: r.resumo,
        estado: r.estado,
        ...(r.estado === 'com_evidencia' ? {
          coberturaTematica: r2(r.coberturaTema), tema: r.temaEstado, acao: r.acao, entrega: r.entrega, contexto: r.contexto,
        } : {}),
      })),
      evidenciasAntigas,
      aspectosRelacionados,
      confirmar,
      justificativa,
    },
  };
}