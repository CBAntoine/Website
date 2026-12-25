// Checks the built pages: every link lands, titles and descriptions fit a search result, nothing is left blank.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { pages } from '../src/pages.js';
import { SITE } from '../src/config.js';

const paths = new Set(pages.map(p => p.path));
const made = ['/sample-stringer-21-inch-rise.pdf', '/tape-measure-practice.pdf', '/app/'];                  // written by build.mjs
const isFile = p => existsSync('static' + p) || existsSync('src' + p) || (p.startsWith('/js/') && existsSync('src/app' + p.slice(3))) || made.includes(p);

test('internal links and files exist', () => {
  for (const { path, html } of pages) for (const [, url] of html.matchAll(/(?:href|src|poster|action)="(\/[^"#?]*)/g)) {
    assert.ok(paths.has(url) || isFile(url), `${path} points to ${url}`);
  }
});

test('in-page anchors exist', () => {
  for (const { path, html } of pages) for (const [, to, id] of html.matchAll(/href="(\/[^"#]*)?#([a-z-]+)"/g)) {
    if (to === '/app/') continue;                                      // the phone app reads these itself
    const target = to ? pages.find(p => p.path === to)?.html : html;
    assert.ok(target?.includes(`id="${id}"`), `${path} -> ${to || ''}#${id}`);
  }
});

test('titles and descriptions are unique and fit', () => {
  const seen = new Set();
  for (const { path, html, index } of pages) {
    const title = html.match(/<title>(.*?)<\/title>/)[1], desc = html.match(/name="description" content="(.*?)"/)[1];
    assert.ok(!/undefined|NaN|null|\[object/.test(html), `${path} has a blank in it`);
    assert.equal((html.match(/<h1/g) || []).length, path === '/unlock/' ? 7 : 1, path);
    if (!index) continue;
    assert.ok(title.length <= 72, `${path} title is ${title.length}: ${title}`);
    assert.ok(desc.length >= 60 && desc.length <= 185, `${path} description is ${desc.length}`);
    assert.ok(!seen.has(title) && !seen.has(desc), path); seen.add(title).add(desc);
    assert.ok(html.includes(`<link rel="canonical" href="${SITE}${path}">`), path);
  }
});

test('every buy button goes to live Stripe checkout', () => {
  for (const { path, html } of pages) for (const [, url] of html.matchAll(/data-pay href="([^"]*)"/g)) assert.match(url, /^https:\/\/buy\.stripe\.com\/\w+$/, path);
});

test('ids are unique on each page', () => {
  for (const { path, html } of pages) {
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${path}: ${ids.filter((x, i) => ids.indexOf(x) !== i)}`);
  }
});
