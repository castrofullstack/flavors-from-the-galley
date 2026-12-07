/* Read the published recipe HTML directly: no second ingredient database or build step. */
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const results = $('#results'), status = $('#status'), selected = $('#selected');
  let recipes = [], active;
  const normalize = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const fractions = { '¼': .25, '½': .5, '¾': .75, '⅓': 1/3, '⅔': 2/3, '⅛': .125, '⅜': .375, '⅝': .625, '⅞': .875 };
  const number = '(?:\\d+\\s+\\d+/\\d+|\\d+\\s*[¼½¾⅓⅔⅛⅜⅝⅞]|\\d+/\\d+|\\d+(?:\\.\\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞])';
  const quantity = new RegExp(`^(${number})(?:\\s*(?:[-–—]|to)\\s*(${number}))?`);
  const measured = new RegExp(`(${number})(?:\\s*(?:[-–—]|to)\\s*(${number}))?(?=\\s*(?:cups?|tablespoons?|teaspoons?|tbsp|tsp|quarts?|pounds?|lbs?|ounces?|oz|grams?|g|ml|liters?|cloves?|bay leaves?|bay leaf|sprigs?|(?:jumbo |diced )?(?:onions?|carrots?|celery stalks?))\\b)`, 'gi');
  function value(s) {
    s = s.trim();
    const f = fractions[s.slice(-1)];
    if (f !== undefined) return (parseFloat(s.slice(0, -1)) || 0) + f;
    if (s.includes('/')) { const parts = s.split(/\s+/), pair = parts.pop().split('/').map(Number); return (Number(parts[0]) || 0) + pair[0]/pair[1]; }
    return Number(s);
  }
  const format = n => Number(n.toFixed(3)).toString();
  function scale(text, factor) {
    if (factor === 1) return text;
    // Package weights, cut sizes and percentages describe the ingredient, not the amount.
    const protectedParts = [];
    text = text.replace(/\babout \d+(?:\.\d+)? (?:ounces?|oz)\b|\b\d+(?:\.\d+)? (?:ounces?|oz) each\b|\([^)]*\beach\b[^)]*\)|\([^)]*\b(?:oz|ounce|gram|g)\b[^)]*\)|\d+(?:\.\d+)?(?:[-–]\d+(?:\.\d+)?)?[- ]inch|\d+%/gi, s => { protectedParts.push(s); return `§${protectedParts.length - 1}§`; });
    if (/^\s*[\d¼½¾⅓⅔⅛⅜⅝⅞].*?\b(?:minutes?|hours?|seconds?)\b/.test(text) && !/\b(?:cups?|tbsp|tsp|lbs?|oz)\b/.test(text)) return text.replace(/§(\d+)§/g, (_, i) => protectedParts[i]);
    text = text.replace(quantity, (all, a, b) => { return `«${format(value(a)*factor)}${b ? '–'+format(value(b)*factor) : ''}»`; });
    // The markers prevent a leading measurement being multiplied twice.
    text = text.replace(measured, (all, a, b, offset, whole) => {
      if (whole.slice(0, offset).lastIndexOf('«') > whole.slice(0, offset).lastIndexOf('»')) return all;
      return format(value(a)*factor) + (b ? '–'+format(value(b)*factor) : '');
    });
    return text.replace(/[«»]/g, '').replace(/§(\d+)§/g, (_, i) => protectedParts[i]);
  }
  async function read(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not load ${url}`);
    return new DOMParser().parseFromString(await response.text(), 'text/html');
  }
  function renderResults() {
    const terms = normalize($('#search').value).trim().split(/\s+/).filter(Boolean);
    const category = $('#category').value;
    const matches = recipes.filter(r => (!category || category === r.category) && terms.every(t => r.search.includes(t)));
    results.replaceChildren();
    for (const r of matches) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'finder-result'; button.setAttribute('aria-pressed', String(r === active));
      const categoryLabel = document.createElement('span'); categoryLabel.textContent = r.category;
      const name = document.createElement('strong'); name.textContent = r.name;
      const action = document.createElement('span'); action.textContent = 'View recipe →';
      button.append(categoryLabel, name, action); button.onclick = () => selectRecipe(r, true); results.append(button);
    }
    status.textContent = `${matches.length} of ${recipes.length} recipes${matches.length ? '' : '. Try another ingredient or clear your filters.'}`;
  }
  function selectRecipe(r, focus = false) {
    active = r; selected.replaceChildren();
    const heading = document.createElement('h2'); heading.textContent = r.name; heading.tabIndex = -1;
    selected.append(heading);
    if (r.deck) selected.append(r.deck.cloneNode(true));
    if (r.meta) selected.append(r.meta.cloneNode(true));
    const note = document.createElement('p'); note.id = 'quantity-note'; selected.append(note);
    const ingredients = r.ingredients.cloneNode(true), method = r.method.cloneNode(true);
    const originals = [...ingredients.querySelectorAll('li')].map(li => li.textContent);
    function update(servings) {
      const factor = r.servings ? servings / r.servings : 1;
      [...ingredients.querySelectorAll('li')].forEach((li, i) => {
        if (factor === 1) li.innerHTML = r.ingredients.querySelectorAll('li')[i].innerHTML;
        else li.textContent = scale(originals[i], factor);
      });
      note.textContent = r.servings ? `${servings} servings · ${factor === 1 ? 'Original quantities' : 'Ingredients scaled from '+r.servings+' servings'}. Directions and cooking times remain as written; use the ingredient list for adjusted amounts.` : 'Original quantities. This recipe does not specify a serving yield.';
    }
    if (r.servings) {
      const controls = document.createElement('div'); controls.className = 'serving-controls';
      const label = document.createElement('label'); label.htmlFor = 'servings'; label.textContent = 'Number of servings';
      const input = document.createElement('input'); input.id = 'servings'; input.type = 'number'; input.min = '1'; input.max = '100'; input.step = '1'; input.value = r.servings;
      const help = document.createElement('p'); help.id = 'servings-help'; help.textContent = `Original yield: ${r.yield}. Scaling uses ${r.servings} servings as the baseline. Season to taste; package sizes stay unchanged.`;
      input.setAttribute('aria-describedby', help.id);
      input.oninput = () => { if (input.validity.valid && input.value) update(Number(input.value)); };
      input.onchange = () => { if (!input.value || !input.validity.valid) { input.value = r.servings; update(r.servings); } };
      controls.append(label, input, help); selected.append(controls);
    }
    const print = document.createElement('button'); print.id = 'print-recipe'; print.className = 'button primary'; print.textContent = 'Print recipe'; print.onclick = () => window.print();
    const link = document.createElement('a'); link.className = 'source-link'; link.href = r.url; link.textContent = 'View original recipe';
    selected.append(print, document.createElement('br'), link, ingredients, method);
    update(r.servings); renderResults();
    if (focus) { heading.focus({ preventScroll: true }); selected.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }
  $('#search').oninput = renderResults;
  $('#category').onchange = renderResults;
  $('#finder-controls').onsubmit = e => e.preventDefault();
  $('#finder-controls').onreset = () => setTimeout(renderResults, 0);
  (async () => {
    try {
      const hubUrl = new URL('../recipes/index.html', location.href);
      const hub = await read(hubUrl);
      const urls = [...new Set([...hub.querySelectorAll('.recipe-card')].map(a => new URL(a.getAttribute('href'), hubUrl).href))];
      const loaded = await Promise.allSettled(urls.map(async url => {
        const doc = await read(url);
        const ingredients = $('.ingredients-panel', doc), method = $('.method-panel', doc);
        if (!ingredients || !method) throw new Error('Missing recipe content');
        const name = $('#recipe-title', doc).textContent;
        const category = $('.recipe-copy > .eyebrow', doc)?.textContent || 'From the recipe log';
        const meta = $('.recipe-meta', doc);
        const yieldNode = [...(meta?.querySelectorAll('span') || [])].find(s => /^(serves|yields?)$/i.test($('strong', s)?.textContent.trim() || ''));
        const yieldText = yieldNode ? yieldNode.textContent.replace($('strong', yieldNode).textContent, '').trim() : '';
        const servingMatch = yieldText.match(/^(\d+)(?:\s*[-–]\s*\d+)?\s*(?:main course\s+)?(?:servings|people)\b/i) || (/^serves$/i.test((yieldNode && $('strong', yieldNode))?.textContent.trim() || '') ? yieldText.match(/^(\d+)(?:\s*(?:[-–]|to)\s*\d+)?(?:\s|$)/) : null);
        return { url, name, category, ingredients, method, meta, deck: $('.recipe-deck', doc), yield: yieldText, servings: servingMatch ? Number(servingMatch[1]) : null, search: normalize(name+' '+ingredients.textContent) };
      }));
      recipes = loaded.filter(r => r.status === 'fulfilled').map(r => r.value);
      if (!recipes.length) throw new Error('No recipes loaded');
      for (const category of [...new Set(recipes.map(r => r.category))].sort()) {
        const option = document.createElement('option'); option.value = category; option.textContent = category; $('#category').append(option);
      }
      renderResults();
      if (recipes.length < urls.length) { const warning = document.createElement('p'); warning.textContent = 'Some recipes could not load. Reload the page to try again, or browse the recipe collection.'; $('#finder-controls').after(warning); }
    } catch (error) { status.textContent = 'The recipe log could not load. Please reload or browse Recipes in the navigation.'; }
  })();
})();
