(() => {
  const { categories, shops, items, goals, projects, resources, tips } = window.HUB;
  const byId = Object.fromEntries(items.map(i => [i.id, i]));
  const projById = Object.fromEntries(projects.map(p => [p.id, p]));
  const goalById = Object.fromEntries(goals.map(g => [g.id, g]));
  const $ = s => document.querySelector(s);
  const fmt = n => `${Math.round(n).toLocaleString("pl-PL")} zł`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LEVEL = { 1: "start", 2: "średni", 3: "zaawansowany" };
  const tierTotal = t => t.items.reduce((s, id) => s + byId[id].price, 0);

  // ── storage (per-przeglądarka, z zabezpieczeniem) ──
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  // ── mój zestaw ──
  let kit = store.get("rzg-kit", []).filter(id => byId[id]);
  const inKit = id => kit.includes(id);
  function toggleKit(id) {
    kit = inKit(id) ? kit.filter(x => x !== id) : [...kit, id];
    saveKit();
  }
  function addMany(ids) {
    ids.forEach(id => { if (!inKit(id)) kit.push(id); });
    saveKit(); openDrawer();
  }
  function saveKit() {
    store.set("rzg-kit", kit);
    renderKit();
    renderGrid();
    const btn = $("#kitOpen"); btn.classList.remove("bump"); void btn.offsetWidth; btn.classList.add("bump");
  }
  function renderKit() {
    $("#kitCount").textContent = kit.length;
    const total = kit.reduce((s, id) => s + byId[id].price, 0);
    $("#kitTotal").textContent = fmt(total);
    $("#kitList").innerHTML = kit.length ? kit.map(id => {
      const it = byId[id];
      return `<li><span>${categories[it.cat].icon}</span><span class="kn">${esc(it.name)}</span><span class="price">${fmt(it.price)}</span>
        <button class="icon-btn" data-remove="${id}" aria-label="Usuń ${esc(it.name)}">✕</button></li>`;
    }).join("") : `<li class="empty-kit">Pusto. Dodawaj sprzęt z katalogu przyciskiem „+ zestaw”.</li>`;
  }
  const openDrawer = () => { $("#drawer").classList.add("open"); $("#scrim").classList.add("open"); $("#drawer").setAttribute("aria-hidden", "false"); };
  const closeDrawer = () => { $("#drawer").classList.remove("open"); $("#scrim").classList.remove("open"); $("#drawer").setAttribute("aria-hidden", "true"); };
  $("#kitOpen").onclick = openDrawer;
  $("#kitClose").onclick = closeDrawer;
  $("#scrim").onclick = closeDrawer;
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeDrawer(); });
  $("#kitList").onclick = e => { const id = e.target.dataset.remove; if (id) toggleKit(id); };
  $("#kitClear").onclick = () => { kit = []; saveKit(); };
  $("#kitCopy").onclick = async () => {
    const total = kit.reduce((s, id) => s + byId[id].price, 0);
    const text = ["Mój zestaw robotyczny", ...kit.map(id => `- ${byId[id].name} — ~${fmt(byId[id].price)} — ${byId[id].url}`), `Razem: ~${fmt(total)}`].join("\n");
    const btn = $("#kitCopy");
    try { await navigator.clipboard.writeText(text); btn.textContent = "Skopiowano ✓"; }
    catch { btn.textContent = "Nie udało się"; }
    setTimeout(() => (btn.textContent = "Kopiuj listę"), 1600);
  };

  // ── hero ──
  $("#heroStats").innerHTML = [
    [items.length, "pozycji w katalogu"],
    [items.filter(i => i.open).length, "projektów open-hardware"],
    [fmt(byId.so101.price), "para ramion SO-101 do imitation learningu"],
    ["0 zł", "żeby zacząć w symulacji"],
  ].map(([b, s]) => `<div class="stat"><b>${b}</b><span>${s}</span></div>`).join("");

  // ── dopasowanie do celu ──
  const BUDGETS = [0, 500, 1000, 1500, 2000, 3000, 5000, 7500, 10000, 15000, 25000, 40000, Infinity];
  let goalId = store.get("rzg-goal", "manip");
  if (!goalById[goalId]) goalId = "manip";
  let manualTier = null;
  const budgetEl = $("#budget");
  budgetEl.value = store.get("rzg-budget", 5);

  $("#goals").innerHTML = goals.map(g => `
    <button class="goal" role="tab" data-goal="${g.id}">
      <span class="gi">${g.icon}</span><h3>${esc(g.name)}</h3><p>${esc(g.desc)}</p>
    </button>`).join("");
  $("#goals").onclick = e => {
    const b = e.target.closest("[data-goal]"); if (!b) return;
    goalId = b.dataset.goal; manualTier = null; store.set("rzg-goal", goalId); renderPlan();
  };
  budgetEl.oninput = () => { manualTier = null; store.set("rzg-budget", +budgetEl.value); renderPlan(); };

  function renderPlan() {
    const budget = BUDGETS[+budgetEl.value];
    $("#budgetOut").textContent = budget === Infinity ? "bez limitu" : budget === 0 ? "0 zł" : `do ${fmt(budget)}`;
    document.querySelectorAll(".goal").forEach(b => b.setAttribute("aria-selected", b.dataset.goal === goalId));

    const g = goalById[goalId];
    const totals = g.tiers.map(tierTotal);
    let auto = -1;
    totals.forEach((t, i) => { if (t <= budget && (auto < 0 || t >= totals[auto])) auto = i; });
    const fits = auto >= 0;
    const idx = manualTier ?? (fits ? auto : 0);
    const tier = g.tiers[idx];
    const total = totals[idx];

    const rows = tier.items.map(id => {
      const it = byId[id];
      return `<li><span class="ki">${categories[it.cat].icon}</span>
        <span class="kn"><a href="#item-${id}" data-jump="${id}">${esc(it.name)}</a><small>${categories[it.cat].label} · ${LEVEL[it.level]}</small></span>
        <span class="price">${fmt(it.price)}</span></li>`;
    }).join("");

    const over = total > budget;
    $("#plan").innerHTML = `
      <div class="panel">
        <h3>${g.icon} ${esc(g.name)}</h3>
        <div class="tier-tabs">${g.tiers.map((t, i) => `<button class="tier-tab ${totals[i] > budget ? "over" : ""}" data-tier="${i}" aria-pressed="${i === idx}">${esc(t.name)}<small>${fmt(totals[i])}</small></button>`).join("")}</div>
        ${tier.items.length ? `<ul class="kit-rows">${rows}</ul>` : `<p class="note">Nie potrzebujesz sprzętu. Wszystko poniżej działa w przeglądarce lub na laptopie.</p>`}
        <div class="sum-row">
          <span>Razem ok. <b>${fmt(total)}</b></span>
          ${tier.items.length ? `<button class="btn primary small" id="addTier">+ dodaj wszystko do zestawu</button>` : ""}
        </div>
        ${over ? `<p class="over-note">${fits ? "Ten wariant przekracza budżet." : "Najtańszy wariant przekracza budżet — rozważ start w symulacji lub rynek wtórny."}</p>` : ""}
        <p class="note">${esc(tier.note)}</p>
      </div>
      <div class="panel">
        <h4>Pierwsze kroki</h4>
        <ol class="steps">${g.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
        <h4>Oprogramowanie</h4>
        <div class="pills">${g.software.map(s => `<span class="pill">${esc(s)}</span>`).join("")}</div>
        <h4>Podpatrz</h4>
        ${g.projects.map(pid => projById[pid]).filter(Boolean).map(p => `<a class="mini-proj" href="${p.url}" target="_blank" rel="noopener"><b>${esc(p.name)} ↗</b><span>${esc(p.cost)} · ${esc(p.tags.join(", "))}</span></a>`).join("")}
      </div>`;

    $("#plan").querySelectorAll("[data-tier]").forEach(b => b.onclick = () => { manualTier = +b.dataset.tier; renderPlan(); });
    const add = $("#addTier"); if (add) add.onclick = () => addMany(tier.items);
  }

  $("#plan").addEventListener("click", e => {
    const id = e.target.closest("[data-jump]")?.dataset.jump; if (!id) return;
    e.preventDefault();
    state.cat = "all"; $("#search").value = ""; $("#maxPrice").value = "Infinity"; $("#level").value = "0"; $("#openOnly").checked = false;
    renderChips(); renderGrid();
    const el = document.getElementById(`item-${id}`);
    if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.animate([{ boxShadow: "0 0 0 4px var(--accent)" }, { boxShadow: "0 0 0 0 transparent" }], { duration: 1600 }); }
  });

  // ── katalog ──
  const state = { cat: "all" };
  function renderChips() {
    const counts = items.reduce((m, i) => (m[i.cat] = (m[i.cat] || 0) + 1, m), {});
    const all = [["all", "Wszystko", items.length], ...Object.entries(categories).map(([k, c]) => [k, `${c.icon} ${c.label}`, counts[k] || 0])];
    $("#catChips").innerHTML = all.map(([k, label, n]) => `<button class="chip" data-cat="${k}" aria-pressed="${state.cat === k}">${label}<span class="n">${n}</span></button>`).join("");
  }
  $("#catChips").onclick = e => { const b = e.target.closest("[data-cat]"); if (!b) return; state.cat = b.dataset.cat; renderChips(); renderGrid(); };
  ["#search", "#maxPrice", "#level", "#openOnly", "#sort"].forEach(s => $(s).addEventListener("input", renderGrid));

  const catOrder = Object.keys(categories);
  function renderGrid() {
    const q = $("#search").value.trim().toLowerCase();
    const max = +$("#maxPrice").value;
    const lvl = +$("#level").value;
    const openOnly = $("#openOnly").checked;
    const sort = $("#sort").value;
    let list = items.filter(i =>
      (state.cat === "all" || i.cat === state.cat) && i.price <= max && (!lvl || i.level === lvl) && (!openOnly || i.open) &&
      (!q || [i.name, i.blurb, ...i.tags, categories[i.cat].label].join(" ").toLowerCase().includes(q)));
    if (sort === "asc") list.sort((a, b) => a.price - b.price);
    else if (sort === "desc") list.sort((a, b) => b.price - a.price);
    else list.sort((a, b) => catOrder.indexOf(a.cat) - catOrder.indexOf(b.cat) || a.price - b.price);

    $("#resultCount").textContent = `${list.length} ${list.length === 1 ? "pozycja" : list.length % 10 >= 2 && list.length % 10 <= 4 && (list.length % 100 < 10 || list.length % 100 >= 20) ? "pozycje" : "pozycji"}`;
    $("#grid").innerHTML = list.length ? list.map(card).join("") : `<div class="empty">Nic nie pasuje do filtrów. Spróbuj poluzować cenę albo poziom.</div>`;
  }
  function card(i) {
    const shopLinks = i.q ? i.shops.map(s => `<a href="${shops[s].url(i.q)}" target="_blank" rel="noopener">${shops[s].label}</a>`).join("") : "";
    return `<article class="card" id="item-${i.id}">
      <div class="card-top">
        <div><div class="card-cat">${categories[i.cat].icon} ${categories[i.cat].label}</div><h3>${esc(i.name)}</h3></div>
        <div class="price">~${fmt(i.price)}<small>orientacyjnie</small></div>
      </div>
      <div class="badges"><span class="badge l${i.level}">${LEVEL[i.level]}</span>${i.open ? `<span class="badge open">open-source</span>` : ""}</div>
      <p>${esc(i.blurb)}</p>
      <div class="tag">${i.tags.map(t => `#${esc(t)}`).join("  ")}</div>
      <div class="card-links">
        <a class="official" href="${i.url}" target="_blank" rel="noopener">Strona ↗</a>${shopLinks}
        <button class="add ${inKit(i.id) ? "in" : ""}" data-add="${i.id}">${inKit(i.id) ? "✓ w zestawie" : "+ zestaw"}</button>
      </div>
    </article>`;
  }
  $("#grid").onclick = e => { const id = e.target.closest("[data-add]")?.dataset.add; if (id) toggleKit(id); };

  // ── projekty, zasoby, porady ──
  $("#projects").innerHTML = projects.map(p => `
    <a class="proj" href="${p.url}" target="_blank" rel="noopener">
      <div class="proj-top"><span class="proj-goal">${goalById[p.goal].icon} ${esc(goalById[p.goal].name)}</span><span class="price">${esc(p.cost)}</span></div>
      <h3>${esc(p.name)} ↗</h3><p>${esc(p.desc)}</p>
      <div class="pills">${p.tags.map(t => `<span class="pill">${esc(t)}</span>`).join("")}</div>
    </a>`).join("");
  $("#resources").innerHTML = resources.map(r => `
    <div class="res"><h3>${esc(r.group)}</h3><ul>${r.items.map(x => `<li><a href="${x.url}" target="_blank" rel="noopener">${esc(x.name)} ↗</a><span>${esc(x.note)}</span></li>`).join("")}</ul></div>`).join("");
  $("#tips").innerHTML = tips.map(t => `<div class="tip"><b>${esc(t.t)}</b><p>${esc(t.d)}</p></div>`).join("");

  renderChips(); renderGrid(); renderPlan(); renderKit();
})();
