import { unlock, lastJob, pass } from './pass.js';

const $ = id => document.getElementById(id);
const q = new URLSearchParams(location.search);
const session = q.get('session_id'), plan = q.get('plan') === 'life' ? 'life' : 'month';
const show = id => { for (const s of document.querySelectorAll('main > section')) s.hidden = s.id !== id; };

if (session) {
  const p = await unlock(session, plan);
  if (p.error) show({ full: 'too-many', unpaid: 'not-yet' }[p.error] || 'bad-link');
  else {
    show('paid');
    const job = lastJob();
    if (job?.includes('/app/')) Object.assign($('back'), { href: job, textContent: 'Back to my job' });
    else if (job) $('back').href = job.split('#')[0] + '#print';
    $('until').textContent = p.until
      ? `It works until ${new Date(p.until).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}.`
      : 'It does not expire.';
    $('link').value = location.href;
    $('copy').addEventListener('click', async () => { await navigator.clipboard.writeText(location.href); $('copy').textContent = 'Copied'; });
  }
} else show(pass() ? 'already' : 'nothing');
