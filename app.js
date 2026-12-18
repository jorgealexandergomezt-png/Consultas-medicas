(() => {
  "use strict";

  // Change this value before publishing. A client-side key is visible to every visitor.
  const ADMIN_REGISTRATION_KEY = "KV-ADMIN-CAMBIAR-ANTES-DE-PUBLICAR";
  const STORAGE = {
    users: "kv_portal_users_v1",
    records: "kv_portal_records_v1",
    session: "kv_portal_session_v1",
    adminKey: "kv_portal_admin_key_v1",
    lastQuote: "kv_portal_last_quote_v1"
  };
  const HASH_ITERATIONS = 210000;
  const prices = Array.isArray(window.KV_PRICES) ? window.KV_PRICES : [];
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  let activeUser = null;
  let selectedExams = [];
  let activeRecord = null;
  let toastTimer;

  const quotes = [
    "Un gesto de cuidado puede ser el comienzo de un gran día.",
    "La paciencia también es una forma de sanar.",
    "Cada paciente merece una mirada atenta y un corazón tranquilo.",
    "Hoy puedes hacer una pequeña diferencia que alguien recordará.",
    "La amabilidad transforma incluso los días difíciles.",
    "Escuchar con atención también es cuidar.",
    "La constancia convierte el cuidado en bienestar.",
    "Un paso sereno vale más que una carrera sin rumbo.",
    "La empatía hace más cálida cualquier sala de espera.",
    "Tu vocación se nota en los detalles pequeños.",
    "Cada día trae una nueva oportunidad para acompañar.",
    "Cuidar a otros también es recordar cuidarte.",
    "La confianza crece cuando estamos presentes.",
    "Un buen comienzo puede ser simplemente respirar y volver a intentar.",
    "El conocimiento guía; la compasión acompaña.",
    "Hoy también cuenta todo lo que haces con cariño.",
    "La esperanza cabe en una mano que ayuda.",
    "La atención y la ternura pueden convivir en cada decisión.",
    "No hace falta hacerlo todo: basta con hacer lo siguiente con cuidado.",
    "Tu calma puede ser un refugio para alguien más.",
    "La dedicación deja huellas más allá de la consulta.",
    "Cada historia merece tiempo, respeto y escucha.",
    "La bondad es una herramienta cotidiana.",
    "Un día retador no borra todo lo bueno que has hecho.",
    "La colaboración hace más liviano el camino.",
    "Acompañar con respeto también es una forma de sanar.",
    "Celebra los avances pequeños: también son progreso.",
    "La curiosidad y el cuidado mantienen viva la vocación.",
    "La confianza se construye con presencia y honestidad.",
    "Que hoy no te falte paciencia para ti ni ternura para los demás."
  ];

  const breedNotes = {
    "French Bulldog": "Considerar síndrome obstructivo braquicefálico, problemas vertebrales y dermatitis de pliegues como predisposiciones; valorar respiración, movilidad, piel y ojos.",
    "Bulldog Inglés": "Puede existir predisposición a síndrome obstructivo braquicefálico y dermatitis de pliegues; interpretar signos respiratorios o cutáneos con el examen.",
    "Pug": "Considerar síndrome obstructivo braquicefálico y alteraciones oculares como riesgos de raza; valorar también pliegues cutáneos.",
    "Labrador Retriever": "Displasia de cadera/codo y exceso de peso son aspectos preventivos a considerar según edad y condición corporal.",
    "Golden Retriever": "Considerar salud articular y, ante signos, problemas dermatológicos u óticos; la predisposición no confirma enfermedad.",
    "Pastor Alemán": "Displasia de cadera/codo y dilatación-torsión gástrica son riesgos descritos; valorar según historia, edad y presentación.",
    "Rottweiler": "Considerar salud articular y cardíaca en controles según edad, antecedentes familiares y hallazgos clínicos.",
    "Beagle": "El exceso de peso y la otitis son temas preventivos a considerar de acuerdo con condición corporal e historia.",
    "Persa": "En esta raza se describen enfermedad renal poliquística y rasgos braquicefálicos; revisar antecedentes y valorar según examen.",
    "Maine Coon": "La miocardiopatía hipertrófica y la displasia de cadera son predisposiciones descritas; considerar antecedentes y hallazgos.",
    "Ragdoll": "La miocardiopatía hipertrófica es una predisposición descrita; valorar antecedentes familiares y examen cardíaco."
  };

  const symptomNotes = {
    "Vómito": "Valorar inicio, frecuencia, contenido, hidratación, exposición a tóxicos y posibles causas gastrointestinales o sistémicas.",
    "Diarrea": "Valorar duración, sangre, hidratación, dieta, desparasitación y causas infecciosas o alimentarias.",
    "Tos": "Diferenciar causas respiratorias, infecciosas, ambientales y cardiovasculares con examen clínico.",
    "Estornudos": "Valorar secreción nasal/ocular, exposición ambiental y evolución; considerar examen de vías respiratorias.",
    "Prurito": "Revisar piel y oídos; considerar ectoparásitos, alergias e infecciones, confirmando con pruebas cuando proceda.",
    "Lesiones cutáneas": "Describir distribución y evolución; considerar citología, raspado u otras pruebas según hallazgos.",
    "Disminución del apetito": "Revisar duración, hidratación, dolor, salud oral y signos acompañantes.",
    "Letargo": "Valorar estado general, perfusión, hidratación, temperatura y causas sistémicas.",
    "Dolor": "Localizar y graduar el dolor con examen cuidadoso; definir estudios y manejo veterinario.",
    "Dificultad respiratoria": "Signo de urgencia: minimizar estrés y priorizar valoración veterinaria inmediata.",
    "Aumento de sed u orina": "Cuantificar cambios y considerar evaluación urinaria y metabólica según examen."
  };

  function showToast(message, type = "info") {
    const toast = $("#toast");
    toast.textContent = message;
    toast.className = `toast visible ${type}`;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 5000);
  }

  async function registrationKeyMatches(key) {
    const credentials = readStore(STORAGE.adminKey, null);
    return credentials ? passwordMatches(key, credentials) : key === ADMIN_REGISTRATION_KEY;
  }

  async function updateAdminKey(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (activeUser?.role !== "admin" || !form.reportValidity()) return;
    const current = form.elements.currentAdminKey.value;
    const next = form.elements.newAdminKey.value;
    if (!(await registrationKeyMatches(current))) {
      showToast("La clave administrativa actual no es correcta.", "error");
      return;
    }
    if (next !== form.elements.confirmAdminKey.value) {
      showToast("La nueva clave y su confirmación no coinciden.", "error");
      return;
    }
    try {
      const credentials = await hashPassword(next);
      if (!writeStore(STORAGE.adminKey, {
        passwordSalt: credentials.salt,
        passwordHash: credentials.hash,
        passwordIterations: credentials.iterations
      })) return;
      form.reset();
      showToast("Clave administrativa actualizada.", "success");
    } catch (error) {
      console.error("No se pudo cambiar la clave administrativa", error);
      showToast(error.message || "No fue posible cambiar la clave administrativa.", "error");
    }
  }

  function readStore(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.error(`No se pudo leer ${key}`, error);
      showToast("No fue posible leer los datos guardados. Revisa el almacenamiento de este navegador.", "error");
      return fallback;
    }
  }

  function writeStore(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`No se pudo guardar ${key}`, error);
      showToast("No se pudieron guardar los cambios. Revisa el espacio disponible y la configuración del navegador.", "error");
      return false;
    }
  }

  function users() {
    const value = readStore(STORAGE.users, []);
    return Array.isArray(value) ? value : [];
  }

  function records() {
    const value = readStore(STORAGE.records, []);
    return Array.isArray(value) ? value : [];
  }

  function bytesToBase64(bytes) {
    let binary = "";
    bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
    return btoa(binary);
  }

  async function hashPassword(password, saltValue, iterations = HASH_ITERATIONS) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error("Para crear cuentas o cambiar contraseñas abre el portal en HTTPS o en un servidor local seguro.");
    }
    const salt = saltValue ? Uint8Array.from(atob(saltValue), (char) => char.charCodeAt(0)) : window.crypto.getRandomValues(new Uint8Array(16));
    const key = await window.crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await window.crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, 256);
    return { salt: bytesToBase64(salt), hash: bytesToBase64(new Uint8Array(bits)), iterations };
  }

  async function passwordMatches(password, user) {
    const result = await hashPassword(password, user.passwordSalt, user.passwordIterations || HASH_ITERATIONS);
    return result.hash === user.passwordHash;
  }

  function setAuthTab(tab) {
    const isLogin = tab === "login";
    $$(".auth-tab").forEach((button) => {
      const selected = button.dataset.authTab === tab;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-selected", String(selected));
    });
    $("#login-form").hidden = !isLogin;
    $("#register-form").hidden = isLogin;
  }

  function setMessage(form, message, success = false) {
    const output = $(".form-message", form);
    output.textContent = message;
    output.classList.toggle("success", success);
  }

  function toggleDoctorFields() {
    const isDoctor = $("#register-role").value === "doctor";
    const fields = $("#doctor-fields");
    fields.hidden = !isDoctor;
    $$("input", fields).forEach((input) => { input.required = isDoctor; });
  }

  function setScreen(screen) {
    $("#auth-screen").hidden = screen !== "auth";
    $("#wellbeing-screen").hidden = screen !== "wellbeing";
    $("#app-shell").hidden = screen !== "app";
  }

  function dateInputValue() {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function enterWellbeing(user) {
    activeUser = user;
    sessionStorage.setItem(STORAGE.session, user.id);
    $("#wellbeing-form").reset();
    setScreen("wellbeing");
  }

  function openApp() {
    if (!activeUser) {
      setScreen("auth");
      return;
    }
    setScreen("app");
    const displayName = activeUser.fullName || activeUser.username;
    $("#user-name").textContent = displayName;
    $("#user-role").textContent = activeUser.role === "doctor" ? "Médico veterinario" : "Personal administrativo";
    $("#user-avatar").textContent = displayName.trim().charAt(0).toUpperCase() || "K";
    $("#welcome-title").textContent = `Hola, ${displayName.split(" ")[0]} 👋`;
    $("#today-label").textContent = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
    $("#medical-form").elements.consultDate.value = dateInputValue();
    $("#username-form").elements.username.value = activeUser.username;
    $("#admin-settings").hidden = activeUser.role !== "admin";
    $("#admin-key-form").reset();
    populatePriceSelects();
    renderPrices();
    renderHistory();
    renderHome();
    updateClinicalSupport();
    showView("home");
  }

  function showView(name) {
    const titles = { home: "Resumen del día", medical: "Historial médico", prices: "Precios", settings: "Configuración" };
    $$(".view").forEach((view) => {
      const active = view.id === `view-${name}`;
      view.classList.toggle("active", active);
      view.hidden = !active;
    });
    $$(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.view === name));
    $("#page-title").textContent = titles[name] || titles.home;
    $(".sidebar").classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function userRecords() {
    return records().filter((record) => record.userId === activeUser?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  function renderHome() {
    const items = userRecords();
    const today = dateInputValue();
    $("#today-count").textContent = items.filter((record) => record.consultDate === today).length;
    $("#history-count").textContent = items.length;
    $("#price-count").textContent = prices.length;
    const recent = $("#recent-consults");
    recent.replaceChildren();
    if (!items.length) {
      recent.innerHTML = '<div class="empty-state">Todavía no hay consultas guardadas. Crea una nueva historia clínica para comenzar.</div>';
      return;
    }
    items.slice(0, 5).forEach((record) => {
      const row = document.createElement("div");
      row.className = "recent-item";
      row.innerHTML = `<span class="pet-avatar">${speciesIcon(record.species)}</span><div class="recent-meta"><strong>${escapeHtml(record.pet || "Paciente")} · ${escapeHtml(record.owner || "Propietario")}</strong><span>${escapeHtml(record.species || "")}${record.breed ? ` · ${escapeHtml(record.breed)}` : ""}</span></div><span class="recent-date">${escapeHtml(formatDate(record.consultDate))}</span>`;
      recent.append(row);
    });
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }

  function formatDate(value) {
    if (!value) return "Fecha no indicada";
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric" }).format(date);
  }

  function formatMoney(value) {
    return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(Number(value) || 0);
  }

  function speciesIcon(species) {
    return {
      Canino: "🐕", Perro: "🐕", Felino: "🐈", Gato: "🐈",
      Ave: "🐦", Roedor: "🐹", Reptil: "🦎"
    }[species] || "🐾";
  }

  function populatePriceSelects() {
    const categories = [...new Set(prices.map((item) => item.category))].sort((a, b) => a.localeCompare(b, "es"));
    const filter = $("#price-category");
    const current = filter.value;
    filter.replaceChildren(new Option("Todas las categorías", "Todas"));
    categories.forEach((category) => filter.add(new Option(category, category)));
    if (categories.includes(current)) filter.value = current;

    const examSelect = $("#exam-select");
    examSelect.replaceChildren(new Option("Selecciona un examen de la lista", ""));
    prices.filter((item) => item.category === "Exámenes").forEach((item, index) => {
      const globalIndex = prices.indexOf(item);
      examSelect.add(new Option(`${item.name}${item.group ? ` · ${item.group}` : ""} — ${formatMoney(item.price)}`, String(globalIndex)));
    });
  }

  function renderPrices() {
    const query = $("#price-search").value.trim().toLocaleLowerCase("es");
    const category = $("#price-category").value || "Todas";
    const filtered = prices.filter((item) => {
      const haystack = `${item.name} ${item.group} ${item.description} ${item.vendor} ${item.category}`.toLocaleLowerCase("es");
      return (category === "Todas" || item.category === category) && (!query || haystack.includes(query));
    });
    const result = $("#price-results");
    result.replaceChildren();
    $("#price-total-badge").textContent = `${filtered.length} ${filtered.length === 1 ? "precio" : "precios"}`;
    if (!filtered.length) {
      result.innerHTML = '<div class="empty-state">No se encontraron precios con esos criterios.</div>';
      return;
    }
    const fragment = document.createDocumentFragment();
    filtered.forEach((item) => {
      const row = document.createElement("div");
      row.className = "price-row";
      const name = document.createElement("div");
      name.className = "price-name";
      const title = document.createElement("strong");
      title.textContent = item.name;
      name.append(title);
      if (item.description) {
        const detail = document.createElement("span");
        detail.textContent = item.description.trim().replace(/\s+/g, " ");
        name.append(detail);
      }
      const group = document.createElement("span");
      group.className = "price-group";
      group.textContent = item.group || item.category;
      const vendor = document.createElement("span");
      vendor.className = "price-vendor";
      vendor.textContent = item.vendor || "—";
      const price = document.createElement("strong");
      price.className = "price-value";
      price.textContent = formatMoney(item.price);
      row.append(name, group, vendor, price);
      fragment.append(row);
    });
    result.append(fragment);
  }

  function addMedicineRow() {
    const row = document.createElement("div");
    row.className = "medicine-row";
    const options = prices.map((item, index) => ({ item, index })).filter(({ item }) => item.category === "Inyectología");
    const choices = options.map(({ item, index }) => `<option value="${index}">${escapeHtml(item.name)} · ${formatMoney(item.price)}/ml</option>`).join("");
    row.innerHTML = `
      <label>Medicamento indicado
        <input class="medicine-name" type="text" placeholder="Nombre según prescripción">
      </label>
      <label>Producto / precio de lista
        <select class="medicine-product"><option value="">Sin precio de lista</option>${choices}</select>
      </label>
      <label>Dosis indicada
        <input class="medicine-dose" type="text" placeholder="Ej.: 20 mg o 0,5 ml">
      </label>
      <label>Volumen por dosis (ml)
        <input class="medicine-volume" type="number" min="0" step="0.01" placeholder="Solo para costo">
      </label>
      <label>Veces al día
        <input class="medicine-frequency" type="number" min="0" step="1" placeholder="—">
      </label>
      <label>Duración (días)
        <input class="medicine-days" type="number" min="0" step="1" placeholder="—">
      </label>
      <label>Vía
        <select class="medicine-route"><option value="">Selecciona</option><option>Intramuscular</option><option>Subcutánea</option><option>Intravenosa</option><option>Oral</option><option>Tópica</option><option>Otra indicada</option></select>
      </label>
      <button class="remove-medicine" type="button" aria-label="Eliminar medicamento">×</button>
      <span class="medicine-cost">Selecciona un precio de lista para estimar el costo; la prescripción la define el médico.</span>`;
    row.addEventListener("input", updatePrescriptionTotal);
    row.addEventListener("change", updatePrescriptionTotal);
    $(".remove-medicine", row).addEventListener("click", () => {
      row.remove();
      updatePrescriptionTotal();
    });
    $("#medicine-list").append(row);
    updatePrescriptionTotal();
  }

  function medicineData() {
    return $$(".medicine-row").map((row) => {
      const productValue = $(".medicine-product", row).value;
      const index = Number(productValue);
      const item = productValue ? prices[index] : null;
      const dose = $(".medicine-dose", row).value.trim();
      const volume = Number($(".medicine-volume", row).value) || 0;
      const frequency = Number($(".medicine-frequency", row).value) || 0;
      const days = Number($(".medicine-days", row).value) || 0;
      const quantity = volume * frequency * days;
      return {
        name: $(".medicine-name", row).value.trim() || item?.name || "",
        description: item?.description || "",
        unitPrice: item?.price || 0,
        dose,
        volume,
        frequency: $(".medicine-frequency", row).value,
        days: $(".medicine-days", row).value,
        route: $(".medicine-route", row).value,
        quantity,
        cost: quantity * (item?.price || 0)
      };
    }).filter((item) => item.name || item.dose || item.volume || item.frequency || item.days || item.route);
  }

  function updatePrescriptionTotal() {
    let total = 0;
    $$(".medicine-row").forEach((row) => {
      const productValue = $(".medicine-product", row).value;
      const index = Number(productValue);
      const item = productValue ? prices[index] : null;
      const dose = $(".medicine-dose", row).value.trim();
      const volume = Number($(".medicine-volume", row).value) || 0;
      const frequency = Number($(".medicine-frequency", row).value) || 0;
      const days = Number($(".medicine-days", row).value) || 0;
      const quantity = volume * frequency * days;
      const cost = quantity * (item?.price || 0);
      total += cost;
      $(".medicine-cost", row).textContent = item
        ? `Precio de lista: ${formatMoney(item.price)} por ml · Cantidad estimada: ${quantity.toFixed(2)} ml · Costo: ${formatMoney(cost)}`
        : "Sin precio asociado: el producto permanece en la fórmula, pero no se calcula su costo.";
    });
    $("#prescription-total").textContent = formatMoney(total);
  }

  function updateClinicalSupport() {
    const form = $("#medical-form");
    const species = form.elements.species.value;
    const breed = form.elements.breed.value;
    const symptoms = $$('input[name="symptoms"]:checked', form).map((input) => input.value).filter((value) => value !== "Ninguno de los anteriores");
    const panel = $("#clinical-support");
    const lines = [];
    if (species) lines.push(`<li><strong>Especie:</strong> en ${escapeHtml(species.toLowerCase())} considera historia, edad, examen físico y signos concomitantes; un síntoma aislado no identifica una causa.</li>`);
    if (breed && breedNotes[breed]) lines.push(`<li><strong>Raza:</strong> ${escapeHtml(breedNotes[breed])}</li>`);
    symptoms.forEach((symptom) => {
      if (symptomNotes[symptom]) lines.push(`<li><strong>${escapeHtml(symptom)}:</strong> ${escapeHtml(symptomNotes[symptom])}</li>`);
    });
    if (!lines.length) {
      panel.innerHTML = "<p>Selecciona especie, raza y signos para ver temas generales de valoración.</p>";
      return;
    }
    panel.innerHTML = `<p>Temas para considerar — no son diagnósticos:</p><ul>${lines.join("")}</ul>`;
  }

  function collectForm(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    data.symptoms = $$('input[name="symptoms"]:checked', form).map((input) => input.value);
    data.systems = [
      ["Sistema tegumentario", "system_skin"], ["Ojos y oídos", "system_senses"], ["Cardiovascular", "system_cardio"],
      ["Respiratorio", "system_resp"], ["Digestivo", "system_digestive"], ["Urinario / reproductivo", "system_urinary"],
      ["Musculoesquelético", "system_musculoskeletal"], ["Nervioso", "system_neuro"],
      ["Ganglios linfáticos", "system_lymph"], ["Boca / cavidad oral", "system_oral"]
    ].map(([label, key]) => ({ label, value: data[key] || "No evaluado" }));
    data.medicines = medicineData();
    data.exams = selectedExams.map((index) => prices[index]).filter(Boolean).map(({ name, group, price, vendor }) => ({ name, group, price, vendor }));
    data.differential = data.differential || "";
    data.plan = $("#plan-select").value;
    data.vet = activeUser.fullName || activeUser.username;
    data.degree = activeUser.degree || "";
    data.license = activeUser.license || "";
    data.createdAt = new Date().toISOString();
    data.userId = activeUser.id;
    data.id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    return data;
  }

  function printField(label, value) {
    return `<p><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value || "No registrado")}</p>`;
  }

  function makePrintHtml(record) {
    const patient = `<div class="print-grid">
      ${printField("Paciente", record.pet)}${printField("Especie", record.species)}
      ${printField("Raza", record.breed)}${printField("Sexo", [record.sex, record.reproductive].filter(Boolean).join(" · "))}
      ${printField("Edad", [record.age, record.ageUnit].filter(Boolean).join(" "))}${printField("Peso", record.weight ? `${record.weight} kg` : "")}
      ${printField("Color", record.color)}${printField("Propietario", record.owner)}
      ${printField("Teléfono", record.ownerPhone)}${printField("Médico", record.vet)}
      ${record.degree ? printField("Título", record.degree) : ""}${record.license ? printField("Tarjeta profesional", record.license) : ""}
    </div>`;
    const background = `<div class="print-section-title">ANTECEDENTES</div><div class="print-grid">
      ${printField("Vacunación", record.vaccination)}${printField("Desparasitación", record.deworming)}
      ${printField("Alimentación", record.diet)}${printField("Antecedentes relevantes", record.medicalHistory)}
    </div>`;
    const vitals = `<table class="print-table"><tbody>
      <tr><th>Peso</th><td>${escapeHtml(record.weight ? `${record.weight} kg` : "—")}</td><th>Temperatura</th><td>${escapeHtml(record.temperature ? `${record.temperature} °C` : "—")}</td></tr>
      <tr><th>FC</th><td>${escapeHtml(record.heartRate || "—")}</td><th>FR</th><td>${escapeHtml(record.respRate || "—")}</td></tr>
      <tr><th>Pulso</th><td>${escapeHtml(record.pulse || "—")}</td><th>Mucosas</th><td>${escapeHtml(record.mucosa || "—")}</td></tr>
      <tr><th>LLC</th><td>${escapeHtml(record.crt || "—")}</td><th>Hidratación</th><td>${escapeHtml(record.hydration || "—")}</td></tr>
      <tr><th>Condición corporal</th><td colspan="3">${escapeHtml(record.bcs || "—")}</td></tr>
    </tbody></table>`;
    const systems = (record.systems || []).map((item) => `<tr><td>${escapeHtml(item.label)}</td><td>${escapeHtml(item.value)}</td></tr>`).join("");
    const symptoms = (record.symptoms || []).length ? record.symptoms.join(", ") : "No reportados";
    const historyHtml = `<article class="print-sheet">
      <header class="print-header"><div><h1>KAHU VET</h1><p>Medicina · Peluquería · Spa · Cali, Colombia</p></div><span class="print-date">${escapeHtml(formatDate(record.consultDate))}</span></header>
      <h2 class="print-title">Historia Clínica Veterinaria</h2><div class="print-rule"></div>
      ${patient}${background}
      <div class="print-section-title">MOTIVO DE CONSULTA</div><div class="print-text">${escapeHtml(record.reason || "No registrado")}</div>
      <div class="print-section-title">ANAMNESIS</div><div class="print-text">${escapeHtml(record.anamnesis || "No registrada")}</div>
      <div class="print-section-title">EXAMEN FÍSICO</div>${vitals}
      <div class="print-section-title">EXAMEN POR SISTEMAS</div><table class="print-table"><tbody>${systems}</tbody></table>
      <div class="print-section-title">SIGNOS CLÍNICOS</div><div>${escapeHtml(symptoms)}</div>
      <div class="print-signature"><div><span>Médico veterinario · ${escapeHtml(record.vet || "")}</span></div><div><span>Firma / sello profesional</span></div></div>
    </article>`;
    const medicines = record.medicines || [];
    const medicineRows = medicines.map((item) => `<tr>
      <td>${escapeHtml(item.name || "—")}${item.description ? `<br><small>${escapeHtml(item.description)}</small>` : ""}</td>
      <td>${escapeHtml(item.dose || "—")}${item.volume ? `<br><small>${escapeHtml(`${item.volume} ml por dosis`)}</small>` : ""}</td>
      <td>${escapeHtml(item.frequency ? `${item.frequency} vez/veces al día` : "—")}</td>
      <td>${escapeHtml(item.days ? `${item.days} días` : "—")}</td>
      <td>${escapeHtml(item.route || "—")}</td>
    </tr>`).join("");
    const examRows = (record.exams || []).map((item) => `<tr><td>${escapeHtml(item.name)}</td><td>${escapeHtml(item.group)}</td><td>${escapeHtml(item.vendor)}</td></tr>`).join("");
    const formulaHtml = `<article class="print-sheet">
      <header class="print-header"><div><h1>KAHU VET</h1><p>Medicina · Peluquería · Spa · Cali, Colombia</p></div><span class="print-date">${escapeHtml(formatDate(record.consultDate))}</span></header>
      <h2 class="print-title">FÓRMULA MÉDICA</h2><div class="print-rule"></div>
      ${patient}
      <div class="print-section-title">IMPRESIÓN CLÍNICA / DIFERENCIALES</div><div class="print-text">${escapeHtml(record.differential || "Definida por el médico tratante según examen e historia clínica.")}</div>
      <div class="print-section-title">EXÁMENES SOLICITADOS</div>
      ${examRows ? `<table class="print-table"><thead><tr><th>Examen</th><th>Área</th><th>Laboratorio</th></tr></thead><tbody>${examRows}</tbody></table>` : "<p>No se registraron exámenes.</p>"}
      <div class="print-section-title">PRESCRIPCIÓN MÉDICA</div>
      ${medicineRows ? `<table class="print-table"><thead><tr><th>Medicamento</th><th>Dosis indicada</th><th>Frecuencia</th><th>Duración</th><th>Vía</th></tr></thead><tbody>${medicineRows}</tbody></table>` : "<p>No se registraron medicamentos.</p>"}
      <p class="print-disclaimer">Las dosis e indicaciones de esta fórmula son diligenciadas y verificadas por el médico veterinario tratante.</p>
      <div class="print-section-title">RECOMENDACIONES / CONTROL</div><div>${escapeHtml(record.plan || "No especificado")}</div>
      <div class="print-signature"><div><span>${escapeHtml(record.vet || "")}${record.license ? ` · T.P. ${escapeHtml(record.license)}` : ""}</span></div><div><span>Firma / sello profesional</span></div></div>
    </article>`;
    return historyHtml + formulaHtml;
  }

  function openRecordEditor(record) {
    activeRecord = record;
    $("#document-editor").innerHTML = makePrintHtml(record);
    $("#record-dialog").showModal();
  }

  function downloadDocument() {
    if (!activeRecord) return;
    const content = $("#document-editor").innerHTML;
    const styles = `
      @page { size: A4; margin: 0; }
      body { margin: 0; background: #e9eef2; color: #15191e; font: 10px/1.45 Arial, sans-serif; }
      .document { width: 210mm; margin: 18px auto; background: white; }
      .print-sheet { position: relative; min-height: 297mm; padding: 13mm 15mm; background: white; page-break-after: always; }
      .print-sheet:last-child { page-break-after: auto; }
      .print-header { display: grid; grid-template-columns: 1fr 60px; align-items: center; gap: 10px; padding-bottom: 10px; border-bottom: 1px solid #222; }
      .print-header h1 { margin: 0; text-align: center; font-size: 17px; letter-spacing: .04em; }
      .print-header p { margin: 3px 0 0; text-align: center; font-size: 8px; }
      .print-date { align-self: start; text-align: right; font-size: 8px; }
      .print-title { margin: 12px 0 7px; text-align: center; font-size: 15px; }
      .print-rule { height: 4px; margin: 7px 0; background: #61bf72; }
      .print-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 5px 18px; padding: 7px 0; }
      .print-grid p { margin: 0; }
      .print-section-title { padding: 5px 8px; margin: 12px 0 6px; background: #e8f4e9; font-weight: 700; }
      .print-text { white-space: pre-wrap; overflow-wrap: anywhere; }
      .print-table { width: 100%; border-collapse: collapse; }
      .print-table th, .print-table td { padding: 5px 6px; border: 1px solid #707070; text-align: left; vertical-align: top; }
      .print-table th { background: #f0f3f4; }
      .print-signature { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 45px; text-align: center; }
      .print-signature span { display: block; padding-top: 6px; border-top: 1px solid #555; }
      .print-disclaimer { margin-top: 14px; color: #555; font-size: 8px; }
      @media print { body { background: #fff; } .document { width: auto; margin: 0; } .print-sheet { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
    `;
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Kahu Vet - ${escapeHtml(activeRecord.pet || "Paciente")}</title><style>${styles}</style></head><body><main class="document">${content}</main></body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Kahu-Vet-${(activeRecord.pet || "Paciente").replace(/[^a-z0-9-]/gi, "-")}-${activeRecord.consultDate || "consulta"}.html`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Documento descargado. Puedes editarlo o imprimirlo desde el archivo HTML.", "success");
  }

  function generateClinicalRecord(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const record = collectForm(form);
    const allRecords = records();
    allRecords.push(record);
    if (!writeStore(STORAGE.records, allRecords)) return;
    selectedExams = [];
    $("#selected-exams").replaceChildren();
    renderHome();
    renderHistory();
    showToast("Historia guardada. Revisa y edita los documentos antes de descargarlos.", "success");
    openRecordEditor(record);
  }

  function renderHistory() {
    if (!activeUser) return;
    const items = userRecords();
    const query = $("#history-search").value.trim().toLocaleLowerCase("es");
    const filtered = items.filter((record) => `${record.pet} ${record.owner} ${record.species}`.toLocaleLowerCase("es").includes(query));
    const list = $("#history-results");
    list.replaceChildren();
    $("#history-count-badge").textContent = `${items.length} ${items.length === 1 ? "historia" : "historias"}`;
    if (!filtered.length) {
      list.innerHTML = `<div class="empty-state">${items.length ? "No se encontraron historias con esa búsqueda." : "Aún no hay historias guardadas para esta cuenta."}</div>`;
      return;
    }
    filtered.forEach((record) => {
      const row = document.createElement("article");
      row.className = "history-item";
      row.innerHTML = `<span class="pet-avatar">${speciesIcon(record.species)}</span>
        <div class="history-meta"><strong>${escapeHtml(record.pet || "Paciente")} · ${escapeHtml(record.owner || "Propietario")}</strong>
        <span>${escapeHtml(record.species || "")}${record.breed ? ` · ${escapeHtml(record.breed)}` : ""} · ${escapeHtml(formatDate(record.consultDate))}</span>
        <span class="history-subline">${escapeHtml(record.reason || "Motivo no registrado")}</span></div>
        <div class="history-actions"><button class="button button-secondary open-record" type="button">Abrir</button><button class="button button-primary download-record" type="button">Editar / descargar</button></div>`;
      $(".open-record", row).addEventListener("click", () => showRecord(record));
      $(".download-record", row).addEventListener("click", () => openRecordEditor(record));
      list.append(row);
    });
  }

  function showRecord(record) {
    openRecordEditor(record);
  }

  async function login(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setMessage(form, "");
    const username = form.elements.username.value.trim().toLocaleLowerCase("es");
    const password = form.elements.password.value;
    const user = users().find((item) => item.username.toLocaleLowerCase("es") === username || item.email.toLocaleLowerCase("es") === username);
    if (!user) {
      setMessage(form, "No encontramos una cuenta con ese usuario o correo.");
      return;
    }
    try {
      if (!(await passwordMatches(password, user))) {
        setMessage(form, "La contraseña no es correcta.");
        return;
      }
      form.reset();
      enterWellbeing(user);
    } catch (error) {
      console.error("No se pudo validar la contraseña", error);
      setMessage(form, error.message || "No fue posible validar la contraseña.");
    }
  }

  async function register(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setMessage(form, "");
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const email = String(data.get("email")).trim().toLocaleLowerCase("es");
    const allUsers = users();
    if (allUsers.some((user) => user.email.toLocaleLowerCase("es") === email)) {
      setMessage(form, "Ya existe una cuenta con este correo.");
      return;
    }
    try {
      if (!(await registrationKeyMatches(String(data.get("adminKey"))))) {
        setMessage(form, "La clave administrativa no es correcta. No se creó la cuenta.");
        return;
      }
    } catch (error) {
      console.error("No se pudo validar la clave administrativa", error);
      setMessage(form, error.message || "No fue posible validar la clave administrativa.");
      return;
    }
    const password = String(data.get("password"));
    if (password !== String(data.get("confirmPassword"))) {
      setMessage(form, "Las contraseñas no coinciden.");
      return;
    }
    const username = email.split("@")[0];
    if (allUsers.some((user) => user.username.toLocaleLowerCase("es") === username.toLocaleLowerCase("es"))) {
      setMessage(form, "El usuario derivado del correo ya está ocupado. Usa otro correo o cambia el usuario después del registro.");
      return;
    }
    try {
      const credentials = await hashPassword(password);
      const user = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        username,
        email,
        role: String(data.get("role")),
        fullName: String(data.get("fullName") || "").trim(),
        degree: String(data.get("degree") || "").trim(),
        license: String(data.get("license") || "").trim(),
        passwordSalt: credentials.salt,
        passwordHash: credentials.hash,
        passwordIterations: credentials.iterations
      };
      if (!writeStore(STORAGE.users, [...allUsers, user])) return;
      form.reset();
      toggleDoctorFields();
      setAuthTab("login");
      setMessage($("#login-form"), "Cuenta creada. Ingresa con tu usuario y contraseña.", true);
    } catch (error) {
      console.error("No se pudo crear la cuenta", error);
      setMessage(form, error.message || "No fue posible crear la cuenta.");
    }
  }

  async function updatePassword(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const current = form.elements.currentPassword.value;
    const next = form.elements.newPassword.value;
    if (next !== form.elements.confirmPassword.value) {
      showToast("La nueva contraseña y su confirmación no coinciden.", "error");
      return;
    }
    try {
      if (!(await passwordMatches(current, activeUser))) {
        showToast("La contraseña actual no es correcta.", "error");
        return;
      }
      const credentials = await hashPassword(next);
      const allUsers = users().map((user) => user.id === activeUser.id
        ? { ...user, passwordSalt: credentials.salt, passwordHash: credentials.hash, passwordIterations: credentials.iterations }
        : user);
      if (!writeStore(STORAGE.users, allUsers)) return;
      activeUser = allUsers.find((user) => user.id === activeUser.id);
      form.reset();
      showToast("Contraseña actualizada.", "success");
    } catch (error) {
      console.error("No se pudo cambiar la contraseña", error);
      showToast(error.message || "No fue posible cambiar la contraseña.", "error");
    }
  }

  function updateUsername(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const username = form.elements.username.value.trim();
    if (users().some((user) => user.id !== activeUser.id && user.username.toLocaleLowerCase("es") === username.toLocaleLowerCase("es"))) {
      showToast("Ese usuario ya está en uso.", "error");
      return;
    }
    const updated = users().map((user) => user.id === activeUser.id ? { ...user, username } : user);
    if (!writeStore(STORAGE.users, updated)) return;
    activeUser = updated.find((user) => user.id === activeUser.id);
    $("#user-name").textContent = activeUser.fullName || activeUser.username;
    $("#welcome-title").textContent = `Hola, ${(activeUser.fullName || activeUser.username).split(" ")[0]} 👋`;
    showToast("Usuario actualizado.", "success");
  }

  function logout() {
    sessionStorage.removeItem(STORAGE.session);
    activeUser = null;
    setScreen("auth");
    setAuthTab("login");
  }

  function handleWellbeing(event) {
    event.preventDefault();
    const mood = new FormData(event.currentTarget).get("mood");
    if (!mood) return;
    const lastQuote = readStore(STORAGE.lastQuote, "");
    const availableQuotes = quotes.filter((item) => item !== lastQuote);
    const quote = availableQuotes[Math.floor(Math.random() * availableQuotes.length)];
    writeStore(STORAGE.lastQuote, quote);
    $("#daily-quote").textContent = `“${quote}”`;
    $("#quote-author").textContent = "— Equipo Kahu Vet";
    $("#quote-dialog").showModal();
  }

  function addSelectedExam() {
    const value = $("#exam-select").value;
    if (!value) {
      showToast("Selecciona un examen antes de agregarlo.", "error");
      return;
    }
    const index = Number(value);
    if (!selectedExams.includes(index)) selectedExams.push(index);
    renderSelectedExams();
    $("#exam-select").value = "";
  }

  function renderSelectedExams() {
    const container = $("#selected-exams");
    container.replaceChildren();
    selectedExams.forEach((index) => {
      const item = prices[index];
      if (!item) return;
      const chip = document.createElement("span");
      chip.className = "exam-chip";
      const name = document.createElement("span");
      name.textContent = `${item.name} · ${formatMoney(item.price)}`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.setAttribute("aria-label", `Quitar ${item.name}`);
      remove.textContent = "×";
      remove.addEventListener("click", () => {
        selectedExams = selectedExams.filter((selected) => selected !== index);
        renderSelectedExams();
      });
      chip.append(name, remove);
      container.append(chip);
    });
  }

  function init() {
    $$("[data-auth-tab]").forEach((button) => button.addEventListener("click", () => setAuthTab(button.dataset.authTab)));
    $("#register-role").addEventListener("change", toggleDoctorFields);
    $("#login-form").addEventListener("submit", login);
    $("#register-form").addEventListener("submit", register);
    $("#wellbeing-form").addEventListener("submit", handleWellbeing);
    $("#quote-continue").addEventListener("click", () => {
      $("#quote-dialog").close();
      openApp();
    });
    $$("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => $(`#${button.dataset.closeDialog}`).close()));
    $$("[data-view]").forEach((button) => button.addEventListener("click", () => showView(button.dataset.view)));
    $$("[data-view-link]").forEach((link) => link.addEventListener("click", (event) => {
      event.preventDefault();
      showView(link.dataset.viewLink);
    }));
    $("#mobile-menu").addEventListener("click", () => $(".sidebar").classList.toggle("open"));
    $("#logout-button").addEventListener("click", logout);
    $("#logout-button-settings").addEventListener("click", logout);
    $("#medical-form").addEventListener("submit", generateClinicalRecord);
    $("#medical-form").addEventListener("change", (event) => {
      if (event.target.name === "species" || event.target.name === "breed" || event.target.name === "symptoms") updateClinicalSupport();
    });
    $("#add-medicine").addEventListener("click", addMedicineRow);
    $("#add-exam").addEventListener("click", addSelectedExam);
    $("#price-search").addEventListener("input", renderPrices);
    $("#price-category").addEventListener("change", renderPrices);
    $("#history-search").addEventListener("input", renderHistory);
    $("#username-form").addEventListener("submit", updateUsername);
    $("#password-form").addEventListener("submit", updatePassword);
    $("#admin-key-form").addEventListener("submit", updateAdminKey);
    $("#record-download").addEventListener("click", downloadDocument);

    if (!prices.length) showToast("No se cargó la lista de precios. Verifica que precios.js esté junto a index.html.", "error");
    const sessionId = sessionStorage.getItem(STORAGE.session);
    if (sessionId) {
      activeUser = users().find((user) => user.id === sessionId) || null;
      if (activeUser) {
        openApp();
        return;
      }
      sessionStorage.removeItem(STORAGE.session);
    }
    setScreen("auth");
  }

  init();
})();
