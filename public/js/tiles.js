// One home, one door. Black has paid, orange still owes, white is not due yet, open is empty.
// The front page, setup and the landlord's page all draw the same door.
import { esc } from './ui.js';
import { status, bill, owed } from './store.js';
export const WORD = { paid: 'Paid', part: 'Part paid', owing: 'Owes', empty: 'Empty', wait: 'Not due yet' };
// how much of the door is painted black, from 0 to 1
export const full = (u) =>
  !u.tenant ? 0 : !owed(u) ? 1 : bill(u) ? Math.max(0.14, Math.min(0.9, u.paid / bill(u))) * (u.paid > 0) : 0;
export const tile = (u, i, st = status(u), f = full(u)) =>
  `<button type="button" class="t ${st}" data-u="${i}" style="--f:${f.toFixed(3)}" aria-label="${esc(`${u.id}, ${u.tenant || 'empty'}${u.tenant ? ', ' + WORD[st] : ''}`)}"><i></i><b>${esc(u.id)}</b><span>${esc(u.tenant || '')}</span></button>`;
export const legend = (list = ['paid', 'part', 'owing', 'empty']) =>
  `<ul class="key">${list.map((k) => `<li class="${k}">${WORD[k]}</li>`).join('')}</ul>`;
// floors stand on each other, so the top floor comes first
export const floors = (r) =>
  r.kind === 'houses'
    ? [r.units.map((u, i) => [u, i])]
    : Array.from({ length: r.floors }, (_, f) =>
        r.units.map((u, i) => [u, i]).slice(f * r.per, (f + 1) * r.per),
      ).reverse();
export const grid = (r) =>
  `<div class="grid ${r.kind === 'houses' ? 'apart' : ''}" style="--per:${r.kind === 'houses' ? 8 : r.per}">${floors(
    r,
  )
    .map((l) => `<div class="fl">${l.map(([u, i]) => tile(u, i)).join('')}</div>`)
    .join('')}</div>`;
// a number that counts to its new value
export const count = (el, to, say, calm) => {
  const from = +(el.dataset.v || 0);
  el.dataset.v = to;
  if (calm || from === to) return void (el.textContent = say(to));
  const t0 = performance.now(),
    id = (el.dataset.k = String(t0));
  const go = (now) => {
    if (el.dataset.k !== id) return;
    const t = Math.min(1, (now - t0) / 500),
      e = 1 - (1 - t) ** 4;
    el.textContent = say(from + (to - from) * e);
    if (t < 1) requestAnimationFrame(go);
  };
  requestAnimationFrame(go);
};
