window.ConverterPages = window.ConverterPages || {};
window.ConverterPages.especialidades = ctx => {
  const { data, state, escapeHtml, picker, requirements } = ctx;
  const picked = data.specialties.filter(item => state.selectedSpecialties.includes(item.name));
  const total = picked.reduce((count, item) => count + item.requirements.length, 0);
  const done = picked.reduce((count, item) => count + item.requirements.filter((_, index) => ctx.isChecked("specialty", item.name, index, ctx.defaults("specialty", item.name, index))).length, 0);
  document.querySelector("#specialty-picker").innerHTML = picker("specialty", ctx);
  document.querySelector("#specialty-count").textContent = picked.length;
  document.querySelector("#specialty-chips").innerHTML = picked.map(item => `<span class="chip">${item.icon} ${escapeHtml(item.name)} <small>${escapeHtml(item.area)}</small><button aria-label="Remover ${escapeHtml(item.name)}" data-remove="specialty" data-name="${escapeHtml(item.name)}">×</button></span>`).join("") || `<span class="muted">Adicione uma especialidade para continuar.</span>`;
  document.querySelector("#specialty-progress").textContent = `${done} de ${total} cumpridos`;
  document.querySelector("#specialty-requirements").innerHTML = picked.map(item => requirements("specialty", item.name, item.requirements, item.icon, ctx)).join("");
};
