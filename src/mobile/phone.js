// The few things a store app does differently from the web: sharing files, buying, talking, keeping the screen on, buzzing.
const cap = window.Capacitor;
export const inStore = !!cap?.isNativePlatform?.();
const P = inStore ? cap.Plugins : {};

let lock;
export async function awake(on) {
  try {
    if (inStore) return on ? P.KeepAwake.keepAwake() : P.KeepAwake.allowSleep();
    if (on) lock ||= await navigator.wakeLock.request('screen'); else { await lock?.release(); lock = null; }
  } catch { lock = null; /* low battery or not supported: the screen dims as usual */ }
}
export function buzz(ms = 8) { if (inStore) P.Haptics?.impact?.({ style: 'LIGHT' }); else navigator.vibrate?.(ms); }

// Android gives store apps no voice inside the page, so they use the phone's own
export const canSpeak = inStore || 'speechSynthesis' in window;
export function hush() {
  if (inStore) P.TextToSpeech.stop().catch(() => {});
  else if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();   // some phones drop the next words after an idle cancel
}
export function say(text, lang) {
  if (inStore) P.TextToSpeech.speak({ text, lang, rate: 0.95, category: 'playback' }).catch(() => {});
  else speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text), { lang, rate: 0.95 }));
}

export async function handOver(bytes, name) {
  const type = 'application/pdf';
  if (inStore) {
    let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
    const { uri } = await P.Filesystem.writeFile({ path: name, data: btoa(s), directory: 'CACHE' });
    return P.Share.share({ title: name, files: [uri] }).catch(() => {});
  }
  const file = new File([bytes], name, { type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file], title: name }); } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

export async function shareLink(text, url) {
  try {
    if (inStore) await P.Share.share({ text, url });
    else if (navigator.share) await navigator.share({ text, url });
    else { await navigator.clipboard.writeText(url); return 'copied'; }
  } catch { /* closed without sharing */ }
}

// Android's back button closes what is open, then does what the arrow on screen does, then leaves the app
if (inStore) P.App.addListener('backButton', () => {
  const open = document.querySelector('dialog[open]'), arrow = document.querySelector('[data-do=back]');
  if (open) open.close(); else if (arrow) arrow.click(); else P.App.minimizeApp();
});

// Store purchases. The two products must exist in Google Play and App Store Connect under these ids.
const IDS = { life: 'for_good', month: 'thirty_days' };
const INAPP = 'inapp';
export async function storePrices() {
  const { products } = await P.NativePurchases.getProducts({ productIdentifiers: Object.values(IDS), productType: INAPP });
  const price = id => products.find(p => p.identifier === id)?.priceString;
  return { life: price(IDS.life), month: price(IDS.month) };
}
export async function storeBuy(plan) {
  await P.NativePurchases.purchaseProduct({ productIdentifier: IDS[plan], productType: INAPP, isConsumable: plan === 'month' });
  return { plan, until: plan === 'month' ? Date.now() + 30 * 864e5 : 0 };
}
export async function storeRestore() {
  await P.NativePurchases.restorePurchases();
  const { purchases } = await P.NativePurchases.getPurchases({ productType: INAPP });
  return purchases.some(p => p.productIdentifier === IDS.life) ? { plan: 'life', until: 0 } : null;
}
