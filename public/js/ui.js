import { mark, lockup, stacked, stamp } from './logo.js';
import { WHATSAPP } from './config.js';
export { mark, lockup, stacked, stamp };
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
export const draft = (f) => {
  const k = 'halisi.draft.' + f.id;
  try {
    const d = JSON.parse(sessionStorage.getItem(k) || '{}');
    for (const [n, v] of Object.entries(d)) {
      const e = f.elements[n];
      if (e && e.type !== 'file') e.value = v;
    }
  } catch {}
  f.addEventListener('input', () => {
    try {
      sessionStorage.setItem(
        k,
        JSON.stringify(Object.fromEntries([...new FormData(f)].filter(([, v]) => typeof v === 'string'))),
      );
    } catch {}
  });
  return () => {
    try {
      sessionStorage.removeItem(k);
    } catch {}
  };
};
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
