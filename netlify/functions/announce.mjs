// After each production deploy, tell Bing and the other IndexNow search engines which pages exist.
// The key is public on purpose: it proves the site sent the list, and it is served at /<key>.txt.
import { SITE } from '../../src/config.js';

const KEY = 'b2aa99a43cb21b3c68ec3ea85bed398f';

export default {
  async deploySucceeded(event) {
    if (event.deploy.context !== 'production') return;
    const xml = await (await fetch(SITE + '/sitemap.xml')).text();
    const urlList = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
    });
    console.log('IndexNow', res.status, urlList.length, 'pages');
  },
};
