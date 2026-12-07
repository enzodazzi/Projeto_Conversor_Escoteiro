window.ConverterPages = window.ConverterPages || {};
window.ConverterPages.resultado = ctx => {
  const { escapeHtml, state } = ctx;
  document.querySelector("#download-pdf")?.addEventListener("click", () => window.print());
  const report = ctx.getConversionReport();
  document.querySelector("#result-person").innerHTML = `${escapeHtml(state.name)} <span>•</span> Ramo ${escapeHtml(state.branch)} <span>•</span> Patrulha ${escapeHtml(state.patrol)}`;

  if (!report) {
    document.querySelector("#result-groups").innerHTML = `<p class="group-empty">O relatório não foi carregado.</p>`;
    return;
  }

  const counts = {
    suggestions: report.resumo.validavel_direto + report.resumo.requer_atencao,
    pending: report.resumo.semEvidenciaExibidas ?? report.resumo.sem_evidencia
  };
  const total = report.resumo.requisitosNovosAvaliados;
  const rows = (report.especialidadesNovas || []).flatMap(group =>
    group.requisitos.map(item => ({ ...item, specialty: group.especialidadeNova }))
  );
  const groups = [
    { key: "sugestao", css: "council", count: counts.suggestions, title: "Sugestão de validação", description: "Requisitos com possível correspondência. Revise as evidências e confirme a validação.", icon: "⚑" },
    { key: "sem_evidencia", css: "pending", count: counts.pending, title: "Sem evidência suficiente", description: "Requisitos sem evidências antigas suficientes para sugerir uma validação.", icon: "◷" }
  ];
  const groupMarkup = group => {
    const items = rows.filter(row => group.key === "sugestao"
      ? ["validavel_direto", "requer_atencao"].includes(row.classificacao)
      : row.classificacao === group.key
    );
    let content;
    if (!items.length) {
      content = `<p class="group-empty">Nenhum requisito nesta categoria.</p>`;
    } else {
      const porEspecialidade = new Map();
      for (const row of items) {
        if (!porEspecialidade.has(row.specialty)) porEspecialidade.set(row.specialty, []);
        porEspecialidade.get(row.specialty).push(row);
      }

      content = [...porEspecialidade.entries()].map(([specialty, requirements]) => `
        <section class="result-specialty">
          <h3 class="result-specialty-title">${escapeHtml(specialty)}</h3>
          <div class="result-specialty-requirements">
            ${requirements.map(row => {
              const numero = row.requisitoNovo.numero;
              const evidencias = (row.evidenciasAntigas || []).map(item =>
                `${item.especialidade}, requisito ${item.requisito}`
              ).join("; ");
              const cobertura = row.pontuacao?.coberturaDirecional;
              const coberturaTexto = Number.isFinite(cobertura)
                ? `<small>Cobertura estimada: ${Math.round(cobertura * 100)}%</small>`
                : "";
              return `
                <article class="result-requirement">
                  <h4 class="result-requirement-title">Requisito ${escapeHtml(numero)}: ${escapeHtml(row.requisitoNovo.descricao)}</h4>
                  <p>${escapeHtml(row.justificativa)}</p>
                  <small>Evidências antigas: ${escapeHtml(evidencias || "Nenhuma")}</small>
                  ${coberturaTexto}
                </article>`;
            }).join("")}
          </div>
        </section>`).join("");
    }
    return `<section class="result-group ${group.css}"><div class="group-heading"><span>${group.icon}</span><div><h3>${group.title}</h3><p>${group.description}</p></div><b>${group.count}</b></div>${content}</section>`;
  };
  const verdict = "O Conversor 2.0 usa as avaliações humanas salvas e a comparação textual para sugerir requisitos. Revise cada evidência antes de decidir; o sistema não valida requisitos automaticamente.";
  document.querySelector("#verdict-text").textContent = verdict;
  document.querySelector("#total-count").textContent = total;
  document.querySelector("#suggestion-count").textContent = counts.suggestions;
  document.querySelector("#pending-count").textContent = counts.pending;
  const avisos = [
    ...(report.aviso ? [report.aviso] : []),
    ...(report.avisos || []),
    ...(report.rejeitadas || []).map(item =>
      `${item.nome || "Entrada"}: ${item.motivo}`
    )
  ];
  const avisoMarkup = avisos
    .map(aviso => `<p class="group-empty">${escapeHtml(aviso)}</p>`)
    .join("");
  document.querySelector("#result-groups").innerHTML = avisoMarkup + groups.map(groupMarkup).join("");
};
