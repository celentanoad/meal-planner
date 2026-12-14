// app.js
// State, localStorage, rendering and button handlers.

const STORAGE_KEY = "mealPlanner.v1";
const SLOTS = [
  ["batch", 0, "Batch 1"],
  ["batch", 1, "Batch 2"],
  ["nocook", 0, "No-cook 1"],
  ["nocook", 1, "No-cook 2"],
];

const app = document.getElementById("app");
const toastEl = document.getElementById("toast");

const seenBySlot = {}; // recipes already shown in each slot during this visit
const openPanels = new Set(); // which <details> are open, kept across redraws
let state = loadState();

// ---------- Data check ----------

function validateData() {
  for (const r of RECIPES) {
    for (const ing of r.ingredients) {
      if (!INGREDIENTS[ing.id]) {
        console.error(`Recipe "${r.id}" uses unknown ingredient id "${ing.id}"`);
      }
    }
  }
}

// ---------- State ----------

function defaultState() {
  return { plan: null, checked: [], addedStaples: [], view: "meals" };
}

function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!s || !s.plan) return defaultState();
    const planOk = ["batch", "nocook"].every(
      (type) =>
        Array.isArray(s.plan[type]) &&
        s.plan[type].length === 2 &&
        s.plan[type].every((id) => recipeById(id)?.type === type)
    );
    if (!planOk) return defaultState();
    return {
      plan: s.plan,
      checked: Array.isArray(s.checked) ? s.checked : [],
      addedStaples: Array.isArray(s.addedStaples) ? s.addedStaples : [],
      view: s.view === "grocery" ? "grocery" : "meals",
    };
  } catch {
    return defaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the app still works for this visit.
  }
}

function update(change) {
  change();
  saveState();
  render();
}

// ---------- Actions ----------

function newPlan() {
  update(() => {
    state.plan = generatePlan();
    state.checked = [];
    state.addedStaples = [];
    state.view = "meals";
    for (const key in seenBySlot) delete seenBySlot[key];
  });
  window.scrollTo(0, 0);
}

function refreshSlot(type, index) {
  const key = type + index;
  const seen = (seenBySlot[key] ??= new Set());
  seen.add(state.plan[type][index]);
  const id = refreshMeal(state.plan, type, index, seen);
  if (!id) return;
  // Every option has been shown: start a new round.
  if (seen.has(id)) {
    seen.clear();
    seen.add(state.plan[type][index]);
  }
  seen.add(id);

  update(() => {
    state.plan = { ...state.plan, [type]: [...state.plan[type]] };
    state.plan[type][index] = id;
    const onList = new Set(listIds(buildGroceryList(state.plan, state.addedStaples)));
    state.checked = state.checked.filter((c) => onList.has(c));
  });
}

function toggleIn(list, id) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

function toggleCheck(id) {
  update(() => (state.checked = toggleIn(state.checked, id)));
}

function toggleStaple(id) {
  update(() => {
    state.addedStaples = toggleIn(state.addedStaples, id);
    if (!state.addedStaples.includes(id)) state.checked = state.checked.filter((c) => c !== id);
  });
}

async function copyUnchecked() {
  const { text, count } = groceryText(buildGroceryList(state.plan, state.addedStaples), state.checked);
  if (!count) return toast("Nothing left to copy");
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    fallbackCopy(text);
  }
  toast(`Copied ${count} item${count === 1 ? "" : "s"}`);
}

// For when the clipboard API isn't available (e.g. opened as a local file).
function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.className = "offscreen";
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  document.execCommand("copy");
  ta.remove();
}

let toastTimer;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2000);
}

// ---------- Rendering ----------

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function panel(key) {
  return `data-panel="${esc(key)}"${openPanels.has(key) ? " open" : ""}`;
}

function render() {
  if (!state.plan) {
    app.innerHTML = startScreen();
    return;
  }
  app.innerHTML = header() + (state.view === "grocery" ? groceryView() : mealsView());
}

function startScreen() {
  return `
    <div class="start">
      <h1>Meal planner</h1>
      <p>Two batch meals and two no-cook meals that share their fresh ingredients, plus a grocery list.</p>
      <button class="primary big" data-action="generate">Generate my plan</button>
    </div>`;
}

function header() {
  const tab = (view, label) =>
    `<button data-action="view" data-view="${view}" aria-pressed="${state.view === view}">${label}</button>`;
  return `
    <header class="bar">
      <div class="toggle">${tab("meals", "Meals")}${tab("grocery", "Grocery list")}</div>
      <button class="secondary" data-action="generate">New plan</button>
    </header>`;
}

function mealsView() {
  return `<main class="cards">${SLOTS.map(([type, i, label]) =>
    mealCard(recipeById(state.plan[type][i]), type, i, label)
  ).join("")}</main>`;
}

function mealCard(r, type, index, label) {
  const ings = r.ingredients
    .map((ing) => {
      const name = INGREDIENTS[ing.id]?.name ?? ing.id;
      const amount = ing.amount ? ` <span class="amt">${esc(ing.amount)}</span>` : "";
      const opt = ing.optional ? ` <span class="tag">optional</span>` : "";
      return `<li>${esc(name)}${amount}${opt}</li>`;
    })
    .join("");
  const steps = r.steps.map((s) => `<li>${esc(s)}</li>`).join("");
  const source = r.source
    ? `<p class="source">Adapted from <a href="${esc(r.source.url)}" target="_blank" rel="noopener">${esc(r.source.title)}</a></p>`
    : "";
  return `
    <article class="card">
      <div class="card-head">
        <span class="label">${label}</span>
        <button class="icon" data-action="refresh" data-type="${type}" data-index="${index}"
          aria-label="Swap ${esc(r.name)} for a different meal" title="Swap meal">↻</button>
      </div>
      <h2>${esc(r.name)}</h2>
      <p class="meta">${esc(r.meta)}</p>
      <ul class="ings">${ings}</ul>
      <details ${panel("steps-" + r.id)}>
        <summary>Steps</summary>
        <ol class="steps">${steps}</ol>
        ${source}
      </details>
      ${r.serve ? `<p class="serve"><strong>Serve:</strong> ${esc(r.serve)}</p>` : ""}
    </article>`;
}

function groceryView() {
  const list = buildGroceryList(state.plan, state.addedStaples);
  const ids = listIds(list);
  const done = ids.filter((id) => state.checked.includes(id)).length;
  return `
    <main class="grocery">
      <div class="grocery-top">
        <button class="primary" data-action="copy">Copy unchecked</button>
        <span class="count">${done} of ${ids.length} checked</span>
      </div>
      ${grocerySection("Frozen & shelf-stable", list.shelf)}
      ${grocerySection("Fresh", list.fresh)}
      ${grocerySection("Optional fresh extras", list.optional)}
      ${staplesSection(list.staples)}
    </main>`;
}

function grocerySection(title, rows) {
  if (!rows.length) return "";
  return `<section><h2>${title}</h2><ul class="items">${rows.map(groceryRow).join("")}</ul></section>`;
}

function groceryRow(row) {
  const checked = state.checked.includes(row.id);
  const total = row.total ? ` — <b>${esc(row.total)}</b>` : "";
  const tag = row.category === "staple" ? ` <span class="tag">staple</span>` : "";
  const uses = row.uses.length ? `<span class="uses">${row.uses.map(esc).join(" · ")}</span>` : "";
  return `
    <li>
      <button class="item${checked ? " checked" : ""}" data-action="check" data-id="${row.id}"
        role="checkbox" aria-checked="${checked}">
        <span class="box" aria-hidden="true"></span>
        <span class="text"><span class="name">${esc(row.name)}${total}${tag}</span>${uses}</span>
      </button>
    </li>`;
}

function staplesSection(staples) {
  if (!staples.length) return "";
  const rows = staples
    .map((s) => {
      const added = state.addedStaples.includes(s.id);
      return `
        <li class="staple">
          <span class="text"><span class="name">${esc(s.name)}</span>
            ${s.uses.length ? `<span class="uses">${s.uses.map(esc).join(" · ")}</span>` : ""}</span>
          <button class="small${added ? " added" : ""}" data-action="staple" data-id="${s.id}">${added ? "Remove" : "Add"}</button>
        </li>`;
    })
    .join("");
  return `
    <details class="staples" ${panel("staples")}>
      <summary>Pantry staples (${staples.length})</summary>
      <p class="hint">Add any you're out of to put them on the list.</p>
      <ul class="items">${rows}</ul>
    </details>`;
}

// ---------- Events ----------

app.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const { action, id, type, index, view } = btn.dataset;
  if (action === "generate") newPlan();
  else if (action === "view") {
    update(() => (state.view = view));
    window.scrollTo(0, 0);
  } else if (action === "refresh") refreshSlot(type, Number(index));
  else if (action === "check") toggleCheck(id);
  else if (action === "staple") toggleStaple(id);
  else if (action === "copy") copyUnchecked();
});

// Remember which <details> are open so redraws don't collapse them.
app.addEventListener(
  "toggle",
  (e) => {
    const key = e.target.dataset?.panel;
    if (!key) return;
    if (e.target.open) openPanels.add(key);
    else openPanels.delete(key);
  },
  true
);

validateData();
render();
