window.ConverterPages = window.ConverterPages || {};
window.ConverterPages.resultado = ctx => {
  const { escapeHtml, state } = ctx;
  const rows = ctx.getResults();
  const counts = { direct: rows.filter(row => row.status === "direct").length, council: rows.filter(row => row.status === "council").length, pending: rows.filter(row => row.status === "pending").length };
  const percent = rows.length ? Math.round(counts.direct / rows.length * 100) : 0;
  const groups = [
    { key: "direct", title: "Validação direta", description: "Pode ser aproveitado no novo programa.", icon: "✓" },
    { key: "council", title: "Avaliação do Conselho", description: "Exige análise e parecer da seção.", icon: "⚑" },
    { key: "pending", title: "Prática / Pendente", description: "Ainda precisa ser realizado ou comprovado.", icon: "◷" }
  ];
  const groupMarkup = group => {
    const items = rows.filter(row => row.status === group.key);
    const content = items.length ? items.map(row => `<div class="result-row"><div class="result-code">${group.icon}<strong>${escapeHtml(row.code)}</strong></div><div class="result-detail"><span>${row.type} <i>•</i> ${escapeHtml(row.source)}</span><b>${escapeHtml(row.target)}</b><small>${row.marked ? `Comprovado anteriormente: ${escapeHtml(row.text)}` : `Requisito ainda não comprovado: ${escapeHtml(row.text)}`}</small></div></div>`).join("") : `<p class="group-empty">Nenhum requisito nesta categoria.</p>`;
    return `<section class="result-group ${group.key}"><div class="group-heading"><span>${group.icon}</span><div><h3>${group.title}</h3><p>${group.description}</p></div><b>${items.length}</b></div>${content}</section>`;
  };
  const percentLabel = percent >= 75 ? "Excelente aproveitamento" : percent >= 45 ? "Bom progresso" : "Conversão em andamento";
  const verdict = percent >= 75 ? "Ótimo aproveitamento. Os requisitos validados podem seguir para conferência da seção." : "Bom progresso. Complete os itens pendentes antes da análise final do Conselho.";
  document.querySelector("#result-person").innerHTML = `${escapeHtml(state.name)} <span>•</span> Ramo ${escapeHtml(state.branch)} <span>•</span> Patrulha ${escapeHtml(state.patrol)}`;
  document.querySelector("#score-ring").style.setProperty("--score", `${percent}%`);
  document.querySelector("#score-percent").textContent = percent;
  document.querySelector("#score-label").textContent = percentLabel;
  document.querySelector("#score-bar").style.width = `${percent}%`;
  document.querySelector("#verdict-text").textContent = verdict;
  document.querySelector("#total-count").textContent = rows.length;
  document.querySelector("#direct-count").textContent = counts.direct;
  document.querySelector("#pending-count").textContent = counts.pending;
  document.querySelector("#council-count").textContent = counts.council;
  document.querySelector("#result-groups").innerHTML = groups.map(groupMarkup).join("");
};
