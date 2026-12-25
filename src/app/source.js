// Which ad, video or partner sent this person. It goes to Stripe with the payment and nowhere else.
const q = new URLSearchParams(location.search);
const named = q.get('ref') || [q.get('utm_source'), q.get('utm_campaign')].filter(Boolean).join('-');
try { if (named) localStorage.setItem('from', named.replace(/[^\w-]+/g, '-').slice(0, 80)); } catch { /* private mode */ }

export function payLink(url) {
  let from; try { from = localStorage.getItem('from'); } catch { /* private mode */ }
  return from ? `${url.split('?')[0]}?client_reference_id=${from}` : url;
}
