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
// what this door must pay this month: the rent, and anything carried over. Paid ahead makes it smaller.
export const bill = (u) => Math.max(0, u.rent + (u.arr || 0)),
  owed = (u) => (u.tenant ? Math.max(0, bill(u) - u.paid) : 0),
  ahead = (u) => Math.max(0, u.paid - u.rent - (u.arr || 0));
export const status = (u) => (!u.tenant ? 'empty' : !owed(u) ? 'paid' : u.paid > 0 ? 'part' : 'owing');
export const monthNow = () => iso().slice(0, 7),
  monthName = (m, y) =>
    new Date(+m.slice(0, 4), m.slice(5) - 1, 1).toLocaleDateString('en-GB', {
      month: 'long',
      ...(y ? { year: 'numeric' } : {}),
    });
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
  claims: [{ id: 'c1', unit: 'B5', who: 'E.K.', amt: 10000, ref: 'TLS4X9KQ2M', at: iso() }],
  repairs: [
    {
      id: 'r1',
      unit: 'C1',
      text: 'Shower does not drain',
      at: iso(new Date(Date.now() - 3 * 864e5)),
      st: 'doing',
    },
    { id: 'r2', unit: 'A4', text: 'Kitchen tap leaks', at: iso(new Date(Date.now() - 864e5)), st: 'new' },
  ],
  papers: [],
});
// what came in for the sample, so Money and the receipts have something true to show
const seedPays = (s) => {
  let k = 1;
  s.pays = s.units
    .filter((u) => u.tenant && u.paid > 0)
    .map((u, i) => ({
      id: 'R' + String(k++).padStart(4, '0'),
      unit: u.id,
      who: u.tenant,
      amt: u.paid,
      at: iso(
        new Date(
          new Date().getFullYear(),
          new Date().getMonth(),
          Math.min(new Date().getDate(), 1 + (i % 5)),
        ),
      ),
      how: i % 6 === 4 ? 'Bank' : 'M-Pesa',
      ref: '',
      left: owed(u),
    }))
    .reverse();
  s.seq = k;
  s.claims[0].who = s.units.find((u) => u.id === 'B5').tenant;
  return s;
};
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
  // buildings saved before repairs, papers and months existed
  for (const k of ['claims', 'repairs', 'papers', 'months']) if (!Array.isArray(s[k])) s[k] = [];
  s.claims = s.claims.filter((c) => c && t(c.id) && t(c.unit) && n(c.amt));
  s.repairs = s.repairs.filter((c) => c && t(c.id) && t(c.unit) && t(c.text) && t(c.at));
  s.papers = s.papers.filter((c) => c && t(c.id) && t(c.unit) && c.body && Array.isArray(c.body.terms));
  s.months = s.months.filter((c) => c && /^\d{4}-\d\d$/.test(c.m) && n(c.billed) && n(c.got));
  if (!n(s.seq)) s.seq = s.pays.length + 1;
  for (const u of s.units) if (typeof u.arr !== 'number' || !isFinite(u.arr)) u.arr = 0;
  if (!/^\d{4}-\d\d$/.test(s.month || '')) s.month = monthNow();
  return s;
};
// A new month: what was not paid is carried over, and every door starts again.
export const roll = (s = S, now = monthNow()) => {
  let k = 0;
  while (s.month < now && k++ < 60) {
    const live = s.units.filter((u) => u.tenant);
    s.months.push({
      m: s.month,
      billed: live.reduce((a, u) => a + bill(u), 0),
      got: live.reduce((a, u) => a + Math.min(u.paid, bill(u)), 0),
    });
    for (const u of s.units) {
      u.arr = u.tenant ? u.rent + u.arr - u.paid : 0;
      u.paid = 0;
    }
    const d = new Date(+s.month.slice(0, 4), +s.month.slice(5), 1);
    s.month = iso(d).slice(0, 7);
  }
  if (k) {
    s.months = s.months.slice(-24);
    if (!s.sample) save();
  }
  return k;
};
let S;
try {
  S = JSON.parse(localStorage.getItem(KEY));
} catch {}
if (!valid(S)) S = seedPays(seed());
fill(S);
roll(S);
export const state = () => S;
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    return true;
  } catch {
    return false;
  }
}
export function change(fn) {
  fn(S);
  S.sample = false;
  return save();
}
// one place where money is written down, so the door, the list and the receipt always agree
export const pay = (u, amt, { how = 'M-Pesa', ref = '' } = {}) => {
  let p;
  change((s) => {
    u.paid += amt;
    p = {
      id: 'R' + String(s.seq++).padStart(4, '0'),
      unit: u.id,
      who: u.tenant,
      amt,
      at: iso(),
      how,
      ref,
      left: owed(u),
      m: s.month,
    };
    s.pays.unshift(p);
  });
  return p;
};
export function replace(s) {
  S = fill(s);
  return save();
}
export function reset() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  S = fill(seedPays(seed()));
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
  replace(s);
  roll();
  return true;
}
addEventListener('storage', (e) => {
  if (e.key === KEY && e.newValue)
    try {
      const s = JSON.parse(e.newValue);
      if (valid(s)) S = fill(s);
    } catch {}
});
