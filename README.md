# Mark & Cut

Layout calculators for carpentry: stair stringers, rafters, board and batten. The calculators are free. The full-size
printout is the paid part. Everything runs in the browser, so there is nothing to keep running except static hosting
and one small function.

    npm run build                       # runs the tests, then writes the site to dist/
    python3 test/print_scale.py         # measures the cut lines in the finished PDFs (needs pypdf)

## Where things are

- `src/config.js`: site address, prices, Stripe payment links. Change these when the site gets its own domain, and
  change the redirect address on both Stripe payment links at the same time.
- `src/lib/`: the geometry, drawings and PDF writer. Used by the build and by the browser.
- `src/app/`: what the pages do when someone uses them.
- `src/pages.js`: every page and its words.
- `netlify/functions/unlock.mjs`: opens the print pack after checkout, five devices per purchase.
- `netlify/functions/announce.mjs`: after each deploy, sends the page list to Bing and friends.

## Rules for changes

1. Nothing ships unless `npm run build` and `python3 test/print_scale.py` pass. People cut lumber from these numbers.
2. A building-code number needs a source a reader can open, listed on `/guides/stair-rise-and-run/`.
3. A new page must answer something the others don't. No page that only swaps a number into the same sentence.
4. New calculator: geometry in `src/lib` with tests, a view, a result block, a page. Rafters is the pattern to copy.

## Next pages, by US searches a month (DataForSEO, December 2026)

| Search | Searches | Notes |
| --- | --- | --- |
| roof pitch calculator | 14,800 | measure from a photo or a level, link to rafters |
| deck stair calculator | 2,900 | the stair tool with railing and pad |
| baluster spacing calculator | 1,900 | under 4 in gaps, story-stick printout |
| wainscoting calculator | 1,600 | battens with picture-frame boxes |
| concrete stair calculator | 1,000 | form boards and concrete volume |
| picture frame molding calculator | 590 | same engine as wainscoting |
| tile layout planner | 590 | no slivers at the walls |
