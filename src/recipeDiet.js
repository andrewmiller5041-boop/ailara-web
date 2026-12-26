// What a recipe can honestly be called, and the filters built on it.
//
// The recipe list carries short tags (GF, DF, SF, NF, Vegan). Some contradict the recipe's own ingredients, so a tag
// only counts when nothing in the name or ingredients conflicts with it. This only ever removes a tag, never adds one:
// a missed recipe is a nuisance, a wrong "free of" claim can hurt someone.

// Each rule: phrases that look like a conflict but are not (removed first), then words that are one.
const RULES = {
  GF: {
    safe: /gluten[- ]free [a-z-]+( [a-z-]+)?|corn tortillas?|rice noodles?|zucchini noodles?|lettuce wraps?|(rice|almond|coconut|chickpea|tapioca) flour|rice paper|rice pasta|sweet potato toast|burrito bowls?|everything bagel( seasoning)?/g,
    bad: /\b(wheat|flour|bread|breadcrumbs|crumbs|panko|toast|bagels?|pita|naan|focaccia|tortillas?|wraps?|burritos?|pasta|spaghetti|penne|rotini|orzo|noodles?|couscous|barley|farro|bulgur|seitan|rye|soba|soy sauce|teriyaki|hoisin|miso|oats?|oatmeal|granola|muffins?|pancake mix|waffle mix|gravy|worcestershire|croutons?|crackers?|bbq|barbecue sauce|beer|malt|sausages?|shakeology|pastry)\b/,
  },
  DF: {
    safe: /(almond|coconut|oat|soy|rice|cashew) (milk|yogurt|creamer|cream)|(peanut|almond|cashew|sunflower|seed|nut|coconut|apple) butter|butter lettuce|dairy[- ]free [a-z-]+|vegan [a-z-]+|(plant[- ]based|plant|pea|hemp|rice) protein( powder)?|cream of tartar/g,
    bad: /\b(milk|yogurt|yoghurt|cheese|butter|buttermilk|cream|whey|casein|ghee|kefir|parmesan|feta|mozzarella|cheddar|gorgonzola|ricotta|paneer|tzatziki|ranch|alfredo|caesar|pesto|chocolate|shakeology|protein powder)\b/,
  },
  SF: {
    safe: /soy[- ]free [a-z-]+|coconut aminos|(pea|hemp|rice) protein( powder)?/g,
    bad: /\b(soy|soybeans?|tofu|tempeh|edamame|miso|tamari|teriyaki|hoisin|mayo|mayonnaise|dijonnaise|ranch|caesar|chocolate|shakeology|protein powder)\b/,
  },
  NF: {
    safe: /coconut|nutmeg|butternut|water chestnuts?|nutritional yeast/g,
    bad: /\b(almonds?|walnuts?|pecans?|cashews?|peanuts?|pistachios?|hazelnuts?|macadamias?|chestnuts?|pine nuts?|nuts?|granola|pesto|nutella|trail mix|shakeology)\b/,
  },
  Vegan: {
    safe: /(almond|coconut|oat|soy|rice|cashew) (milk|yogurt|creamer|cream)|(peanut|almond|cashew|sunflower|seed|nut|coconut|apple) butter|butter lettuce|butternut|(dairy[- ]free|vegan) [a-z-]+|(plant[- ]based|plant|pea|hemp|rice|soy) protein( powder)?|cream of tartar/g,
    bad: /\b(milk|yogurt|cheese|butter|buttermilk|cream|whey|casein|ghee|parmesan|feta|mozzarella|cheddar|eggs?|mayo|mayonnaise|chicken|beef|pork|turkey|ham|sausages?|fish|salmon|tuna|shrimp|tilapia|honey|gelatin|shakeology|protein powder)\b/,
  },
};

// Allergies with no tag of their own are looked for in the ingredients.
const FOUND_IN = {
  'Egg-Free': /\b(eggs?|mayo|mayonnaise|aioli|dijonnaise)\b/,
  'Shellfish-Free': /\b(shrimp|prawns?|crab|lobster|scallops?|oysters?|mussels?|clams?)\b/,
};

const TAG_FOR = { 'Vegan': 'Vegan', 'Gluten-Free': 'GF', 'Dairy-Free': 'DF', 'Soy-Free': 'SF', 'Nut-Free': 'NF' };

const textOf = (recipe) => [recipe.name, ...(recipe.ingredients || [])].join(' | ').toLowerCase();

export function conflicts(recipe, tag) {
  const rule = RULES[tag];
  return !!rule && rule.bad.test(textOf(recipe).replace(rule.safe, ' '));
}

export const safeTags = (recipe) => (recipe.dietary || []).filter((tag) => !conflicts(recipe, tag));

// Every chosen filter has to hold. No filters means everything.
export function matchesDiet(recipe, chosen) {
  return chosen.every((name) => {
    if (name === 'High Protein') return parseInt(recipe.macros, 10) >= 25;
    return safeTags(recipe).includes(TAG_FOR[name]);
  });
}

// True when a recipe should carry a warning for someone with these allergies.
export function warnsFor(recipe, allergies) {
  return allergies.some((name) => {
    if (FOUND_IN[name]) return FOUND_IN[name].test(textOf(recipe));
    return TAG_FOR[name] ? !safeTags(recipe).includes(TAG_FOR[name]) : false;
  });
}
