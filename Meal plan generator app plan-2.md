# Meal plan generator app plan

Dec 14, 2026 · @Alanna Celentano

The app is a single page built from a few plain JavaScript files, with no build step, server or database. One button generates a week: 2 batch meals and 2 no-cook meals, chosen so that fresh ingredients get shared between meals. A grocery list you can check off and copy is built from those meals, and everything is saved in the browser's localStorage.

## How it works for you

1. Open the site and tap **Generate my plan**.
2. Four meal cards appear: Batch 1, Batch 2, No-cook 1 and No-cook 2. Each card has its ingredients, its steps and a ↻ button.
3. Tap ↻ on any card to swap that meal for a different one. The other three stay as they are.
4. Switch the toggle at the top from **Meals** to **Grocery list**.
5. Tap items to check them off as you shop. Tap **Copy unchecked** to paste what's left into your notes app.
6. Close the tab whenever you want. When you come back, the same plan and checkmarks are still there until you generate a new plan.

## Files

| File | What's in it |
| --- | --- |
| `index.html` | The page shell plus script tags for the files below |
| `styles.css` | Mobile-first styles |
| `data/ingredients.js` | The ingredient catalog: one entry per ingredient, with its name and category |
| `data/recipes.js` | One object per recipe, referring to ingredients by id |
| `generator.js` | Pure functions that pick meals, score overlap and build the grocery list |
| `app.js` | State, localStorage, rendering and button handlers |

Use plain `<script>` tags, which create global variables, instead of ES modules. That way you can open `index.html` straight from your computer while you build it. Host it on GitHub Pages or Netlify (by dragging the folder in) so it works on your phone.

## Data: ingredients and recipes

Recipes point to ingredients by **id** instead of typing out the name. This is what lets the app merge the same ingredient across meals (for example, Greek yogurt used in both the stew and the smoothie) and score how much the meals overlap.

```js
// data/ingredients.js
// category: "frozen" | "shelf" | "fresh" | "staple"
const INGREDIENTS = {
  frozenSpinach: { name: "Frozen chopped spinach", category: "frozen" },
  sweetPotato:   { name: "Frozen sweet potato cubes", category: "frozen" },
  chickpeas:     { name: "Chickpeas (can)", category: "shelf" },
  tvp:           { name: "TVP", category: "shelf" },
  tofu:          { name: "Extra-firm tofu", category: "fresh" },
  greekYogurt:   { name: "Greek yogurt", category: "fresh" },
  avocado:       { name: "Avocado", category: "fresh" },
  soySauce:      { name: "Soy sauce", category: "staple" },
};
```

```js
// data/recipes.js
const RECIPES = [
  {
    id: "peanut-stew",
    type: "batch",                 // "batch" or "nocook"
    name: "Peanut sweet potato and chickpea stew",
    meta: "One pot · 25 min · 3 servings · ~20 g protein",
    ingredients: [
      { id: "sweetPotato", amount: "2 cups", qty: 2, unit: "cup" },
      { id: "blackBeans",  amount: "1 can",  qty: 1, unit: "can" },
      { id: "greekYogurt", amount: "for topping" },
      { id: "soySauce",    amount: "1 tbsp" },
      { id: "avocado",     amount: "sliced, on top", optional: true },
    ],
    steps: [
      "Cook the peppers, onions, garlic and spices in a little oil for 3 min.",
      "Add the sweet potato, beans, tomatoes and broth and simmer for 15 min.",
    ],
    serve: "On its own or over a rice pouch, with Greek yogurt and hot sauce.",
  },
];
```

- **Categories:** `fresh` means anything you buy cold that isn't frozen: yogurt, cottage cheese, ricotta, tofu, tempeh, eggs, cheese, milk, hummus and Field Roast. These get their own grocery section, and every one of them counts toward the overlap rule. `frozen` and `shelf` go together in the first section. `staple` is for things you keep on hand, like spices, oils, soy sauce and peanut butter.
- **Optional:** `optional: true` marks extras like avocado, jalapeños or pickled onions. They show in the "Optional fresh extras" section at the bottom and don't count toward overlap.
- **One row per ingredient:** an ingredient appears once on the grocery list, however many meals use it. This only works if every recipe uses the same id for it (`blackBeans`), so reuse ids rather than creating near-duplicates.
- **Amounts:** for a batch meal, the row shows that meal's amount. For a no-cook meal, it shows only the meal's name, with no amount and nothing multiplied. For example: **Black beans — 2 cans** (Stew: 1 can · Tacos: 1 can), and **Greek yogurt** (Stew: for topping · Smoothie).
- **Totals:** in batch recipes, add `qty` and `unit` wherever the amount can be counted. If every use of an ingredient is a batch use with a `qty` in the same `unit`, the row shows the total, adding an "s" when it's more than 1. Otherwise it shows only the per-meal list. No-cook ingredients need only an `id`, with no amount.
- **Check on load:** when the page loads, have `app.js` confirm that every ingredient id in `RECIPES` exists in `INGREDIENTS`, and log an error if not. This catches typos when you add recipes.
- **Starting library:** the 6 batch meals and 6 no-cook meals from your 3-meal-plan doc. That gives 225 possible weeks, and you can add more recipes at any time.

## Picking meals that share fresh ingredients

The goal is that no fresh ingredient gets bought for just one meal. If one dish uses yogurt, another dish should use it too.

- **Orphan:** a fresh, non-optional ingredient that only one of the 4 meals uses.
- **Score for a week:** first, fewer orphans is better. If two weeks tie on orphans, the one with fewer distinct fresh ingredients wins.

**Generate plan:**

1. List every combination of 2 batch meals and 2 no-cook meals. With a small library, this is quick to do in full.
2. Score each combination and keep the ones that tie for the fewest orphans.
3. Pick one of those at random, so you get variety each time. A meal from last week is allowed to come up again.

**Refresh one meal:**

1. Look at every recipe of the same type that isn't already in the plan.
2. For each one, score the week as it would be with that recipe swapped in.
3. Pick at random from the candidates with the best score.
4. Remember which recipes you've already seen in that slot during this visit, so tapping ↻ again moves through new options before repeating any.

If no swap avoids an orphan, still make the swap. The grocery list will simply have that item once.

## Grocery list

The list is built from the 4 meals. Each ingredient gets one row, showing the total and which meals use it.

1. **Frozen and shelf-stable:** frozen items first, then shelf-stable items, then any pantry staples you added (labeled "staple").
2. **Fresh:** non-optional fresh ingredients.
3. **Optional fresh extras:** optional ingredients, at the bottom.
4. **Pantry staples:** collapsed by default. Open it to see every staple the 4 meals use. Tap **Add** on any one you're out of to put it on the list, or tap **Remove** to take it back off. Staples you add can be checked off and are included in the copy. Staples you don't add are left out of the copy.

**New plan** rebuilds the whole list from the new meals and clears every check and every added staple. **Refreshing one meal** also rebuilds the list but keeps your checks and added staples for items that are still on it.

Tapping a row toggles its check, which shows a strikethrough and dims the row. Checks are saved by ingredient id.

**Copy unchecked** builds plain text and writes it with `navigator.clipboard.writeText`, then shows a "Copied 12 items" message. If the clipboard isn't available (for example, when the file is opened locally), fall back to selecting the text in a hidden textarea. The copied text keeps names only, so it pastes cleanly into notes:

```text
Frozen & shelf-stable
- Frozen sweet potato cubes
- Chickpeas (can)

Fresh
- Extra-firm tofu
- Greek yogurt

Optional
- Avocado
```

## Saved state (localStorage)

Store everything under one key, `mealPlanner.v1`. Read it on load inside a try/catch, and if the saved data is broken, start fresh.

```js
{
  plan: { batch: ["peanut-stew", "taco-tvp"], nocook: ["edamame-toast", "parfait"] },
  checked: ["tofu", "chickpeas"],   // ingredient ids
  addedStaples: ["soySauce"],       // staples you added to the list
  view: "meals"                     // or "grocery"
}
```

- **Generate plan:** make the new plan right away, without a confirmation step. Rebuild the grocery list and clear both `checked` and `addedStaples`.
- **Refresh a meal:** swap that one id and rebuild the list. Drop any checks for items that are no longer on it, but keep `addedStaples`, since you chose to add those.
- **Every change:** save the state, then redraw the page. The app is small enough that redrawing everything is fine.

## Screens

- **Start:** the app name and one large **Generate my plan** button.
- **Header (after a plan exists):** a Meals / Grocery list toggle and a **New plan** button.
- **Meals:** 4 cards. Each one shows the name, the meta line, the ingredients with amounts, steps in a collapsible section, the serving note, and ↻.
- **Grocery list:** the sections above, with tappable rows and a **Copy unchecked** button at the top.

## Build order

- [ ] Write `ingredients.js` and enter the 12 recipes from your 3-meal-plan doc into `recipes.js`
- [ ] Write the generator functions and test them in the browser console
- [ ] Build the start screen, meal cards and **Generate my plan**
- [ ] Add ↻ refresh on each card
- [ ] Build the grocery view with sections, totals, tap-to-check and the pantry staples section with Add
- [ ] Save and load with localStorage
- [ ] Add **Copy unchecked**
- [ ] Style it for mobile, test on your phone, and host it on GitHub Pages or Netlify
