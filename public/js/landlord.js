// The landlord's app: one list. Who owes comes first; one tap marks a home as paid.
import { $, esc, toast } from './ui.js';
import {
  state,
  change,
  pay,
  unpay,
  bill,
  owed,
  ahead,
  roll,
  ksh,
  iso,
  short,
  monthName,
  backup,
  restore,
  reset,
  homes,
} from './store.js';
import { I, A, sheet, read, showReceipt, phone, shell } from './desk.js';
import { csv, give } from './paper.js';
import { tick } from './bits.js';
import { write, amend, edit, signedFor } from './agree.js';
import { seeAs } from './tenant.js';
let tab = 'rent',
  order = null; // rows keep their place while you tick, and sort again when you come back
export const openTab = (t) => {
  tab = t;
  order = null;
};
const num = (x) => Number(String(x).replace(/[^\d]/g, '')) || 0;
export const FIX = { new: 'New', doing: 'Being fixed', done: 'Fixed' };
const NEXT = { new: ['doing', 'Start'], doing: ['done', 'Mark fixed'], done: ['new', 'Open again'] };
export const undo = (msg, fn, word = 'Undo') => {
  toast(msg);
  const k = document.createElement('button');
  k.textContent = word;
  k.onclick = () => {
    fn();
    $('#toast').classList.remove('on');
  };
  $('#toast').append(k);
};
const remind = (r, u) =>
  `Hi ${u.tenant.split(' ')[0]}, ${ksh(owed(u))} is still due for ${u.id}, ${r.building}. Pay ${r.no ? `${r.how} ${r.no}` : 'the usual way'}, account ${u.id}. Thank you.`;
const waTo = (r, u) => `https://wa.me/${phone(u.phone)}?text=${encodeURIComponent(remind(r, u))}`;
// one row that opens something
export const line = (attr, a, b, end = '', cls = '') =>
  `<button type="button" class="ln ${cls}" ${attr}><span><b>${a}</b>${b ? `<small>${b}</small>` : ''}</span><em>${end}</em></button>`;
const SUB = { payments: 'Payments', papers: 'Agreements', settings: 'Building' };
export function app(v) {
  roll();
  const r = state(),
    live = r.units.filter((u) => u.tenant),
    owe = live.filter((u) => owed(u) > 0),
    due = owe.reduce((a, u) => a + owed(u), 0),
    all = live.reduce((a, u) => a + bill(u), 0),
    again = () => location.hash === '#building' && app(v);
  if (!order || order.length !== r.units.length)
    order = r.units
      .map((u, i) => [!u.tenant ? 2 : owed(u) ? 0 : 1, i])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1])
      .map((x) => x[1]);
  const home = (i) => {
    const u = r.units[i],
      b = owed(u);
    return u.tenant
      ? `<div class="r ${b ? '' : 'on'}"><button type="button" class="r-m" data-u="${i}"><b>${esc(u.id)}</b><span>${esc(u.tenant)}</span><i>${b ? ksh(b).slice(4) : 'Paid'}</i></button>${tick(!b, `data-tick="${i}" aria-label="${esc(u.id)} has paid"`)}</div>`
      : `<div class="r off"><button type="button" class="r-m" data-u="${i}"><b>${esc(u.id)}</b><span>Add a tenant</span></button></div>`;
  };
  const views = {
    rent: () =>
      `<header class="sum"><p>${esc(r.building)}, ${monthName(r.month)}</p><h1 id="due">${live.length && !due ? 'All paid.' : ksh(due)}</h1><p>${!live.length ? 'Tap a home to add its tenant.' : due ? `still to collect, of ${ksh(all)}` : `${ksh(all)} is in.`}</p>${owe.length ? `<button type="button" class="btn q" data-remind>Remind ${owe.length === 1 ? owe[0].id : 'all ' + owe.length}</button>` : ''}</header>${r.claims
        .map(
          (c) =>
            `<div class="claim"><p><b>${esc(c.unit)}, ${esc(c.who)}</b> says ${ksh(c.amt)} was paid${c.ref ? `, code ${esc(c.ref)}` : ''}.</p><button type="button" class="btn s" data-yes="${esc(c.id)}">It arrived</button><button type="button" class="btn s q" data-no="${esc(c.id)}">Not yet</button></div>`,
        )
        .join(
          '',
        )}<div class="rows">${order.map(home).join('')}</div>${r.units.length < 60 ? '<button type="button" class="text" data-add>Add a home</button>' : ''}`,
    repairs: () =>
      `<header class="sum"><h1>Repairs</h1></header><form id="fxf" class="one" novalidate><label class="vh" for="fxt">What is broken</label><input id="fxt" maxlength="200" placeholder="What is broken?"><label class="vh" for="fxu">Home</label><select id="fxu">${r.units.map((u) => `<option>${esc(u.id)}</option>`).join('')}<option>Shared</option></select><button class="btn">Add</button></form><div class="lines">${
        r.repairs
          .slice()
          .sort((a, b) => (a.st === 'done') - (b.st === 'done'))
          .map(
            (x) =>
              `<div class="ln ${x.st}"><span><b>${esc(x.text)}</b><small>${esc(x.unit)}, ${short(x.at)}. <u>${FIX[x.st]}</u></small></span><button type="button" class="btn s q" data-fix="${esc(x.id)}">${NEXT[x.st][1]}</button></div>`,
          )
          .join('') || '<p class="soft">Nothing is broken.</p>'
      }</div>`,
    more: () =>
      `<header class="sum"><h1>More</h1></header><div class="lines">${line('data-t="payments"', 'Payments', 'Every payment and receipt', I(A.go))}${line('data-t="papers"', 'Agreements', 'Write one, sign it, keep it', I(A.go))}${line('data-t="settings"', 'Building', 'Name, due day and where tenants pay', I(A.go))}<a class="ln" href="#tenant"><span><b>Tenant page</b><small>What your tenants see</small></span><em>${I(A.go)}</em></a></div><h2>Your data</h2><p class="soft">It is saved on this device only. Keep a copy.</p><div class="lines">${line('id="bkp"', 'Back up to a file', '')}<label class="ln" for="rst-f"><span><b>Bring back a backup</b></span><input type="file" id="rst-f" accept="application/json,.json"></label><a class="ln" href="#setup"><span><b>Start a new building</b></span></a>${line('id="wipe"', 'Clear it and show the sample', '')}</div>`,
    payments: () => {
      const m = [...r.months.slice(-5)].reverse();
      return `${m.length ? `<dl class="facts" id="mons">${m.map((x) => `<div><dt>${monthName(x.m, 1)}</dt><dd>${ksh(x.got)} of ${ksh(x.billed)}</dd></div>`).join('')}</dl><h2>${monthName(r.month)} and before</h2>` : ''}<div class="lines">${r.pays.map((p, i) => line(`data-rc="${i}"`, `${esc(p.unit)}, ${esc(p.who)}`, `${short(p.at)}${p.how ? ', ' + esc(p.how) : ''}`, ksh(p.amt))).join('') || '<p class="soft">Nothing yet.</p>'}</div>${r.pays.length ? '<button type="button" class="text" id="csv">Download for Excel</button>' : ''}`;
    },
    papers: () =>
      `${live.length ? `<form id="npf" class="one" novalidate><label class="vh" for="npu">Tenant</label><select id="npu">${r.units.map((u, i) => (u.tenant ? `<option value="${i}">${esc(u.id)}, ${esc(u.tenant)}</option>` : '')).join('')}</select><button class="btn">Write one</button></form>` : '<p class="soft">Add a tenant to a home first.</p>'}<div class="lines">${r.papers.map((a) => line(`data-read="${esc(a.id)}"`, `${esc(a.unit)}, ${esc(a.body.tenant)}`, esc(a.name), a.sign ? 'Signed' : 'Waiting', 'pap')).join('')}</div><p class="soft">The terms are the same for everyone and cannot be edited. They are a draft until an advocate sets the final words.</p>`,
    settings: () =>
      `<form id="stf" class="fields" novalidate><div><label for="bn">Name</label><input id="bn" maxlength="40" value="${esc(r.building)}"></div><div><label for="bd">Rent is due on day</label><input id="bd" inputmode="numeric" maxlength="2" value="${r.due}"></div><div class="two"><div><label for="bh">Tenants pay to</label><select id="bh">${['Paybill', 'Till', 'Bank'].map((h) => `<option ${h === r.how ? 'selected' : ''}>${h}</option>`).join('')}</select></div><div><label for="bo">Number or bank</label><input id="bo" maxlength="24" value="${esc(r.no || '')}"></div></div><p id="s-err" role="alert" hidden></p><button class="btn">Save</button></form>`,
  };
  shell({
    tabs: [
      ['rent', 'Rent', r.claims.length],
      ['repairs', 'Repairs', r.repairs.some((x) => x.st === 'new')],
      ['more', 'More'],
    ],
    tab: SUB[tab] ? 'more' : tab,
  });
  v.innerHTML = `<div class="app">${SUB[tab] ? `<header class="sum"><button type="button" class="text back" data-t="more">${I(A.back)}More</button><h1>${SUB[tab]}</h1></header>` : ''}${views[tab]()}</div>`;
  const paid = (u, amt, o) => {
    const p = pay(u, amt, o);
    app(v);
    undo(`${u.id} paid ${ksh(amt)}.`, () => showReceipt(p), 'Receipt');
    const b = document.createElement('button');
    b.textContent = 'Undo';
    b.onclick = () => {
      unpay(p);
      again();
      $('#toast').classList.remove('on');
    };
    $('#toast').append(b);
  };
  v.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const x = b.dataset;
    if (x.t) {
      openTab(x.t);
      app(v);
      scrollTo(0, 0);
    } else if (x.tick != null) {
      const u = r.units[x.tick];
      if (!owed(u)) return one(+x.tick, again, paid);
      paid(u, owed(u));
      $(`[data-tick="${x.tick}"]`, v)?.focus({ preventScroll: true });
    } else if (x.u != null) one(+x.u, again, paid);
    else if ('add' in x) {
      let n = r.units.length + 1;
      while (r.units.some((u) => u.id === String(n))) n++;
      change((s) => {
        s.units.push({ ...homes(1)[0], id: String(n) });
        Object.assign(s, { kind: 'homes', floors: 1, per: s.units.length });
      });
      app(v);
      one(r.units.length - 1, again, paid);
    } else if ('remind' in x) remindAll();
    else if (x.yes) {
      const c = r.claims.find((k) => k.id === x.yes),
        u = r.units.find((k) => k.id === c.unit && k.tenant === c.who);
      change(() => (r.claims = r.claims.filter((k) => k !== c)));
      if (!u) {
        app(v);
        return toast('That tenant has moved out.');
      }
      paid(u, c.amt, { ref: c.ref });
    } else if (x.no) {
      const was = r.claims;
      change(() => (r.claims = was.filter((k) => k.id !== x.no)));
      app(v);
      undo('Removed. The balance stays as it was.', () => {
        change(() => (r.claims = was));
        again();
      });
    } else if (x.fix) {
      const k = r.repairs.find((q) => q.id === x.fix);
      change(() => (k.st = NEXT[k.st][0]));
      app(v);
      $(`[data-fix="${x.fix}"]`, v)?.focus();
    } else if (x.rc != null) receiptOf(+x.rc);
    else if (x.read) read(x.read, 'landlord', again);
    else if (b.id === 'csv') {
      give(new Blob([csv()], { type: 'text/csv' }), `Payments ${r.building} ${iso()}.csv`);
      toast('Saved to your downloads.');
    } else if (b.id === 'bkp') {
      give(new Blob([backup()], { type: 'application/json' }), `Halisi Rent ${r.building} ${iso()}.json`);
      toast('Backup saved to your downloads.');
    } else if (b.id === 'wipe') {
      if (!b.dataset.sure) {
        b.dataset.sure = 1;
        $('b', b).textContent = 'Press again to clear your building';
        return;
      }
      reset();
      openTab('rent');
      app(v);
      toast('The sample is back.');
    }
  };
  // a payment typed wrong can be taken out again, this month
  const receiptOf = (i) => {
    const p = r.pays[i],
      d = showReceipt(p);
    if (!(p.m === r.month || (!p.m && p.at.startsWith(r.month)))) return;
    const k = document.createElement('button');
    k.type = 'button';
    k.className = 'text';
    k.textContent = 'Remove this payment';
    k.onclick = () => {
      const back = unpay(p);
      d.close();
      app(v);
      undo('Payment removed.', () => {
        back();
        again();
      });
    };
    $('.acts', d).append(k);
  };
  const remindAll = () => {
    const d = sheet(
      `<h2 id="dh">Send a reminder</h2><p class="soft">WhatsApp opens with the message ready. You press send.</p><div class="lines rems">${owe.map((u) => `<a class="ln" href="${waTo(r, u)}" target="_blank" rel="noopener"><span><b>${esc(u.id)}, ${esc(u.tenant)}</b><small>${ksh(owed(u))}</small></span><em>Send</em></a>`).join('')}</div>`,
    );
    d.addEventListener('click', (e) => e.target.closest('a')?.classList.add('sent'));
  };
  const f = (id, fn) => {
    const q = $(id);
    if (q)
      q.onsubmit = (e) => {
        e.preventDefault();
        fn();
      };
  };
  f('#fxf', () => {
    const t = $('#fxt').value.trim();
    if (!t) {
      toast('Please say what is broken.');
      return $('#fxt').focus();
    }
    change(() =>
      r.repairs.unshift({ id: 'r' + Date.now(), unit: $('#fxu').value, text: t, at: iso(), st: 'new' }),
    );
    app(v);
  });
  f('#npf', () => {
    const i = +$('#npu').value;
    signedFor(r.units[i]) ? amend(r.units[i], again) : write(i, again);
  });
  f('#stf', () => {
    const name = $('#bn').value.trim(),
      day = num($('#bd').value),
      how = $('#bh').value,
      no = $('#bo').value.trim(),
      bad = !name
        ? 'Please name the building.'
        : day < 1 || day > 28
          ? 'The day must be 1 to 28.'
          : no && how !== 'Bank' && !/^\d{5,7}$/.test(no)
            ? `A ${how.toLowerCase()} number has 5 to 7 digits.`
            : '';
    $('#s-err').textContent = bad;
    $('#s-err').hidden = !bad;
    if (bad) return;
    change(() => Object.assign(r, { building: name, due: day, how, no }));
    toast('Saved.');
  });
  if ($('#rst-f'))
    $('#rst-f').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (restore(await file.text())) {
        openTab('rent');
        app(v);
        toast('Your building is back.');
      } else {
        toast('That file is not a Halisi Rent backup. Nothing was changed.');
        e.target.value = '';
      }
    };
}
// ---- one home
function one(i, done, paid) {
  const r = state(),
    u = r.units[i],
    bal = owed(u),
    up = ahead(u);
  if (!u.tenant) {
    const d = sheet(
      `<h2 id="dh">New tenant</h2><form class="fields" id="tf" novalidate><div class="two short"><div><label for="ti">Home</label><input id="ti" maxlength="8" autocomplete="off" value="${esc(u.id)}"></div><div><label for="tn">Tenant name</label><input id="tn" maxlength="60" autocomplete="off"></div></div><div><label for="tr">Rent a month, KSh</label><input id="tr" inputmode="numeric" value="${u.rent || ''}"></div><div><label for="tp">Phone, for reminders</label><input id="tp" inputmode="tel" maxlength="16" placeholder="0712 345 678" autocomplete="off"></div><p id="s-err" role="alert" hidden></p><button class="btn">Add</button></form>${r.units.length > 1 ? `<button type="button" class="text" data-act="del">Remove this home</button>` : ''}`,
      {
        del(b) {
          if (!b.dataset.sure) {
            b.dataset.sure = 1;
            b.textContent = 'Press again to remove it';
            return false;
          }
          change((s) => {
            s.units = s.units.filter((q) => q !== u);
            Object.assign(s, { kind: 'homes', floors: 1, per: s.units.length });
          });
          done();
        },
      },
    );
    $('form', d).onsubmit = (e) => {
      e.preventDefault();
      const id = $('#ti').value.trim(),
        n = $('#tn').value.trim(),
        a = num($('#tr').value),
        ph = $('#tp').value.trim(),
        bad = !id
          ? 'Please name the home.'
          : r.units.some((q) => q !== u && q.id.toLowerCase() === id.toLowerCase())
            ? `There is already a home called ${id}.`
            : !n
              ? 'Please add the tenant’s name.'
              : a < 500
                ? 'Please add the monthly rent.'
                : ph && !phone(ph)
                  ? 'That is not a Kenyan mobile number.'
                  : '';
      $('#s-err', d).textContent = bad;
      $('#s-err', d).hidden = !bad;
      if (bad) return;
      change(() => Object.assign(u, { id, tenant: n, rent: a, paid: 0, arr: 0, phone: ph }));
      d.close();
      done();
      toast(n + ' added.');
    };
    return;
  }
  const paper = r.papers.find(
      (a) => a.unit === u.id && a.body.tenant === u.tenant && a.name === 'Tenancy agreement',
    ),
    act = (a, n) => `<button type="button" class="ln" data-act="${a}"><span><b>${n}</b></span></button>`,
    d = sheet(
      `<p class="soft">${esc(u.id)}, ${esc(u.tenant)}</p><h2 id="dh" class="amt">${bal ? ksh(bal) : 'Paid'}</h2><p class="soft">${bal ? `still owed${u.paid ? `. ${ksh(u.paid)} came in` : ''}${u.arr > 0 ? `. ${ksh(u.arr)} is from before` : ''}.` : up ? ksh(up) + ' ahead.' : `${ksh(u.paid)} this month.`}</p><form id="pf" class="fields" novalidate><div><label for="amt">${bal ? 'What came in, KSh' : 'Record more, KSh'}</label><input id="amt" inputmode="numeric" value="${bal || ''}"></div><div class="seg" role="radiogroup" aria-label="Paid by">${['M-Pesa', 'Bank', 'Cash'].map((h, k) => `<label><input type="radio" name="how" value="${h}" ${k ? '' : 'checked'}><span>${h}</span></label>`).join('')}</div><p id="s-err" role="alert" hidden></p><button class="btn">Save</button></form><div class="lines">${bal ? `<a class="ln" href="${waTo(r, u)}" target="_blank" rel="noopener"><span><b>Remind on WhatsApp</b></span></a>` : ''}${paper ? act('read', 'Open the agreement') : act('new', 'Write an agreement')}${act('see', 'See their page')}${act('ed', 'Edit')}${act('out', 'Moved out')}</div>`,
      {
        read: () => setTimeout(() => read(paper.id, 'landlord', done)),
        new: () => setTimeout(() => write(i, done)),
        ed: () => setTimeout(() => edit(u, done)),
        see() {
          seeAs(u.id);
          location.hash = '#tenant';
        },
        out(b) {
          if (!b.dataset.sure) {
            b.dataset.sure = 1;
            $('b', b).textContent = `Press again: ${u.id} becomes empty`;
            return false;
          }
          const was = { ...u };
          change(() => Object.assign(u, { tenant: '', paid: 0, arr: 0, phone: '' }));
          done();
          undo(`${u.id} is empty now.`, () => {
            change(() => Object.assign(u, was));
            done();
          });
        },
      },
    );
  $('#pf', d).onsubmit = (e) => {
    e.preventDefault();
    const a = num($('#amt', d).value),
      bad =
        a < 1
          ? 'Please type the amount paid.'
          : a > u.rent * 24
            ? 'That is more than two years of rent.'
            : '';
    $('#s-err', d).textContent = bad;
    $('#s-err', d).hidden = !bad;
    if (bad) return;
    d.close();
    paid(u, a, { how: $('[name=how]:checked', d).value });
  };
}
