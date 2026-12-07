# Flavors from the Galley

Static website for Flavors from the Galley.

## GitHub Pages

Publish from the `main` branch using the repository root.

If using a custom domain, add it in GitHub under:

Settings -> Pages -> Custom domain

Then update DNS at Namecheap to point to GitHub Pages.


## Recipe Finder

The static finder lives at `/recipe-finder/`. It uses the shared site stylesheet and
loads recipes linked from `recipes/index.html`, reading ingredients, directions,
yields, and collection labels directly from those HTML pages. To add a recipe,
use the existing recipe markup and link its page from the recipe index. There is
no generated recipe database, dependency installation, or build step.

Only explicit serving yields enable scaling. For a range such as 4–6 servings,
the lower end is the documented baseline; other yields (pizzas, quarts, a pie,
or variable quantities) retain original amounts. Directions and cooking times
remain verbatim. Package sizes and cut dimensions are preserved. Scaled amounts
are displayed to up to three decimal places.

Preview with `python3 -m http.server 8765` from the repository root, then visit
`http://localhost:8765/recipe-finder/`. Publish through the existing GitHub Pages
workflow only after reviewing the preview.
