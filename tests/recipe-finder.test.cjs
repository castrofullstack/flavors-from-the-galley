// Exercise the production quantity parser without introducing a build dependency.
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = readFileSync(new URL('../recipe-finder/finder.js', `file://${__filename}`), 'utf8');
const start = source.indexOf('  const fractions =');
const end = source.indexOf('  async function read(');
const context = {};
vm.runInNewContext(source.slice(start, end) + '\nthis.scale = scale;', context);
const cases = [
 ['1 1/2 cups cheese', 2, '3 cups cheese'],
 ['1½ to 2 cups peas', 2, '3–4 cups peas'],
 ['2 to 3 tbsp butter', 2, '4–6 tbsp butter'],
 ['4½ to 5 cups broth', 2, '9–10 cups broth'],
 ['½ tsp pepper', .5, '0.25 tsp pepper'],
 ['⅓ cup Guinness', 2, '0.667 cup Guinness'],
 ['2 cans (6.5 oz each) clams', 2, '4 cans (6.5 oz each) clams'],
 ['1 baguette, sliced into 1-inch rounds', 2, '2 baguette, sliced into 1-inch rounds'],
 ['2-4 minutes under the broiler', 2, '2-4 minutes under the broiler'],
 ['2 tbsp butter (or 1 tbsp butter plus 1 tbsp fat)', 2, '4 tbsp butter (or 2 tbsp butter plus 2 tbsp fat)'],
 ['5–6 sprigs thyme (or 1½ tsp dried) and 2 bay leaves', 2, '10–12 sprigs thyme (or 3 tsp dried) and 4 bay leaves'],
 ['Optional. 2 diced carrots or 2 diced celery stalks', 2, 'Optional. 4 diced carrots or 4 diced celery stalks'],
 ['Salt to taste', 2, 'Salt to taste'],
 ['1 ½ cups sugar', 1, '1 ½ cups sugar'],
];
for (const [text, factor, expected] of cases) assert.equal(context.scale(text, factor), expected, text);
console.log(`${cases.length} ingredient scaling checks passed`);
