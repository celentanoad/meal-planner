// data/ingredients.js
// One entry per ingredient. Recipes refer to these by id.
//
// category:
//   "frozen" - bought frozen
//   "shelf"  - shelf-stable (cans, jars, dry goods, bread, tortillas)
//   "fresh"  - anything bought cold that isn't frozen (counts toward overlap)
//   "staple" - things you keep on hand (spices, oils, sauces); shown in the
//              collapsed "Pantry staples" section with an Add button

const INGREDIENTS = {
  // ---------- Frozen ----------
  frozenSpinach:       { name: "Frozen chopped spinach", category: "frozen" },
  frozenOnion:         { name: "Frozen diced onion", category: "frozen" },
  frozenPeppersOnions: { name: "Frozen peppers and onions", category: "frozen" },
  frozenSweetPotato:   { name: "Frozen sweet potato cubes", category: "frozen" },
  frozenBroccoli:      { name: "Frozen broccoli florets", category: "frozen" },
  frozenCauliflower:   { name: "Frozen cauliflower florets", category: "frozen" },
  frozenCorn:          { name: "Frozen corn", category: "frozen" },
  frozenEdamame:       { name: "Frozen shelled edamame", category: "frozen" },
  frozenStirFryVeg:    { name: "Frozen stir-fry vegetable blend", category: "frozen" },
  frozenPotatoes:      { name: "Frozen diced potatoes (unseasoned)", category: "frozen" },
  frozenBerries:       { name: "Frozen mixed berries", category: "frozen" },
  frozenFalafel:       { name: "Frozen falafel", category: "frozen" },
  frozenDumplings:     { name: "Frozen veggie dumplings or potstickers", category: "frozen" },

  // ---------- Shelf-stable ----------
  chickpeas:           { name: "Chickpeas (15-oz can)", category: "shelf" },
  blackBeans:          { name: "Black beans (15-oz can)", category: "shelf" },
  kidneyBeans:         { name: "Kidney beans (15-oz can)", category: "shelf" },
  pintoBeans:          { name: "Pinto beans (15-oz can)", category: "shelf" },
  cannedLentils:       { name: "Lentils (15-oz can)", category: "shelf" },
  redLentils:          { name: "Dry red lentils", category: "shelf" },
  dicedTomatoes:       { name: "Diced tomatoes (14-oz can)", category: "shelf" },
  fireRoastedTomatoes: { name: "Fire-roasted diced tomatoes (14-oz can)", category: "shelf" },
  tomatoSauce:         { name: "Tomato sauce (8-oz can)", category: "shelf" },
  coconutMilk:         { name: "Light coconut milk (13.5-oz can)", category: "shelf" },
  vegBroth:            { name: "Vegetable broth", category: "shelf" },
  ricePouch:           { name: "Microwave brown rice pouches", category: "shelf" },
  quinoaPouch:         { name: "Microwave quinoa pouches", category: "shelf" },
  tvp:                 { name: "TVP (textured vegetable protein)", category: "shelf" },
  soyCurls:            { name: "Soy curls (8-oz bag)", category: "shelf" },
  salsa:               { name: "Jarred salsa", category: "shelf" },
  bbqSauce:            { name: "BBQ sauce", category: "shelf" },
  buffaloSauce:        { name: "Buffalo sauce (like Frank's)", category: "shelf" },
  redCurryPaste:       { name: "Thai red curry paste (vegan)", category: "shelf" },
  tortillas:           { name: "Flour tortillas (taco size)", category: "shelf" },
  bread:               { name: "Whole-grain bread", category: "shelf" },
  pita:                { name: "Pita", category: "shelf" },
  buns:                { name: "Burger buns", category: "shelf" },
  granola:             { name: "Granola", category: "shelf" },
  pickles:             { name: "Pickles", category: "shelf" },

  // ---------- Fresh (bought cold) ----------
  tofu:                { name: "Extra-firm tofu (14-oz block)", category: "fresh" },
  greekYogurt:         { name: "Plain Greek yogurt or skyr (like Siggi's)", category: "fresh" },
  cottageCheese:       { name: "Cottage cheese", category: "fresh" },
  shreddedCheese:      { name: "Shredded cheese", category: "fresh" },
  milk:                { name: "Milk of your choice", category: "fresh" },
  avocado:             { name: "Avocado", category: "fresh" },
  serrano:             { name: "Serrano peppers (or a 4-oz can of diced green chiles)", category: "fresh" },
  jalapenos:           { name: "Jalapeños (fresh or jarred)", category: "fresh" },
  coleslawMix:         { name: "Bagged coleslaw mix", category: "fresh" },
  celery:              { name: "Celery", category: "fresh" },
  hummus:              { name: "Hummus", category: "fresh" },

  // ---------- Pantry staples ----------
  oil:                 { name: "Olive or neutral oil", category: "staple" },
  jarredGarlic:        { name: "Jarred minced garlic", category: "staple" },
  groundGinger:        { name: "Ground ginger", category: "staple" },
  garamMasala:         { name: "Garam masala", category: "staple" },
  cumin:               { name: "Ground cumin", category: "staple" },
  coriander:           { name: "Ground coriander", category: "staple" },
  turmeric:            { name: "Ground turmeric", category: "staple" },
  chiliPowder:         { name: "Chili powder", category: "staple" },
  smokedPaprika:       { name: "Smoked paprika", category: "staple" },
  garlicPowder:        { name: "Garlic powder", category: "staple" },
  redPepperFlakes:     { name: "Red pepper flakes", category: "staple" },
  everythingSeasoning: { name: "Everything bagel seasoning", category: "staple" },
  driedDill:           { name: "Dried dill", category: "staple" },
  soySauce:            { name: "Soy sauce", category: "staple" },
  riceVinegar:         { name: "Rice vinegar", category: "staple" },
  appleCiderVinegar:   { name: "Apple cider vinegar", category: "staple" },
  sesameOil:           { name: "Toasted sesame oil", category: "staple" },
  mapleSyrup:          { name: "Maple syrup", category: "staple" },
  peanutButter:        { name: "Peanut butter", category: "staple" },
  pbPowder:            { name: "PB powder (like PBfit)", category: "staple" },
  tahini:              { name: "Tahini", category: "staple" },
  nutritionalYeast:    { name: "Nutritional yeast", category: "staple" },
  lemonJuice:          { name: "Bottled lemon juice", category: "staple" },
  hotSauce:            { name: "Hot sauce", category: "staple" },
  mayo:                { name: "Mayo", category: "staple" },
  mustard:             { name: "Mustard", category: "staple" },
  cornstarch:          { name: "Cornstarch", category: "staple" },
  oats:                { name: "Rolled oats", category: "staple" },
  chiaSeeds:           { name: "Chia seeds", category: "staple" },
  hempSeeds:           { name: "Hemp seeds", category: "staple" },
  pepitas:             { name: "Pepitas", category: "staple" },
};

if (typeof module !== "undefined") module.exports = INGREDIENTS;
