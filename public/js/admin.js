// The admin portal, for the people who run Halisi Rent. It never shows who has paid what.
import { $, esc, toast, wa } from './ui.js';
import { iso, short } from './store.js';
import { I, A, sheet, phone, shell } from './desk.js';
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
  `<button type="button" data-lord="${esc(l.id)}"><b>${esc(l.name)}</b><span class="mute">${esc(l.b.map((b) => b[0]).join(', '))}</span><i class="${{ new: 'part', on: 'paid', off: 'empty' }[l.st]}">${ST[l.st]}</i></button>`;
const ask = (q) =>
  `<button type="button" data-ask="${esc(q.id)}"><b>${esc(q.text)}</b><span class="mute">${esc(who(q.from))}, ${short(q.at)}</span><i class="${q.st === 'open' ? 'part' : 'paid'}">${q.st === 'open' ? 'Open' : 'Answered'}</i></button>`;
const box = (l, f, none) =>
  l.length ? `<div class="list wide">${l.map(f).join('')}</div>` : `<p class="mute nothing">${none}</p>`;
export function admin(v) {
  const wait = D.lords.filter((l) => l.st === 'new'),
    open = D.asks.filter((q) => q.st === 'open'),
    on = D.lords.filter((l) => l.st === 'on');
  const list = () => {
    const k = find.toLowerCase();
    return box(
      D.lords.filter(
        (x) =>
          (!only || x.st === only) &&
          (!k || (x.name + ' ' + x.b.map((b) => b.join(' ')).join(' ')).toLowerCase().includes(k)),
      ),
      lord,
      'Nobody matches that.',
    );
  };
  const terms = (l) =>
    `<ol class="trm">${l.map(([a, b]) => `<li><b>${esc(a)}</b><p>${esc(b)}</p></li>`).join('')}</ol>`;
  const body = {
    now: () =>
      `<section class="sumup"><div><p class="lab">Homes on Halisi Rent</p><p class="big">${on.reduce((a, l) => a + doors(l), 0)}</p></div><dl><div><dt>Landlords active</dt><dd>${on.length || 'None'}</dd></div><div><dt>Waiting for a yes</dt><dd class="${wait.length ? 'hot' : ''}">${wait.length || 'None'}</dd></div><div><dt>Questions open</dt><dd>${open.length || 'None'}</dd></div></dl></section><h2>Waiting for a yes</h2>${box(wait, lord, 'Nobody is waiting.')}<h2>Questions</h2>${box(open, ask, 'Everything is answered.')}${
        D.log.length
          ? `<h2>What the team did</h2><ul class="log">${D.log
              .slice(0, 6)
              .map((l) => `<li><span>${esc(l.text)}</span><span class="mute">${short(l.at)}</span></li>`)
              .join('')}</ul>`
          : ''
      }`,
    lords: () =>
      `<div class="bar2"><div class="find"><label class="vh" for="fd">Find a landlord or building</label><input id="fd" type="search" placeholder="Name, building or town" value="${esc(find)}"></div><div class="seg" role="group" aria-label="Show">${[['', 'All'], ...Object.entries(ST)].map(([k, n]) => `<button type="button" data-only="${k}" aria-pressed="${only === k}">${n}</button>`).join('')}</div></div><div id="ll">${list()}</div>`,
    help: () => box([...open, ...D.asks.filter((q) => q.st !== 'open')], ask, 'No questions yet.'),
    terms: () =>
      `<p class="note">${I(A.lock)}<span>Set by the lawyer. Admin and landlords can read them, not change them. ${esc(VERSION)}.</span></p><h2>Tenancy agreement</h2>${terms(TENANCY)}<h2>Change to an agreement</h2>${terms(CHANGE)}`,
  }[tab]();
  v.innerHTML = shell({
    name: 'Admin',
    title: { now: 'Admin', lords: 'Landlords', help: 'Questions', terms: 'Terms' }[tab],
    note: 'Sample landlords. You never see who has paid what.',
    tabs: [
      ['now', 'Now', A.rent],
      ['lords', 'Landlords', A.people, wait.length],
      ['help', 'Questions', A.chat, open.length],
      ['terms', 'Terms', A.papers],
    ],
    tab,
    body,
  });
  const fd = $('#fd');
  if (fd)
    fd.oninput = () => {
      find = fd.value;
      $('#ll').innerHTML = list();
    };
  v.onclick = (e) => {
    const x = e.target.closest('button')?.dataset;
    if (!x) return;
    if (x.t) {
      tab = x.t;
      admin(v);
      scrollTo(0, 0);
    } else if ('only' in x) {
      only = x.only;
      admin(v);
      $(`[data-only="${only}"]`, v).focus();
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
      `<h2 id="dh">${esc(l.name)}</h2><p class="lead">${ST[l.st]}, joined ${short(l.at)}</p><dl class="facts">${l.b.map((b) => `<div><dt>${esc(b[0])}, ${esc(b[1])}</dt><dd>${b[2]} doors</dd></div>`).join('')}<div><dt>Last here</dt><dd>${short(l.seen)}</dd></div></dl><form class="fields " novalidate><div><label for="l-p">Phone</label><input id="l-p" inputmode="tel" maxlength="16" placeholder="0712 345 678" value="${esc(l.phone)}"></div><div><label for="l-n">Note for the team</label><textarea id="l-n" rows="2" maxlength="300">${esc(l.note)}</textarea></div><p id="s-err" role="alert" hidden></p><button class="btn q">Save</button></form><div class="acts">${l.st === 'new' ? '<button type="button" class="btn m" data-act="yes">Approve</button>' : l.st === 'on' ? '<button type="button" class="btn q" data-act="off">Pause</button>' : '<button type="button" class="btn m" data-act="yes">Make active</button>'}</div>`,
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
      `<h2 id="dh">${esc(who(q.from))} asks</h2><p class="lead">${esc(q.text)}</p><form class="fields " novalidate><div><label for="q-a">Answer</label><textarea id="q-a" rows="4" maxlength="600">${esc(q.say)}</textarea></div><p id="s-err" role="alert" hidden></p><button class="btn m">Answer on WhatsApp</button></form>`,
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
