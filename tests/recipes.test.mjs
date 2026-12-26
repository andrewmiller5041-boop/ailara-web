import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { safeTags, matchesDiet, warnsFor } from '../src/recipeDiet.js';

// The recipe list lives inside App.jsx, so it is cut out of the source and read on its own.
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const from = app.indexOf('const HEALTHY_RECIPES = [');
const to = app.search(/\r?\n\];\r?\n\r?\n\/\/ Drop any tag/);
const recipes = new Function(`return ${app.slice(app.indexOf('[', from), to)}\n]`)().flatMap((c) => c.recipes);

const recipe = (ingredients, dietary = ['GF', 'DF', 'SF', 'NF']) => ({ name: 'Test', macros: '30p / 1c / 1f', ingredients, dietary });

test('a tag the ingredients contradict is dropped', () => {
  assert.deepEqual(safeTags(recipe(['2 tbsp soy sauce'])), ['DF', 'NF']);
  assert.deepEqual(safeTags(recipe(['3 tbsp peanut butter'])), ['GF', 'DF', 'SF']);
  assert.deepEqual(safeTags(recipe(['¾ cup unsweetened almond milk'])), ['GF', 'DF', 'SF']);
  assert.deepEqual(safeTags(recipe(['1 cup Greek yogurt'])), ['GF', 'SF', 'NF']);
  assert.deepEqual(safeTags(recipe(['¼ cup breadcrumbs (or almond flour for GF)'])), ['DF', 'SF']);
});

test('look-alikes keep their tag', () => {
  assert.deepEqual(safeTags(recipe(['1 tbsp coconut aminos', '4 corn tortillas', 'butter lettuce', 'butternut squash', 'pinch of nutmeg'])), ['GF', 'DF', 'SF', 'NF']);
});

test('no recipe in the list claims to be free of something it contains', () => {
  const checks = { GF: /\b(soy sauce|breadcrumbs|oats|pasta|bread)\b/i, DF: /\b(whey|parmesan|feta)\b/i, SF: /\b(tofu|tempeh|soy sauce|edamame)\b/i, NF: /\b(almonds|walnuts|peanut)\b/i };
  for (const r of recipes) {
    const text = r.ingredients.join(' | ').replace(/gluten[- ]free [a-z]+( [a-z]+)?/gi, ' ');
    for (const tag of safeTags(r)) if (checks[tag]) assert.doesNotMatch(text, checks[tag], `${r.name} is tagged ${tag}`);
  }
});

test('each filter finds recipes, and several filters must all hold', () => {
  const count = (chosen) => recipes.filter((r) => matchesDiet(r, chosen)).length;
  for (const name of ['Vegan', 'Gluten-Free', 'Dairy-Free', 'Soy-Free', 'Nut-Free', 'High Protein']) assert.ok(count([name]) > 0, name);
  assert.equal(count([]), recipes.length);
  const both = recipes.filter((r) => matchesDiet(r, ['Gluten-Free', 'Dairy-Free']));
  assert.ok(both.length > 0 && both.length <= Math.min(count(['Gluten-Free']), count(['Dairy-Free'])));
  assert.ok(both.every((r) => safeTags(r).includes('GF') && safeTags(r).includes('DF')));
});

test('allergy warnings follow the profile', () => {
  assert.equal(warnsFor(recipe(['chicken', 'rice']), ['Gluten-Free', 'Nut-Free']), false);
  assert.equal(warnsFor(recipe(['2 tbsp soy sauce']), ['Gluten-Free']), true);
  assert.equal(warnsFor(recipe(['2 whole eggs']), ['Egg-Free']), true);
  assert.equal(warnsFor(recipe(['6 oz shrimp']), ['Shellfish-Free']), true);
  assert.equal(warnsFor(recipe(['2 scallions']), ['Shellfish-Free']), false);
});
