window.ConverterPages = window.ConverterPages || {};
window.ConverterPages.progressao = ctx => {
  const { data, state, escapeHtml, picker, requirements } = ctx;
  const all = data.progressions[state.branch] || [];
  const picked = all.filter(item => state.selectedProgressions.includes(item.name));
  const total = picked.reduce((count, item) => count + item.requirements.length, 0);
  const done = picked.reduce((count, item) => count + item.requirements.filter((_, index) => ctx.isChecked("progression", item.name, index, ctx.defaults("progression", item.name, index))).length, 0);
  document.querySelector("#progression-description").textContent = `Pesquise e adicione as progressões conquistadas no Ramo ${state.branch}.`;
  document.querySelector("#progression-picker").innerHTML = picker("progression", ctx);
  document.querySelector("#progression-count").textContent = picked.length;
  document.querySelector("#progression-chips").innerHTML = picked.map(item => `<span class="chip">⌁ ${escapeHtml(item.name)} <small>RAMO ${state.branch.toUpperCase()}</small><button aria-label="Remover progressão ${escapeHtml(item.name)}" data-remove="progression" data-name="${escapeHtml(item.name)}">×</button></span>`).join("") || `<span class="muted">Adicione uma progressão para continuar.</span>`;
  document.querySelector("#progression-progress").textContent = `${done} de ${total} cumpridos`;
  document.querySelector("#progression-requirements").innerHTML = picked.map(item => requirements("progression", item.name, item.requirements, "⌁", ctx)).join("");
};
