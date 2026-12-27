// All data lives here. Today it is saved in this browser only, so backup() and restore() matter.
// To move to a server, replace the localStorage read and change(); the pages do not need to know.
const KEY = 'halisi.rent.v1';
export const iso = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const short = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};
export const ksh = (n) => 'KSh ' + Math.round(n).toLocaleString('en-KE');
export const status = (u) =>
  !u.tenant ? 'empty' : u.paid >= u.rent ? 'paid' : u.paid > 0 ? 'part' : 'owing';
const seed = () => ({
  sample: true,
  building: 'Kahawa Court',
  floors: 3,
  per: 8,
  due: 1,
  how: 'Paybill',
  no: '',
  units: units(3, 8),
  site: { ...SITE(), kplc: true, solar: 4, borehole: true, tanks: 3, light: true },
  todos: [
    { id: 't1', text: 'Kitchen tap leaking in A4', done: false },
    { id: 't2', text: 'C2 lease ends on 31 January', done: false },
  ],
  msgs: [],
  pays: [],
});
// The sample uses initials only: a name says too much about a person.
const NAMES =
  'W.K. O.P. A.F. J.M. C.R. D.M. L.A. S.N. H.M. E.K. T.N. B.O. G.W. F.B. N.M. A.H. M.K. V.O. J.C. W.M. S.A. C.M.'.split(
    ' ',
  );
// What stands around the building. Everything is off until the landlord turns it on.
export const SITE = () => ({
  town: 'nairobi',
  kplc: false,
  solar: 0,
  borehole: false,
  tanks: 0,
  generator: false,
  light: false,
  notes: {},
});
export function units(floors, per, blank, kind) {
  let i = 0;
  const u = [];
  for (let f = 0; f < floors; f++)
    for (let n = 1; n <= per; n++) {
      const id = kind === 'houses' ? 'H' + (f * per + n) : String.fromCharCode(65 + f) + n;
      const empty = blank || id === 'B3' || id === 'C4';
      const rent = [18000, 21500, 18000, 25000][(f + n) % 4];
      const tenant = empty ? '' : id === 'A4' ? NAMES[0] : NAMES[1 + (i++ % 21)];
      const paid = empty ? 0 : id === 'A6' || id === 'C7' ? 0 : id === 'B5' ? 8000 : rent;
      u.push({ id, tenant, phone: '', rent, paid });
    }
  return u;
}
const n = (v) => typeof v === 'number' && isFinite(v) && v >= 0,
  t = (v) => typeof v === 'string';
// A saved or restored file must have the right shape, or it is refused.
export const valid = (s) =>
  !!s &&
  t(s.building) &&
  n(s.floors) &&
  n(s.per) &&
  n(s.due) &&
  Array.isArray(s.units) &&
  s.units.length > 0 &&
  s.units.length <= 60 &&
  s.units.length === s.floors * s.per &&
  s.units.every((u) => u && t(u.id) && t(u.tenant) && n(u.rent) && n(u.paid)) &&
  [s.todos, s.msgs, s.pays].every(Array.isArray) &&
  s.todos.every((x) => x && t(x.id) && t(x.text)) &&
  s.msgs.every((x) => x && t(x.to) && t(x.text) && t(x.at)) &&
  s.pays.every((x) => x && t(x.unit) && t(x.who) && n(x.amt) && t(x.at));
// Buildings saved before this version have no site. They open with the default.
const PARTS = ['kplc', 'borehole', 'generator', 'light'];
const fill = (s) => {
  const o = s.site && typeof s.site === 'object' ? s.site : {},
    d = SITE(),
    whole = (v, max) => (Number.isInteger(v) && v >= 0 ? Math.min(max, v) : 0);
  if (typeof o.town === 'string' && /^[a-z]{3,12}$/.test(o.town)) d.town = o.town;
  for (const k of PARTS) d[k] = o[k] === true;
  d.solar = whole(o.solar, 40);
  d.tanks = whole(o.tanks, 6);
  for (const k of [...PARTS, 'solar', 'tanks'])
    if (typeof o.notes?.[k] === 'string') d.notes[k] = o.notes[k].slice(0, 80);
  s.site = d;
  if (s.kind !== 'houses') s.kind = 'flats';
  return s;
};
let S;
try {
  S = JSON.parse(localStorage.getItem(KEY));
} catch {}
if (!valid(S)) S = seed();
fill(S);
export const state = () => S;
export function change(fn) {
  fn(S);
  S.sample = false;
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    return true;
  } catch {
    return false;
  }
}
export function replace(s) {
  S = s;
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    return true;
  } catch {
    return false;
  }
}
export function reset() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  S = fill(seed());
}
export const backup = () => JSON.stringify(S, null, 1);
export function restore(text) {
  let s;
  try {
    s = JSON.parse(text);
  } catch {
    return false;
  }
  if (!valid(s)) return false;
  replace(fill(s));
  return true;
}
addEventListener('storage', (e) => {
  if (e.key === KEY && e.newValue)
    try {
      const s = JSON.parse(e.newValue);
      if (valid(s)) S = fill(s);
    } catch {}
});
