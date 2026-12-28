// The admin portal, for the people who run Halisi Rent. It never shows who has paid what.
import { $, esc, toast, wa } from './ui.js';
import { iso, short } from './store.js';
import { I, A, sheet, phone } from './desk.js';
import { TENANCY, CHANGE, VERSION } from './terms.js';
const KEY = 'halisi.rent.admin.v1',
  day = (n) => iso(new Date(Date.now() - n * 864e5)),
  seed = () => ({
    lords: [
      {
        id: 'L1',
        name: 'W. Kamau',
        phone: '',
        at: day(1),
        st: 'new',
        b: [['Kahawa Court', 'Nairobi', 24]],
        note: '',
        seen: day(0),
      },
      {
        id: 'L2',
        name: 'A. Atieno',
        phone: '',
        at: day(2),
        st: 'new',
        b: [['Lakeside Flats', 'Kisumu', 12]],
        note: '',
        seen: day(1),
      },
      {
        id: 'L3',
        name: 'J. Mwangi',
        phone: '',
        at: day(19),
        st: 'on',
        b: [
          ['Ridge View', 'Ruiru', 30],
          ['Ridge Annex', 'Ruiru', 8],
        ],
        note: 'Wants SMS for the caretaker.',
        seen: day(0),
      },
      {
        id: 'L4',
        name: 'F. Hassan',
        phone: '',
        at: day(33),
        st: 'on',
        b: [['Bahari Homes', 'Mombasa', 9]],
        note: '',
        seen: day(3),
      },
      {
        id: 'L5',
        name: 'C. Rotich',
        phone: '',
        at: day(40),
        st: 'off',
        b: [['Kapsoya Rooms', 'Eldoret', 16]],
        note: 'Selling the building.',
        seen: day(28),
      },
    ],
    asks: [
      {
        id: 'Q1',
        from: 'L3',
        text: 'Can my caretaker record payments too?',
        at: day(0),
        st: 'open',
        say: '',
      },
      { id: 'Q2', from: 'L1', text: 'How do I add a second building?', at: day(1), st: 'open', say: '' },
      {
        id: 'Q3',
        from: 'L4',
        text: 'The receipt shows the old name.',
        at: day(6),
        st: 'done',
        say: 'Fixed. The name on a receipt is the name on the door that day.',
      },
    ],
    log: [],
  }),
  good = (s) =>
    s &&
    [s.lords, s.asks, s.log].every(Array.isArray) &&
    s.lords.every((l) => l && l.id && Array.isArray(l.b)) &&
    s.asks.every((q) => q && q.id && q.text);
let D;
try {
  D = JSON.parse(localStorage.getItem(KEY));
} catch {}
if (!good(D)) D = seed();
const save = (what) => {
  if (what) D.log.unshift({ at: iso(), text: what });
  D.log = D.log.slice(0, 40);
  try {
    localStorage.setItem(KEY, JSON.stringify(D));
  } catch {
    toast('This browser did not save that.');
  }
};
const ST = { new: 'Waiting', on: 'Active', off: 'Paused' },
  doors = (l) => l.b.reduce((a, b) => a + b[2], 0),
  who = (id) => D.lords.find((l) => l.id === id)?.name || 'Someone';
let tab = 'now',
  find = '',
  only = '';
const lord = (l) =>
  `<button class="lrd" data-lord="${esc(l.id)}"><span class="av">${esc(l.name.replace(/^.*\s/, '')[0] || '?')}</span><span><b>${esc(l.name)}</b><span>${esc(l.b.map((b) => b[0]).join(', '))}</span></span><i class="${l.st}">${ST[l.st]}</i></button>`;
const ask = (q) =>
  `<button class="lrd" data-ask="${esc(q.id)}">${I(A.messages)}<span><b>${esc(q.text)}</b><span>${esc(who(q.from))}, ${short(q.at)}</span></span><i class="${q.st === 'open' ? 'new' : 'on'}">${q.st === 'open' ? 'Open' : 'Answered'}</i></button>`;
export function admin(v) {
  const T = [
      ['now', 'Now', A.home],
      ['lords', 'Landlords', A.people],
      ['help', 'Questions', A.messages],
      ['terms', 'Terms', A.papers],
    ],
    wait = D.lords.filter((l) => l.st === 'new'),
    open = D.asks.filter((q) => q.st === 'open'),
    on = D.lords.filter((l) => l.st === 'on');
  const list = () => {
    const k = find.toLowerCase(),
      l = D.lords.filter(
        (x) =>
          (!only || x.st === only) &&
          (!k || (x.name + ' ' + x.b.map((b) => b.join(' ')).join(' ')).toLowerCase().includes(k)),
      );
    return l.map(lord).join('') || '<p class="mute">Nobody matches that.</p>';
  };
  const body = {
    now: () =>
      `<div class="rh"><div class="slab"><p>Homes on Halisi Rent</p><p class="big">${on.reduce((a, l) => a + doors(l), 0)}</p><div class="rows"><button data-go="lords"><span>Landlords active</span><b class="n">${on.length}</b></button><button data-go="help"><span>Questions open</span><b class="n">${open.length}</b></button></div></div><section><h2 class="sub">Waiting for a yes</h2>${wait.map(lord).join('') || '<p class="mute">Nobody is waiting.</p>'}</section></div><div class="rh"><section><h2 class="sub">Questions</h2>${open.map(ask).join('') || '<p class="mute">Everything is answered.</p>'}</section><section><h2 class="sub">What the team did</h2><div class="rows">${
        D.log
          .slice(0, 6)
          .map((l) => `<div><span>${esc(l.text)}</span><span class="mute">${short(l.at)}</span></div>`)
          .join('') || '<p class="mute">Nothing yet.</p>'
      }</div></section></div>`,
    lords: () =>
      `<div class="fbar"><div><label class="vh" for="fd">Find a landlord or building</label><input id="fd" type="search" placeholder="Name, building or town" value="${esc(find)}"></div><div class="seg" role="group" aria-label="Show">${[['', 'All'], ...Object.entries(ST)].map(([k, n]) => `<button type="button" data-only="${k}" aria-pressed="${only === k}">${n}</button>`).join('')}</div></div><div id="ll">${list()}</div>`,
    help: () =>
      `<div class="nrw">${[...open, ...D.asks.filter((q) => q.st !== 'open')].map(ask).join('')}</div>`,
    terms: () =>
      `<div class="nrw"><p class="lockd">${I(A.lock)}<span>Set by the lawyer. Admin and landlords can read them, not change them. ${esc(VERSION)}.</span></p><h2 class="sub">Tenancy agreement</h2><ol class="trm">${TENANCY.map(([a, b]) => `<li><b>${esc(a)}</b><p>${esc(b)}</p></li>`).join('')}</ol><h2 class="sub">Change to an agreement</h2><ol class="trm">${CHANGE.map(([a, b]) => `<li><b>${esc(a)}</b><p>${esc(b)}</p></li>`).join('')}</ol></div>`,
  }[tab]();
  v.innerHTML = `<div class="top"><h1>Admin</h1></div><p class="mute smp">Sample landlords. You never see who has paid what.</p><nav class="tabs" aria-label="Admin">${T.map(([k, n, d]) => `<button data-go="${k}" ${k === tab ? 'aria-current="page"' : ''}>${I(d)}<span>${n}</span>${(k === 'lords' && wait.length) || (k === 'help' && open.length) ? '<em aria-label="Something waiting"></em>' : ''}</button>`).join('')}</nav>${body}`;
  const fd = $('#fd');
  if (fd)
    fd.oninput = () => {
      find = fd.value;
      $('#ll').innerHTML = list();
    };
  v.onclick = (e) => {
    const x = e.target.closest('button')?.dataset;
    if (!x) return;
    if (x.go) {
      tab = x.go;
      admin(v);
    } else if ('only' in x) {
      only = x.only;
      admin(v);
    } else if (x.lord)
      one(
        D.lords.find((l) => l.id === x.lord),
        () => admin(v),
      );
    else if (x.ask)
      reply(
        D.asks.find((q) => q.id === x.ask),
        () => admin(v),
      );
  };
}
function one(l, done) {
  const set = (st, t) => () => {
      l.st = st;
      save(`${l.name}: ${t}`);
      toast(`${l.name} is ${ST[st].toLowerCase()}.`);
      done();
    },
    d = sheet(
      `<h2 id="dh">${esc(l.name)}</h2><p class="lead">${ST[l.st]}, joined ${short(l.at)}</p><div class="rows">${l.b.map((b) => `<div><span>${esc(b[0])}, ${esc(b[1])}</span><b class="n">${b[2]} doors</b></div>`).join('')}<div><span>Last here</span><b>${short(l.seen)}</b></div></div><form class="fields sg flat" novalidate><div><label for="l-p">Phone</label><input id="l-p" inputmode="tel" maxlength="16" placeholder="0712 345 678" value="${esc(l.phone)}"></div><div><label for="l-n">Note for the team</label><textarea id="l-n" rows="2" maxlength="300">${esc(l.note)}</textarea></div><p id="s-err" role="alert" hidden></p><button class="btn q">Save</button></form><div class="acts">${l.st === 'new' ? '<button type="button" class="btn m" data-act="yes">Approve</button>' : l.st === 'on' ? '<button type="button" class="btn q" data-act="off">Pause</button>' : '<button type="button" class="btn m" data-act="yes">Make active</button>'}</div>`,
      { yes: set('on', 'approved'), off: set('off', 'paused') },
    );
  $('form', d).onsubmit = (e) => {
    e.preventDefault();
    const p = $('#l-p', d).value.trim(),
      bad = p && !phone(p);
    $('#s-err', d).textContent = 'That is not a Kenyan mobile number.';
    $('#s-err', d).hidden = !bad;
    if (bad) return;
    l.phone = p;
    l.note = $('#l-n', d).value.trim();
    save(`${l.name}: details changed`);
    d.close();
    toast('Saved.');
    done();
  };
}
function reply(q, done) {
  const l = D.lords.find((x) => x.id === q.from),
    d = sheet(
      `<h2 id="dh">${esc(who(q.from))} asks</h2><p class="lead">${esc(q.text)}</p><form class="fields sg flat" novalidate><div><label for="q-a">Answer</label><textarea id="q-a" rows="4" maxlength="600">${esc(q.say)}</textarea></div><p id="s-err" role="alert" hidden></p><button class="btn m">Answer on WhatsApp</button></form>`,
    );
  $('form', d).onsubmit = (e) => {
    e.preventDefault();
    const t = $('#q-a', d).value.trim();
    $('#s-err', d).textContent = 'Please write an answer.';
    $('#s-err', d).hidden = !!t;
    if (!t) return;
    q.say = t;
    q.st = 'done';
    save(`Answered ${who(q.from)}`);
    open(wa(t).replace(/me\/\d+/, 'me/' + phone(l?.phone)), '_blank', 'noopener');
    d.close();
    toast('Saved. Press send in WhatsApp.');
    done();
  };
}
