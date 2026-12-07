(() => {
  const STORAGE_KEY = 'conversor-educativo-state';
  const $ = (selector, root = document) => root.querySelector(selector);
  const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const requirementId = (name, number) => `${String(name).trim().toLocaleLowerCase('pt-BR')}#${Number(number)}`;
  let savedState = {};
  try { savedState = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '{}'); } catch { savedState = {}; }
  const selected = new Map();
  const catalog = new Map();
  let candidates = [];
  let visibleCandidateCount = 80;
  const CANDIDATE_PAGE_SIZE = 50;

  function showError(message) {
    const box = $('#training-error');
    box.textContent = message;
    box.hidden = false;
  }
  function clearError() {
    const box = $('#training-error');
    box.textContent = '';
    box.hidden = true;
  }
  async function request(url, body) {
    const response = await fetch(url, body ? {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    } : undefined);
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || `Falha na solicitação (${response.status}).`);
    return payload;
  }
  function setModelStatus(summary, aviso) {
    const el = $('#model-status');
    const trained = Boolean(summary?.modeloTreinado ?? summary?.modelo?.ativo);
    const count = summary?.total ?? summary?.modelo?.totalAvaliacoes ?? 0;
    const counts = summary?.contagem ?? summary?.modelo?.contagem ?? {};
    const status = trained
      ? `Classificador treinado com ${count} avaliações (pertinentes: ${counts.pertinente ?? 0}, parciais: ${counts.parcial ?? 0}, não pertinentes: ${counts.nao_pertinente ?? 0}). Ele ordena candidatos; não valida requisitos automaticamente.`
      : `Coleta de exemplos: ${count} avaliação(ões). Para ativar o primeiro treinamento, são necessárias 12 avaliações e ao menos 2 em cada categoria (pertinente, parcial e não pertinente).`;
    el.className = `training-notice ${trained ? 'ready' : 'learning'}`;
    el.textContent = aviso ? `${status} ${aviso}` : status;
  }
  function sourceIsMarked(name, requirement, index) {
    const checkKey = `specialty:${name}:${index}`;
    const original = Boolean(savedState.selectedSpecialties?.includes(name) && savedState.checks?.[checkKey]);
    const key = requirementId(name, requirement.numero);
    return selected.get(name)?.has(key) ?? original;
  }
  function addSpecialty(name, useSavedMarks = false) {
    if (!catalog.has(name) || selected.has(name)) return;
    const doc = catalog.get(name);
    const checked = new Set();
    if (useSavedMarks) doc.requisitos.forEach((req, index) => {
      if (savedState.checks?.[`specialty:${name}:${index}`]) checked.add(requirementId(name, req.numero));
    });
    selected.set(name, checked);
  }
  function renderSources() {
    const wrapper = $('#marked-requirements');
    const cards = [...selected.entries()].map(([name]) => {
      const doc = catalog.get(name);
      const checkedCount = [...selected.get(name)].length;
      return `<section class="source-specialty">
        <div class="source-specialty-heading"><div><h3>${escapeHtml(name)}</h3><small>${checkedCount} de ${doc.requisitos.length} marcados</small></div><button type="button" data-remove-specialty="${escapeHtml(name)}">Remover</button></div>
        <div class="source-check-list">${doc.requisitos.map((req, index) => {
          const key = requirementId(name, req.numero);
          const checked = sourceIsMarked(name, req, index);
          return `<label class="source-check"><input type="checkbox" data-source-name="${escapeHtml(name)}" data-source-number="${Number(req.numero)}" ${checked ? 'checked' : ''}><span><b>Requisito ${escapeHtml(req.numero)}:</b> ${escapeHtml(req.descricao)}</span></label>`;
        }).join('')}</div>
      </section>`;
    });
    wrapper.innerHTML = cards.join('') || '<div class="training-empty">Adicione uma especialidade antiga e marque os requisitos que o jovem já realizou.</div>';
    const total = [...selected.values()].reduce((sum, reqs) => sum + reqs.size, 0);
    $('#marked-count').textContent = `${total} requisito${total === 1 ? '' : 's'} marcado${total === 1 ? '' : 's'}`;
  }
  function buildInput() {
    return { especialidades: [...selected.entries()].map(([nome, numbers]) => ({
      nome,
      requisitosCumpridos: [...numbers].map((key) => Number(key.slice(key.lastIndexOf('#') + 1))),
    })).filter((item) => item.requisitosCumpridos.length) };
  }
  function labelText(label) {
    return ({ pertinente: 'Pertinente', parcial: 'Parcial', nao_pertinente: 'Não pertinente' })[label] || '';
  }
  function renderCandidates(list) {
    const root = $('#suggestions');
    const visible = list.slice(0, visibleCandidateCount);
    $('#candidate-count').textContent = `${visible.length} de ${list.length} sugest${list.length === 1 ? 'ão' : 'ões'}`;
    if (!list.length) {
      root.innerHTML = '<div class="training-empty">Nenhum candidato foi localizado com estes requisitos. Marque mais requisitos antigos ou selecione outra especialidade.</div>';
      return;
    }
    root.innerHTML = visible.map((candidate, index) => {
      const destination = candidate.destino;
      const modelScore = candidate.pontuacoesModelo
        ? `<span class="internal-score model" title="Índice interno de ordenação, sem calibração como probabilidade">Modelo · ${candidate.scoreInterno.toFixed(2)}</span>`
        : `<span class="internal-score" title="Índice lexical inicial de ordenação, não é probabilidade">Busca inicial · ${candidate.scoreInterno.toFixed(2)}</span>`;
      const savedEvidence = new Set((candidate.avaliacaoSalva?.fontes ?? []).map((source) => requirementId(source.especialidade, source.numero)));
      const evidence = candidate.fontes.map((source, evidenceIndex) => `<label class="evidence-option">
        <input type="checkbox" data-evidence-index="${evidenceIndex}" ${savedEvidence.size
          ? (savedEvidence.has(requirementId(source.especialidade, source.numero)) ? 'checked' : '')
          : (evidenceIndex === 0 ? 'checked' : '')}>
        <span><b>${escapeHtml(source.especialidade)} · requisito ${escapeHtml(source.numero)}</b><small>${escapeHtml(source.descricao)}</small></span>
      </label>`).join('');
      const saved = candidate.rotuloSalvo;
      const pressed = (label) => saved === label ? 'aria-pressed="true"' : 'aria-pressed="false"';
      return `<article class="training-card" data-candidate-index="${index}">
        <div class="training-card-heading"><div><h3>${escapeHtml(destination.especialidade)} · requisito ${escapeHtml(destination.numero)}</h3><p>${escapeHtml(destination.descricao)}</p></div>${modelScore}</div>
        <div class="evidence-heading">Quais requisitos antigos sustentam esta sugestão?</div>
        <div class="candidate-evidence">${evidence}</div>
        <div class="rating-row"><span class="rating-label">Classifique esta combinação</span>
          <button class="rating-button" data-label="pertinente" ${pressed('pertinente')}>✓ Pertinente</button>
          <button class="rating-button" data-label="parcial" ${pressed('parcial')}>◐ Parcial</button>
          <button class="rating-button" data-label="nao_pertinente" ${pressed('nao_pertinente')}>× Não pertinente</button>
        </div>
        <p class="saved-label" ${saved ? '' : 'hidden'}>Avaliação salva: ${escapeHtml(labelText(saved))}</p>
      </article>`;
    }).join('') + (visible.length < list.length
      ? `<button type="button" class="button secondary load-more-button" id="load-more-candidates">Carregar mais ${Math.min(CANDIDATE_PAGE_SIZE, list.length - visible.length)} sugestões</button>`
      : '');
  }
  async function analyze() {
    clearError();
    const button = $('#analyze');
    button.disabled = true;
    button.textContent = 'Analisando…';
    try {
      const input = buildInput();
      if (!input.especialidades.length) throw new Error('Marque pelo menos um requisito antigo.');
      const result = await request('/api/conversor2/sugestoes', { ...input, limite: 150 });
      candidates = result.candidatos;
      visibleCandidateCount = 80;
      setModelStatus(result.avaliacoes, result.aviso);
      renderCandidates(candidates);
    } catch (error) {
      showError(error.message);
    } finally {
      button.disabled = false;
      button.innerHTML = 'Gerar sugestões <span>→</span>';
    }
  }
  async function rateCandidate(card, label) {
    const candidate = candidates[Number(card.dataset.candidateIndex)];
    const sources = [...card.querySelectorAll('[data-evidence-index]:checked')]
      .map((checkbox) => candidate.fontes[Number(checkbox.dataset.evidenceIndex)]);
    if (!sources.length) { showError('Selecione ao menos uma evidência antiga antes de classificar.'); return; }
    clearError();
    card.classList.add('saving');
    try {
      const saved = await request('/api/conversor2/avaliacoes', {
        rotulo: label,
        destino: candidate.destino,
        fontes: sources.map(({ especialidade, numero }) => ({ especialidade, numero })),
      });
      candidate.rotuloSalvo = label;
      candidate.chaveAvaliacao = undefined;
      const savedNode = card.querySelector('.saved-label');
      savedNode.textContent = `Avaliação salva: ${labelText(label)}. Gere sugestões novamente para reordenar com as novas avaliações.`;
      savedNode.hidden = false;
      card.querySelectorAll('[data-label]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.label === label)));
      setModelStatus(saved.avaliacoes);
    } catch (error) {
      showError(error.message);
    } finally {
      card.classList.remove('saving');
    }
  }

  async function init() {
    try {
      const [docs, status] = await Promise.all([request('/plano_antigo'), request('/api/conversor2/status')]);
      for (const doc of docs) catalog.set(doc.especialidade, doc);
      const select = $('#specialty-select');
      select.innerHTML = '<option value="">Selecione uma especialidade antiga</option>' + [...catalog.keys()].sort((a,b)=>a.localeCompare(b,'pt-BR'))
        .map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('');
      for (const name of savedState.selectedSpecialties ?? []) addSpecialty(name, true);
      renderSources();
      setModelStatus(status.avaliacoes);
    } catch (error) {
      showError(`Não foi possível carregar o catálogo e as avaliações. Confira o servidor e a conexão MongoDB. ${error.message}`);
      $('#marked-requirements').innerHTML = '<div class="training-empty">A tela depende da conexão com o MongoDB para carregar os planos e salvar suas avaliações.</div>';
    }
  }

  $('#add-specialty').addEventListener('click', () => {
    const name = $('#specialty-select').value;
    if (!name) return;
    addSpecialty(name);
    renderSources();
    $('#specialty-select').value = '';
  });
  $('#marked-requirements').addEventListener('change', (event) => {
    const input = event.target.closest('[data-source-name]');
    if (!input) return;
    const name = input.dataset.sourceName;
    const key = requirementId(name, input.dataset.sourceNumber);
    const reqs = selected.get(name) ?? new Set();
    if (input.checked) reqs.add(key); else reqs.delete(key);
    selected.set(name, reqs);
    renderSources();
  });
  $('#marked-requirements').addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-specialty]');
    if (!button) return;
    selected.delete(button.dataset.removeSpecialty);
    renderSources();
  });
  $('#analyze').addEventListener('click', analyze);
  $('#suggestions').addEventListener('click', (event) => {
    if (event.target.closest('#load-more-candidates')) {
      visibleCandidateCount = Math.min(candidates.length, visibleCandidateCount + CANDIDATE_PAGE_SIZE);
      renderCandidates(candidates);
      return;
    }
    const button = event.target.closest('[data-label]');
    if (!button) return;
    const card = button.closest('[data-candidate-index]');
    rateCandidate(card, button.dataset.label);
  });
  init();
})();
