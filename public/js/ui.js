import { mark, stacked } from './logo.js';
import { WHATSAPP } from './config.js';
export { mark, stacked };
export const wa = (t) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
export const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
let tt;
export function toast(msg, link) {
  const t = $('#toast');
  t.innerHTML = esc(msg) + (link ? ` <a href="${link[1]}">${esc(link[0])}</a>` : '');
  t.classList.add('on');
  clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove('on'), 5200);
}
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
