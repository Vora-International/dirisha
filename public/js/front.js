// The landing page is plain HTML in index.html. This makes its list work, and writes the about page.
import { $, $$, wa } from './ui.js';
import { ksh } from './store.js';
import { WHATSAPP, VORA, SPACES } from './config.js';
const AMT = [18000, 21500, 21500, 18000, 25000];
export function home() {
  const rows = $$('#demo .r');
  $('#demo').onclick = (e) => {
    const b = e.target.closest('.tick');
    if (!b) return;
    const r = b.parentNode,
      on = r.classList.toggle('on');
    b.setAttribute('aria-pressed', on);
    $('i', r).textContent = on ? 'Paid' : ksh(AMT[rows.indexOf(r)]).slice(4);
    const left = rows.reduce((a, x, i) => a + (x.classList.contains('on') ? 0 : AMT[i]), 0);
    $('#sum').textContent = left ? ksh(left) : 'All paid.';
  };
}
export function about(v) {
  v.innerHTML = `<div class="col"><h1>Rent should be the easy part.</h1><p>Halisi is Swahili for genuine. We make one simple app for landlords who want to know where they stand, without a notebook and without chasing.</p><p>Your tenants keep paying to your own paybill, till or bank. You record it here. The balance, the receipt and the reminder follow.</p><p>Halisi Rent is made by <a href="${VORA}" target="_blank" rel="noopener" id="vora-a">Vora</a>, the team behind <a href="${SPACES}">Halisi Spaces</a>.</p><div class="talk"><a href="${wa('Hello, I have a question about Halisi Rent.')}" target="_blank" rel="noopener">WhatsApp us</a><a href="tel:+${WHATSAPP}">0789 979 124</a></div></div>`;
}
