# Mark & Cut

Layout for carpentry: stair stringers, rafters, board and batten, railings. Free calculators on the web bring people in
from search. The phone app walks them through the marks at the board. Two jobs are free, then one payment opens the app
and the full-size printouts. Everything runs on the person's own device, so there is nothing to keep running except
static hosting and two small functions.

    npm run build                       # runs the tests, then writes the site and the app to dist/
    python3 test/print_scale.py         # measures the cut lines in the finished PDFs (needs pypdf)
    node app.mjs                        # copies the app into native/www for the store builds

## Where things are

- `src/config.js`: site address, prices, Stripe payment links. Change these when the site gets its own domain, and
  change the redirect address on both Stripe payment links at the same time.
- `src/lib/`: the geometry, drawings and PDF writer. Used by the build, the website and the app.
- `src/app/`: what the web pages do when someone uses them. Served from `/js/`.
- `src/pages.js`: every web page and its words.
- `src/mobile/`: the phone app, served from `/app/`. `main.js` is the screens, `text.js` every word in English and
  Spanish, `parts.js` what each job looks like in 3D, `scene.js` the 3D view, `pictures.js` the drawing on each step.
- `static/vendor/three.js`: the parts of three.js the app uses, bundled once with esbuild.
- `native/`: the same app wrapped for Google Play and the App Store with Capacitor. See `native/README.md`.
- `tools/`: draws the share images, icons and app pictures. Needs Playwright and Chrome.
- `netlify/functions/`: `unlock` opens a purchase on up to five devices, `paid` files payments as Stripe reports them,
  `announce` sends the page list to Bing and friends after each deploy.

## Knowing what works

Add `?ref=name` to any link to the site or the app (`?utm_source=` and `?utm_campaign=` work too). If that person buys,
the name shows up in Stripe as the client reference on the payment. No cookies and nothing about the person.

## Rules for changes

1. Nothing ships unless `npm run build` and `python3 test/print_scale.py` pass. People cut lumber from these numbers.
2. A building-code number needs a source a reader can open, linked from the page that uses it.
3. A new page must answer something the others don't. No page that only swaps a number into the same sentence.
4. New calculator: geometry in `src/lib` with tests, a view, a result block, a page. Rafters is the pattern to copy.
   To put it in the app as well, add it to `JOBS` in `main.js`, then `text.js` and `parts.js`.

## Next pages, by US searches a month (DataForSEO, December 2026)

Difficulty is out of 100. Deck searches run four times higher from April to July than in winter, so deck pages want to be
up by February.

| Search | Searches | Difficulty | Notes |
| --- | --- | --- | --- |
| fence picket calculator | 2,900 | 5 | count, posts and rails for a run of fence |
| deck stair calculator | 2,900 | 12 | the stair tool with railing and pad |
| wainscoting calculator | 1,600 | | battens with picture-frame boxes |
| como trazar una escalera (Mexico) | 1,000 | | the stair page in Spanish, the words are in `text.js` |
| concrete stair calculator | 1,000 | | form boards and concrete volume |
| tile layout planner | 590 | | no slivers at the walls |
