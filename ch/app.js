(() => {
  const STORAGE_KEY = "conversor-educativo-state";
  // Desative temporariamente a etapa sem apagar seus arquivos ou sua lógica.
  const FEATURES = { progression: false };
  const defaultsState = {
    name: "", branch: "Escoteiro", patrol: "", selectedSpecialties: ["Marinharia", "Primeiros Socorros"],
    selectedProgressions: ["Trilha"], checks: {}, searchSpecialty: "", searchProgression: ""
  };
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "{}"); } catch { saved = {}; }
  const state = { ...defaultsState, ...saved };
  // O catálogo de especialidades vem do MongoDB; o antigo data.js foi removido.
  // Inicializa o estado local para que a tela continue sendo renderizada sem esse arquivo.
  const data = window.CONVERTER_DATA || { specialties: [], progressions: {} };
  data.progressions ||= {};
  window.CONVERTER_DATA = data;
  data.specialties = [];
  const shared = window.ConverterShared;
  const page = document.body.dataset.page;
  const stepNames = FEATURES.progression
    ? ["Dados", "Especialidades", "Progressão", "Resultado"]
    : ["Dados", "Especialidades", "Resultado"];
  const stepNumber = {
    dados: 1,
    especialidades: 2,
    progressao: 3,
    resultado: FEATURES.progression ? 4 : 3
  }[page] || 1;
  let specialtyCatalogLoaded = false;
  let conversionReport = null;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const requirementKey = (group, item, index) => `${group}:${item}:${index}`;
  const isChecked = (group, item, index, fallback = false) => state.checks[requirementKey(group, item, index)] ?? fallback;
  const requirementDefaults = (group, item, index) => group === "specialty" ? false : item === "Trilha" && index < 2;
  const context = {
    data, state, escapeHtml: shared.escapeHtml, picker: shared.picker, requirements: shared.requirements,
    isChecked, defaults: requirementDefaults, getResults,
    getConversionReport: () => conversionReport,
    getSelectedOldRequirementCount: () => buildConversionInput().especialidades
      .reduce((total, item) => total + item.requisitosCumpridos.length, 0)
  };

  function save() { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  async function apiGet(url) {
    const response = await fetch(url);
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || `Falha na API (${response.status}).`);
    return payload;
  }
  async function apiPost(url, body) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || `Falha na API (${response.status}).`);
    return payload;
  }
  function showApiError(elementId, message) {
    const element = $(elementId);
    if (!element) return;
    element.textContent = message;
    element.hidden = false;
  }
  async function loadSpecialtyCatalog() {
    const documents = await apiGet("/plano_antigo");
    if (!Array.isArray(documents)) {
      throw new Error('A rota /plano_antigo não retornou uma lista válida.');
    }
    if (documents.length === 0) {
      throw new Error('A coleção plano_antigo foi consultada, mas não retornou especialidades. Confira o banco e o nome da coleção no MongoDB.');
    }
    data.specialties = documents.map(item => ({
      name: item.especialidade,
      area: item.ramo || item.Ramo || "",
      icon: shared.iconForBranch(item.ramo || item.Ramo || ""),
      requirements: []
    }));
    const availableNames = new Set(data.specialties.map(item => item.name));
    const missing = state.selectedSpecialties.filter(name => !availableNames.has(name));
    if (missing.length) state.selectedSpecialties = state.selectedSpecialties.filter(name => availableNames.has(name));
    await Promise.all(state.selectedSpecialties.map(loadSpecialtyDetails));
    save();
    specialtyCatalogLoaded = true;
    if (missing.length) toast("Algumas especialidades salvas não existem mais no catálogo do banco.");
  }
  async function loadSpecialtyDetails(name) {
    const document = await apiGet(`/plano_antigo/${encodeURIComponent(name)}`);
    const specialty = {
      name: document.especialidade,
      area: document.ramo || document.Ramo || "",
      icon: shared.iconForBranch(document.ramo || document.Ramo || ""),
      requirements: (document.requisitos || []).map(requirement => ({
        numero: Number(requirement.numero),
        text: requirement.descricao,
        code: `PA-${String(requirement.numero).padStart(2, "0")}`,
        result: "council",
        target: "A correspondência com o plano novo ainda precisa ser analisada pelo Conselho de Seção."
      }))
    };
    const index = data.specialties.findIndex(item => item.name === specialty.name);
    if (index === -1) data.specialties.push(specialty);
    else data.specialties[index] = specialty;
    return specialty;
  }
  function buildConversionInput() {
    const especialidades = data.specialties
      .filter(item => state.selectedSpecialties.includes(item.name))
      .map(item => ({
        nome: item.name,
        requisitosCumpridos: item.requirements
          .filter((_, index) => isChecked("specialty", item.name, index, false))
          .map(requirement => requirement.numero)
      }));
    return { especialidades };
  }
  function toast(message) {
    const element = $("#toast");
    if (!element) return;
    element.textContent = message;
    element.classList.add("visible");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => element.classList.remove("visible"), 3200);
  }
  function renderStepper() {
    const stepper = $("#stepper");
    if (!stepper) return;
    stepper.innerHTML = stepNames.map((label, index) => {
      const number = index + 1;
      const className = number < stepNumber ? "done" : number === stepNumber ? "current" : "";
      return `<div class="step ${className}" aria-current="${number === stepNumber ? "step" : "false"}"><span class="step-number">${number < stepNumber ? "✓" : number}</span><span class="step-label">${label}</span></div>`;
    }).join("");
  }
  function getResults() {
    const rows = [];
    for (const specialty of data.specialties.filter(item => state.selectedSpecialties.includes(item.name))) {
      specialty.requirements.forEach((requirement, index) => rows.push({
        ...requirement, type: "Especialidade", source: specialty.name,
        marked: isChecked("specialty", specialty.name, index, requirementDefaults("specialty", specialty.name, index))
      }));
    }
    if (FEATURES.progression) {
      for (const progression of (data.progressions[state.branch] || []).filter(item => state.selectedProgressions.includes(item.name))) {
        progression.requirements.forEach((text, index) => rows.push({
          code: `PR-${state.branch.slice(0, 2).toUpperCase()}-${String(index + 1).padStart(2, "0")}`,
          target: text, text, type: "Progressão", source: progression.name, result: "direct",
          marked: isChecked("progression", progression.name, index, requirementDefaults("progression", progression.name, index))
        }));
      }
    }
    return rows.map(row => ({ ...row, status: row.marked ? row.result : "pending" }));
  }
  function renderDynamicPage() {
    if (["especialidades", "progressao", "resultado"].includes(page)) window.ConverterPages[page](context);
  }
  function hydrateDataForm() {
    const name = $("#youth-name"), patrol = $("#patrol"), branch = $("#branch");
    if (name) name.value = state.name;
    if (patrol) patrol.value = state.patrol;
    if (branch) branch.value = state.branch;
  }
  function bindDataPage() {
    $("#manual-button")?.addEventListener("click", event => event.currentTarget.classList.add("selected"));
    $("#youth-name")?.addEventListener("input", event => { state.name = event.target.value; save(); });
    $("#patrol")?.addEventListener("input", event => { state.patrol = event.target.value; save(); });
    $("#branch")?.addEventListener("change", event => {
      state.branch = event.target.value;
      if (FEATURES.progression) {
        const allowed = (data.progressions[state.branch] || []).map(item => item.name);
        state.selectedProgressions = state.selectedProgressions.filter(name => allowed.includes(name));
      }
      save();
    });
    $("#next-data")?.addEventListener("click", event => {
      state.name = $("#youth-name").value.trim();
      state.patrol = $("#patrol").value.trim();
      state.branch = $("#branch").value;
      if (!state.name || !state.patrol) {
        event.preventDefault();
        toast("Preencha o nome do jovem e a patrulha para continuar.");
        return;
      }
      save();
    });
  }
  function updateSelectionPage() {
    renderDynamicPage();
    $$('[data-add]').forEach(button => button.addEventListener("click", async () => {
      const list = button.dataset.add === "specialty" ? state.selectedSpecialties : state.selectedProgressions;
      if (button.dataset.add === "specialty") {
        try { await loadSpecialtyDetails(button.dataset.name); }
        catch { toast("Não foi possível carregar os requisitos desta especialidade do MongoDB."); return; }
      }
      if (!list.includes(button.dataset.name)) list.push(button.dataset.name);
      if (button.dataset.add === "specialty") state.searchSpecialty = "";
      else state.searchProgression = "";
      save();
      updateSelectionPage();
    }));
    $$('[data-remove]').forEach(button => button.addEventListener("click", () => {
      const list = button.dataset.remove === "specialty" ? state.selectedSpecialties : state.selectedProgressions;
      list.splice(list.indexOf(button.dataset.name), 1);
      save();
      updateSelectionPage();
    }));
    $$('[data-check-group]').forEach(checkbox => checkbox.addEventListener("change", () => {
      state.checks[requirementKey(checkbox.dataset.checkGroup, checkbox.dataset.name, Number(checkbox.dataset.index))] = checkbox.checked;
      save();
      updateSelectionPage();
    }));
    $$(".mark-all").forEach(button => button.addEventListener("click", () => {
      const group = button.dataset.group, name = button.dataset.name;
      const list = group === "specialty"
        ? data.specialties.find(item => item.name === name).requirements
        : (data.progressions[state.branch] || []).find(item => item.name === name).requirements;
      const allChecked = list.every((_, index) => isChecked(group, name, index, requirementDefaults(group, name, index)));
      list.forEach((_, index) => { state.checks[requirementKey(group, name, index)] = !allChecked; });
      save();
      updateSelectionPage();
    }));
    const specialtySearch = $("#search-specialty");
    specialtySearch?.addEventListener("input", event => {
      state.searchSpecialty = event.target.value;
      updateSelectionPage();
      const field = $("#search-specialty");
      field?.focus();
      field?.setSelectionRange(field.value.length, field.value.length);
    });
    const progressionSearch = $("#search-progression");
    progressionSearch?.addEventListener("input", event => {
      state.searchProgression = event.target.value;
      updateSelectionPage();
      const field = $("#search-progression");
      field?.focus();
      field?.setSelectionRange(field.value.length, field.value.length);
    });
    const nextSpecialty = $("#next-specialty");
    nextSpecialty?.addEventListener("click", event => {
      if (!specialtyCatalogLoaded) { event.preventDefault(); toast("Conecte o backend ao MongoDB para carregar as especialidades."); }
      else if (!state.selectedSpecialties.length) { event.preventDefault(); toast("Adicione ao menos uma especialidade para continuar."); }
      else save();
    });
    const calculate = $("#calculate");
    calculate?.addEventListener("click", event => {
      if (!state.selectedProgressions.length) { event.preventDefault(); toast("Adicione ao menos uma progressão para calcular."); }
      else save();
    });
  }
  function bindResultPage() {
    $("#clear")?.addEventListener("click", () => {
      sessionStorage.removeItem(STORAGE_KEY);
      window.location.href = "index.html";
    });
  }
  async function init() {
    if (page === "progressao" && !FEATURES.progression) {
      window.location.replace("especialidades.html");
      return;
    }
    renderStepper();
    if (FEATURES.progression) {
      const nextSpecialty = $("#next-specialty");
      if (nextSpecialty) { nextSpecialty.href = "progressao.html"; nextSpecialty.innerHTML = 'Continuar para progressão <span>→</span>'; }
      const resultBack = $("#result-back");
      if (resultBack) { resultBack.href = "progressao.html"; resultBack.textContent = "← Voltar à progressão"; }
      const resultStage = $("#result-stage-label");
      if (resultStage) resultStage.innerHTML = "ETAPA 4 <span>• PAINEL DE RESULTADOS</span>";
    }
    if (page === "dados") { hydrateDataForm(); bindDataPage(); }
    if (["especialidades", "resultado"].includes(page)) {
      try {
        await loadSpecialtyCatalog();
        if (page === "resultado") {
          conversionReport = await apiPost(
            "/api/conversor2/conversao",
            buildConversionInput()
          );
        }
      } catch (error) {
        const errorMessage = page === "resultado"
          ? `Não foi possível gerar o relatório. Confira o servidor e a conexão com o MongoDB. ${error.message}`
          : `Não foi possível carregar as especialidades. Inicie o servidor e confira a conexão MongoDB configurada no .env. ${error.message}`;
        showApiError(page === "especialidades" ? "#specialty-api-error" : "#result-api-error", errorMessage);
        console.error("Falha ao carregar ou analisar as especialidades:", error.message);
      }
    }
    if (["especialidades", "progressao"].includes(page)) updateSelectionPage();
    if (page === "resultado") { renderDynamicPage(); bindResultPage(); }
  }

  init();
})();
