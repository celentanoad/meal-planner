// generator.js
// Pure functions: pick meals, score fresh-ingredient overlap, build the grocery list.
// Uses the INGREDIENTS and RECIPES globals from data/*.js.

function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

function planIds(plan) {
  return [...plan.batch, ...plan.nocook];
}

function pairs(list) {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) out.push([list[i], list[j]]);
  }
  return out;
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// Score a week (array of recipe ids). Lower is better:
// fewer orphans first, then fewer distinct fresh ingredients.
// An orphan is a fresh, non-optional ingredient that only one meal uses.
function scoreWeek(ids) {
  const fresh = {}; // ingredient id -> { meals: Set, required: boolean }
  for (const id of ids) {
    for (const ing of recipeById(id).ingredients) {
      if (INGREDIENTS[ing.id]?.category !== "fresh") continue;
      const f = (fresh[ing.id] ??= { meals: new Set(), required: false });
      f.meals.add(id);
      if (!ing.optional) f.required = true;
    }
  }
  let orphans = 0;
  let distinct = 0;
  for (const f of Object.values(fresh)) {
    if (!f.required) continue;
    distinct++;
    if (f.meals.size === 1) orphans++;
  }
  return { orphans, distinct };
}

function compareScores(a, b) {
  return a.orphans - b.orphans || a.distinct - b.distinct;
}

// Try every 2 batch + 2 no-cook combination, keep those tied for the fewest
// orphans, and pick one at random.
function generatePlan() {
  const ofType = (type) => RECIPES.filter((r) => r.type === type).map((r) => r.id);
  let best = Infinity;
  let pool = [];
  for (const batch of pairs(ofType("batch"))) {
    for (const nocook of pairs(ofType("nocook"))) {
      const { orphans } = scoreWeek([...batch, ...nocook]);
      if (orphans < best) {
        best = orphans;
        pool = [];
      }
      if (orphans === best) pool.push({ batch: [...batch], nocook: [...nocook] });
    }
  }
  return pickRandom(pool);
}

// Pick a replacement for plan[type][index]. `seen` holds recipe ids already
// shown in that slot this visit; unseen ones are tried first.
// Returns the new recipe id, or null if no other recipe of that type exists.
function refreshMeal(plan, type, index, seen) {
  const inPlan = new Set(planIds(plan));
  const candidates = RECIPES.filter((r) => r.type === type && !inPlan.has(r.id)).map((r) => r.id);
  if (!candidates.length) return null;
  const unseen = candidates.filter((id) => !seen.has(id));
  const options = unseen.length ? unseen : candidates;

  let best = null;
  let pool = [];
  for (const id of options) {
    const trial = { ...plan, [type]: [...plan[type]] };
    trial[type][index] = id;
    const score = scoreWeek(planIds(trial));
    const cmp = best ? compareScores(score, best) : -1;
    if (cmp < 0) {
      best = score;
      pool = [];
    }
    if (cmp <= 0) pool.push(id);
  }
  return pickRandom(pool);
}

// ---------- Grocery list ----------

const FRACTIONS = { 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾" };

function formatQty(q) {
  const whole = Math.floor(q);
  const frac = Math.round((q - whole) * 100) / 100;
  if (frac in FRACTIONS) return (whole || "") + FRACTIONS[frac] || "0";
  return String(Math.round(q * 100) / 100);
}

function pluralUnit(unit) {
  if (unit === "oz") return unit;
  if (/(ch|sh|s|x)$/.test(unit)) return unit + "es";
  return unit + "s";
}

// If every use is a batch use with a qty in the same unit, return the total.
function totalFor(uses) {
  if (!uses.length) return null;
  const unit = uses[0].unit;
  if (!uses.every((u) => typeof u.qty === "number" && u.unit === unit)) return null;
  const sum = uses.reduce((n, u) => n + u.qty, 0);
  return `${formatQty(sum)} ${sum > 1 ? pluralUnit(unit) : unit}`;
}

// Total for the copied list. Like totalFor, but when some uses have no countable
// amount (no-cook meals, "for topping"), it totals the rest and adds a "+",
// e.g. "5+ cans". Returns null if nothing can be counted.
function copyTotalFor(uses) {
  const counted = uses.filter((u) => typeof u.qty === "number");
  const total = totalFor(counted);
  if (!total || counted.length === uses.length) return total;
  const { unit } = counted[0];
  const sum = counted.reduce((n, u) => n + u.qty, 0);
  return `${formatQty(sum)}+ ${sum >= 1 ? pluralUnit(unit) : unit}`;
}

// Build the grocery list for a plan. Returns rows grouped by section, in
// catalog order. Each row: { id, name, category, total, copyTotal, uses: [text] }.
function buildGroceryList(plan, addedStaples = []) {
  const catalogOrder = Object.keys(INGREDIENTS);
  const rows = {};
  for (const rid of planIds(plan)) {
    const recipe = recipeById(rid);
    for (const ing of recipe.ingredients) {
      const info = INGREDIENTS[ing.id];
      if (!info) continue;
      const row = (rows[ing.id] ??= {
        id: ing.id,
        name: info.name,
        category: info.category,
        required: false,
        rawUses: [],
      });
      const isBatch = recipe.type === "batch";
      row.rawUses.push({
        text: isBatch ? `${recipe.name}: ${ing.amount}` : recipe.name,
        qty: isBatch ? ing.qty : undefined,
        unit: ing.unit,
      });
      if (!ing.optional) row.required = true;
    }
  }

  const all = Object.values(rows)
    .sort((a, b) => catalogOrder.indexOf(a.id) - catalogOrder.indexOf(b.id))
    .map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      required: r.required,
      total: totalFor(r.rawUses),
      copyTotal: copyTotalFor(r.rawUses),
      uses: r.rawUses.map((u) => u.text),
    }));

  const staples = all.filter((r) => r.category === "staple");
  // Keep added staples listed even if no meal uses them now, so they can be removed.
  for (const id of addedStaples) {
    if (!rows[id] && INGREDIENTS[id]) {
      staples.push({ id, name: INGREDIENTS[id].name, category: "staple", required: true, total: null, copyTotal: null, uses: [] });
    }
  }
  const needed = (cat) => all.filter((r) => r.required && r.category === cat);

  return {
    shelf: [...needed("frozen"), ...needed("shelf"), ...staples.filter((s) => addedStaples.includes(s.id))],
    fresh: needed("fresh"),
    optional: all.filter((r) => !r.required && r.category !== "staple"),
    staples,
  };
}

// Ids of every row that can be checked off.
function listIds(list) {
  return [...list.shelf, ...list.fresh, ...list.optional].map((r) => r.id);
}

// Plain text of the unchecked items, with total amounts but not meal names.
function groceryText(list, checked) {
  const done = new Set(checked);
  const parts = [];
  let count = 0;
  const sections = [
    ["Frozen & shelf-stable", list.shelf],
    ["Fresh", list.fresh],
    ["Optional", list.optional],
  ];
  for (const [title, rows] of sections) {
    const left = rows.filter((r) => !done.has(r.id));
    if (!left.length) continue;
    count += left.length;
    parts.push(title + "\n" + left.map((r) => `- ${r.name}${r.copyTotal ? ` — ${r.copyTotal}` : ""}`).join("\n"));
  }
  return { text: parts.join("\n\n"), count };
}
