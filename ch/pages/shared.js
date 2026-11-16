window.ConverterShared = {
  iconForBranch(branch = "") {
    const normalized = String(branch).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    if (normalized.includes("ciencia e tecnologia")) return "⚙️";
    if (normalized === "cultura") return "🎭";
    if (normalized === "desportos") return "⚽";
    if (normalized.includes("habilidades escoteiras")) return "⚜️";
    if (normalized === "servicos") return "🛠️";
    return "✦";
  },
  escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  },
  cardHeader(step, title, description, icon) {
    return `<div class="card-heading"><span class="heading-icon">${icon}</span><div><span class="eyebrow">ETAPA ${step}</span><h1>${title}</h1><p>${description}</p></div></div>`;
  },
  picker(type, ctx) {
    const isSpecialty = type === "specialty";
    const selected = isSpecialty ? ctx.state.selectedSpecialties : ctx.state.selectedProgressions;
    const all = isSpecialty
      ? ctx.data.specialties.map(item => ({ name: item.name, area: item.area, icon: item.icon }))
      : (ctx.data.progressions[ctx.state.branch] || []).map(item => ({ name: item.name, area: `RAMO ${ctx.state.branch.toUpperCase()}`, icon: "⌁" }));
    const query = (isSpecialty ? ctx.state.searchSpecialty : ctx.state.searchProgression).trim().toLocaleLowerCase("pt-BR");
    const filtered = all.filter(item => !selected.includes(item.name) && (!query || item.name.toLocaleLowerCase("pt-BR").includes(query) || item.area.toLocaleLowerCase("pt-BR").includes(query)));
    const suggestions = filtered.length
      ? `<div class="suggestions">${filtered.slice(0, 5).map(item => `<button class="suggestion" data-add="${type}" data-name="${ctx.escapeHtml(item.name)}"><span class="suggestion-icon">${item.icon}</span><span><strong>${ctx.escapeHtml(item.name)}</strong><small>${ctx.escapeHtml(item.area)}</small></span><b>＋</b></button>`).join("")}</div>`
      : query ? `<div class="empty-search">Nenhum item encontrado.</div>` : "";
    const id = isSpecialty ? "search-specialty" : "search-progression";
    const label = isSpecialty ? "especialidade" : "progressão";
    const value = isSpecialty ? ctx.state.searchSpecialty : ctx.state.searchProgression;
    return `<div class="picker"><label class="searchbox"><span>⌕</span><input id="${id}" placeholder="Buscar ${label}" value="${ctx.escapeHtml(value)}" autocomplete="off" /><kbd>/</kbd></label>${suggestions}</div>`;
  },
  requirements(group, itemName, requirements, icon, ctx) {
    const marked = requirements.reduce((count, _, index) => count + (ctx.isChecked(group, itemName, index, ctx.defaults(group, itemName, index)) ? 1 : 0), 0);
    const allChecked = marked === requirements.length;
    return `<section class="requirement-card"><div class="requirement-title"><span class="requirement-icon">${icon}</span><div><h3>${ctx.escapeHtml(itemName)}</h3><small>${marked} de ${requirements.length} concluídos</small></div><button class="text-button mark-all" data-group="${group}" data-name="${ctx.escapeHtml(itemName)}">${allChecked ? "Desmarcar todos" : "Marcar todos"}</button></div><div class="requirement-list">${requirements.map((requirement, index) => `<label class="requirement-row"><input type="checkbox" data-check-group="${group}" data-name="${ctx.escapeHtml(itemName)}" data-index="${index}" ${ctx.isChecked(group, itemName, index, ctx.defaults(group, itemName, index)) ? "checked" : ""} /><span class="custom-check" aria-hidden="true">✓</span><span>${ctx.escapeHtml(typeof requirement === "string" ? requirement : requirement.text)}</span></label>`).join("")}</div></section>`;
  }
};
