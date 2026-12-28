// The landlord's page: rent, payments, repairs, agreements, settings.
import { $, $$, esc, toast, calm } from './ui.js';
import {
  state,
  change,
  pay,
  status,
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
} from './store.js';
import { I, A, sheet, read, showReceipt, phone, shell } from './desk.js';
import { csv, give } from './paper.js';
import { grid, legend, count, WORD } from './tiles.js';
import { write, amend, edit, signedFor } from './agree.js';
import { seeAs } from './tenant.js';
import { SPACES } from './config.js';
let tab = 'rent',
  only = '',
  look = 'doors',
  last = 0;
export const openTab = (t) => {
  tab = t;
  only = '';
};
export const FIX = { new: 'New', doing: 'Being fixed', done: 'Fixed' };
const sum = (u) => ({
  billed: u.reduce((a, x) => a + (x.tenant ? bill(x) : 0), 0),
  got: u.reduce((a, x) => a + (x.tenant ? Math.min(x.paid, bill(x)) : 0), 0),
  owe: u.filter((x) => owed(x) > 0),
  empty: u.filter((x) => !x.tenant),
});
const plain = (n) => Math.round(n).toLocaleString('en-KE'),
  num = (x) => Number(String(x).replace(/[^\d]/g, '')) || 0;
const undo = (msg, fn) => {
  toast(msg);
  const k = document.createElement('button');
  k.className = 'link';
  k.textContent = 'Undo';
  k.onclick = () => {
    fn();
    $('#toast').classList.remove('on');
  };
  $('#toast').append(k);
};
const remind = (r, u) =>
  `Hi ${u.tenant.split(' ')[0]}, ${ksh(owed(u))} is still due for ${u.id}, ${r.building}. Pay ${r.no ? `${r.how} ${r.no}` : 'our usual paybill'}, account ${u.id}. Thank you.`;
const waTo = (r, u) => `https://wa.me/${phone(u.phone)}?text=${encodeURIComponent(remind(r, u))}`;
export function app(v) {
  roll();
  const r = state(),
    s = sum(r.units),
    pct = s.billed ? Math.round((s.got / s.billed) * 100) : 0,
    again = () => location.hash === '#building' && app(v);
  const list = () => {
    const k = r.units
      .map((u, i) => [u, i])
      .filter(([u]) => !only || (only === 'owe' ? owed(u) > 0 : !u.tenant));
    return k.length
      ? `<div class="list">${k
          .map(
            ([u, i]) =>
              `<button type="button" data-u="${i}"><b>${u.id}</b><span>${esc(u.tenant || 'No tenant')}</span><i class="${status(u)}">${WORD[status(u)]}</i><b class="amt">${u.tenant ? ksh(owed(u) || Math.max(bill(u), u.paid)) : ''}</b></button>`,
          )
          .join('')}</div>`
      : `<p class="mute nothing">${only === 'owe' ? 'Everyone has paid.' : 'Every door has a tenant.'}</p>`;
  };
  const views = {
    rent: () =>
      `${r.claims
        .map(
          (c) =>
            `<div class="claim"><p><b>${esc(c.unit)}, ${esc(c.who)}</b> says ${ksh(c.amt)} was paid${c.ref ? `, code ${esc(c.ref)}` : ''}. Did it arrive?</p><button type="button" class="btn s m" data-yes="${esc(c.id)}">Yes, record it</button><button type="button" class="btn s q" data-no="${esc(c.id)}">Not yet</button></div>`,
        )
        .join('')}
<section class="sumup"><div><p class="lab">Collected</p><p class="big" id="got" data-v="${last}"><small>KSh</small> <span>${plain(last)}</span></p><div class="meter" role="img" aria-label="${pct} percent of ${ksh(s.billed)}"><i style="width:${pct}%"></i></div><p class="mute">of ${ksh(s.billed)} this month</p></div>
<dl><div><dt>Still owed</dt><dd class="${s.billed - s.got ? 'hot' : ''}">${s.billed - s.got ? ksh(s.billed - s.got) : 'Nothing'}</dd></div><div><dt>Doors that owe</dt><dd>${s.owe.length || 'None'}</dd></div><div><dt>Empty doors</dt><dd>${s.empty.length || 'None'}</dd></div></dl></section>
<div class="bar2"><div class="seg" role="group" aria-label="Show">${[
        ['', 'All', r.units.length],
        ['owe', 'Owes', s.owe.length],
        ['free', 'Empty', s.empty.length],
      ]
        .map(
          ([k, n, c]) =>
            `<button type="button" data-only="${k}" aria-pressed="${only === k}">${n}<span>${c}</span></button>`,
        )
        .join(
          '',
        )}</div><div class="seg" role="group" aria-label="View"><button type="button" data-look="doors" aria-pressed="${look === 'doors'}">Doors</button><button type="button" data-look="list" aria-pressed="${look === 'list'}">List</button></div>${s.owe.length ? '<button type="button" class="btn s q rem" data-remind>Remind who owes</button>' : ''}</div>
<div id="doors" class="${only}">${look === 'doors' && !only ? grid(r) + legend() : list()}</div>`,
    payments: () => {
      const months = [...r.months.slice(-5), { m: r.month, billed: s.billed, got: s.got }],
        top = Math.max(1, ...months.map((m) => m.billed));
      return `${months.length > 1 ? `<ul class="mons" aria-label="Rent collected each month">${months.map((m) => `<li><span class="col"><i style="height:${(m.billed / top) * 100}%"></i><u style="height:${(m.got / top) * 100}%"></u></span><b>${monthName(m.m).slice(0, 3)}</b><span>${m.billed ? Math.round((m.got / m.billed) * 100) : 0}%</span></li>`).join('')}</ul>` : ''}
<div class="hd"><h2>Received</h2>${r.pays.length ? '<button type="button" class="link" id="csv">Download for Excel</button>' : ''}</div>${
        r.pays.length
          ? `<div class="list pays">${r.pays.map((p, i) => `<button type="button" data-rc="${i}"><b>${esc(p.unit)}</b><span>${esc(p.who)}</span><span class="mute">${short(p.at)}${p.how ? ', ' + esc(p.how) : ''}</span><b class="amt">${ksh(p.amt)}</b></button>`).join('')}</div>`
          : '<p class="mute nothing">Nothing yet. Tap a door in Rent to record a payment.</p>'
      }`;
    },
    repairs: () =>
      `<form id="fxf" class="one" novalidate><label class="vh" for="fxu">Door</label><select id="fxu">${r.units.map((u) => `<option>${u.id}</option>`).join('')}<option>Shared</option></select><label class="vh" for="fxt">What is broken</label><input id="fxt" maxlength="200" placeholder="What is broken?"><button class="btn m">Add</button></form>${
        r.repairs
          .slice()
          .sort((a, b) => (a.st === 'done') - (b.st === 'done'))
          .map(
            (x) =>
              `<div class="fix ${x.st}"><b>${esc(x.unit)}</b><p>${esc(x.text)}<span class="mute">${short(x.at)}</span></p><div class="seg" role="group" aria-label="Where it stands">${Object.entries(
                FIX,
              )
                .map(
                  ([k, n]) =>
                    `<button type="button" data-fix="${esc(x.id)}" data-st="${k}" aria-pressed="${x.st === k}">${n}</button>`,
                )
                .join('')}</div></div>`,
          )
          .join('') || '<p class="mute nothing">Nothing is broken. What a tenant reports shows here.</p>'
      }`,
    papers: () =>
      `${
        r.units.some((u) => u.tenant)
          ? `<form id="npf" class="one" novalidate><label class="vh" for="npu">Tenant</label><select id="npu">${r.units.map((u, i) => (u.tenant ? `<option value="${i}">${u.id}, ${esc(u.tenant)}</option>` : '')).join('')}</select><button class="btn m">Write an agreement</button></form>`
          : '<p class="mute nothing">Add a tenant to a door first.</p>'
      }${r.papers.length ? `<div class="list papers">${r.papers.map((a) => `<button type="button" class="pap" data-read="${esc(a.id)}"><b>${esc(a.unit)}</b><span>${esc(a.body.tenant)}</span><span class="mute">${esc(a.name)}</span><i class="${a.sign ? 'paid' : 'part'}">${a.sign ? 'Signed' : 'Waiting'}</i></button>`).join('')}</div>` : ''}<p class="note">${I(A.lock)}<span>The terms are the same for everyone. A lawyer sets them, and nobody can change them here. The words you see now are a draft.</span></p>`,
    settings: () =>
      `<form id="stf" class="fields narrow" novalidate><div><label for="bn">Name of the building</label><input id="bn" maxlength="40" value="${esc(r.building)}"></div><div class="two"><div><label for="bd">Rent is due on day</label><input id="bd" inputmode="numeric" maxlength="2" value="${r.due}"></div><div><label for="bh">Tenants pay to</label><select id="bh">${['Paybill', 'Till', 'Bank'].map((h) => `<option ${h === r.how ? 'selected' : ''}>${h}</option>`).join('')}</select></div></div><div><label for="bo">Number, or the bank name</label><input id="bo" maxlength="24" value="${esc(r.no || '')}"></div><p id="s-err" role="alert" hidden></p><button class="btn m">Save</button></form>
<div class="acts2"><h2>Your data</h2><p class="mute">It is saved in this browser only. Keep a copy.</p><button type="button" class="row" id="bkp"><span>Back up to a file</span>${I(A.go)}</button><label class="row" for="rst-f"><span>Bring back a backup</span>${I(A.go)}<input type="file" id="rst-f" accept="application/json,.json"></label><a class="row" href="#setup"><span>Add a new building</span>${I(A.go)}</a><button type="button" class="row hot" id="wipe"><span>Clear it and show the sample</span>${I(A.go)}</button></div>`,
  };
  const news = r.repairs.some((x) => x.st === 'new');
  v.innerHTML = shell({
    name: 'Landlord',
    title:
      tab === 'rent'
        ? monthName(r.month)
        : { payments: 'Payments', repairs: 'Repairs', papers: 'Agreements', settings: 'Settings' }[tab],
    note: esc(r.building) + (r.sample ? ', a sample. Try anything.' : ''),
    tabs: [
      ['rent', 'Rent', A.rent, r.claims.length],
      ['payments', 'Payments', A.money],
      ['repairs', 'Repairs', A.repairs, news],
      ['papers', 'Papers', A.papers],
      ['settings', 'Settings', A.settings],
    ],
    tab,
    body: views[tab](),
  });
  const g = $('#got');
  if (g) {
    const n = $('span', g);
    n.dataset.v = last;
    count(n, s.got, plain, calm());
    last = s.got;
  }
  v.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const x = b.dataset;
    if (x.t) {
      tab = x.t;
      only = '';
      app(v);
      scrollTo(0, 0);
    } else if ('only' in x) {
      only = x.only;
      app(v);
      $(`[data-only="${only}"]`, v).focus();
    } else if (x.look) {
      look = x.look;
      only = '';
      app(v);
      $(`[data-look="${look}"]`, v).focus();
    } else if (x.u != null) door(+x.u, again);
    else if ('remind' in x) remindAll();
    else if (x.yes) {
      const c = r.claims.find((k) => k.id === x.yes),
        u = r.units.find((k) => k.id === c.unit && k.tenant === c.who);
      change(() => (r.claims = r.claims.filter((k) => k !== c)));
      if (!u) {
        app(v);
        return toast('That tenant has moved out.');
      }
      const p = pay(u, c.amt, { ref: c.ref });
      app(v);
      toast(`${ksh(c.amt)} saved for ${u.id}. Receipt ${p.id} is on their page.`);
    } else if (x.no) {
      const was = r.claims;
      change(() => (r.claims = was.filter((k) => k.id !== x.no)));
      app(v);
      undo('Removed. The balance stays as it was.', () => {
        change(() => (r.claims = was));
        again();
      });
    } else if (x.fix) {
      change(() => (r.repairs.find((k) => k.id === x.fix).st = x.st));
      app(v);
      $(`[data-fix="${x.fix}"][data-st="${x.st}"]`, v)?.focus();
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
        $('span', b).textContent = 'Press again to clear your building';
        return;
      }
      reset();
      tab = 'rent';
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
    k.className = 'link';
    k.textContent = 'Remove this payment';
    k.onclick = () => {
      const u = r.units.find((q) => q.id === p.unit && q.tenant === p.who),
        was = r.pays.slice();
      change(() => {
        r.pays = r.pays.filter((q) => q !== p);
        if (u) u.paid = Math.max(0, u.paid - p.amt);
      });
      d.close();
      app(v);
      undo('Payment removed.', () => {
        change(() => {
          r.pays = was;
          if (u) u.paid += p.amt;
        });
        again();
      });
    };
    $('.acts', d).append(k);
  };
  const remindAll = () => {
    const d = sheet(
      `<h2 id="dh">Remind who owes</h2><p class="lead">WhatsApp opens with the words ready. You press send.</p><div class="list rems">${s.owe.map((u) => `<a href="${waTo(r, u)}" target="_blank" rel="noopener"><b>${u.id}</b><span>${esc(u.tenant)}</span><b class="amt">${ksh(owed(u))}</b><i>${phone(u.phone) ? 'Send' : 'Pick in WhatsApp'}</i></a>`).join('')}</div>`,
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
      due = num($('#bd').value),
      how = $('#bh').value,
      no = $('#bo').value.trim(),
      bad = !name
        ? 'Please name the building.'
        : due < 1 || due > 28
          ? 'The day must be 1 to 28.'
          : no && how !== 'Bank' && !/^\d{5,7}$/.test(no)
            ? `A ${how.toLowerCase()} number has 5 to 7 digits.`
            : '';
    $('#s-err').textContent = bad;
    $('#s-err').hidden = !bad;
    if (bad) return;
    change(() => Object.assign(r, { building: name, due, how, no }));
    app(v);
    toast('Saved.');
  });
  if ($('#rst-f'))
    $('#rst-f').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (restore(await file.text())) {
        tab = 'rent';
        app(v);
        toast('Your building is back.');
      } else {
        toast('That file is not a Halisi Rent backup. Nothing was changed.');
        e.target.value = '';
      }
    };
}
// ---- one door
function door(i, done) {
  const r = state(),
    u = r.units[i],
    bal = owed(u),
    up = ahead(u);
  if (!u.tenant) {
    const d = sheet(
      `<h2 id="dh">${u.id} is empty</h2><form class="fields" id="tf" novalidate><div><label for="tn">Tenant name</label><input id="tn" maxlength="60" autocomplete="off"></div><div class="two"><div><label for="tr">Rent a month, KSh</label><input id="tr" inputmode="numeric" value="${u.rent || ''}"></div><div><label for="tp">Phone</label><input id="tp" inputmode="tel" maxlength="16" placeholder="0712 345 678" autocomplete="off"></div></div><p id="s-err" role="alert" hidden></p><button class="btn m">Add tenant</button></form><p class="after"><a class="link" href="${SPACES}/#list">Business unit? List it on Halisi Spaces</a></p>`,
      {},
      'side',
    );
    $('form', d).onsubmit = (e) => {
      e.preventDefault();
      const n = $('#tn').value.trim(),
        a = num($('#tr').value),
        ph = $('#tp').value.trim(),
        bad = !n
          ? 'Please add the tenant’s name.'
          : a < 500
            ? 'Please add the monthly rent.'
            : ph && !phone(ph)
              ? 'That is not a Kenyan mobile number.'
              : '';
      $('#s-err', d).textContent = bad;
      $('#s-err', d).hidden = !bad;
      if (bad) return;
      change(() => Object.assign(u, { tenant: n, rent: a, paid: 0, arr: 0, phone: ph }));
      d.close();
      done();
      toast(n + ' added.');
    };
    return;
  }
  const st = status(u),
    paper = r.papers.find(
      (a) => a.unit === u.id && a.body.tenant === u.tenant && a.name === 'Tenancy agreement',
    ),
    row = (a, n, cls = '') =>
      `<button type="button" class="row ${cls}" data-act="${a}"><span>${n}</span>${I(A.go)}</button>`,
    d = sheet(
      `<p class="d-id">${u.id}</p><h2 id="dh">${esc(u.tenant)}</h2><p class="d-big ${st}">${bal ? ksh(bal) : 'Paid'}<span>${bal ? 'still owed' : up ? ksh(up) + ' ahead' : ksh(u.paid) + ' this month'}</span></p><dl class="facts"><div><dt>Rent</dt><dd>${ksh(u.rent)}</dd></div>${u.arr > 0 ? `<div><dt>From before</dt><dd>${ksh(u.arr)}</dd></div>` : ''}${u.paid ? `<div><dt>Paid this month</dt><dd>${ksh(u.paid)}</dd></div>` : ''}</dl>
<form id="pf" class="fields" novalidate><div><label for="amt">Record a payment, KSh</label><input id="amt" inputmode="numeric" value="${bal || ''}"></div><div class="seg" role="radiogroup" aria-label="Paid by">${['M-Pesa', 'Bank', 'Cash'].map((h, k) => `<label><input type="radio" name="how" value="${h}" ${k ? '' : 'checked'}><span>${h}</span></label>`).join('')}</div><div><label for="ref">Code, if any</label><input id="ref" maxlength="20" autocapitalize="characters" autocomplete="off"></div><p id="s-err" role="alert" hidden></p><button class="btn m">Save the payment</button></form>
<div class="rowsx">${bal ? `<a class="row" href="${waTo(r, u)}" target="_blank" rel="noopener"><span>Remind on WhatsApp</span>${I(A.go)}</a>` : ''}${paper ? row('read', 'Open the agreement') : row('new', 'Write the agreement')}${row('see', 'See their page')}${row('ed', 'Edit details')}${row('out', 'Moved out', 'hot')}</div>`,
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
            $('span', b).textContent = `Press again: ${u.id} becomes empty`;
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
      'side',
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
    const p = pay(u, a, {
      how: $('[name=how]:checked', d).value,
      ref: $('#ref', d).value.trim().toUpperCase(),
    });
    d.close();
    done();
    toast(`${ksh(a)} saved for ${u.id}.`);
    const k = document.createElement('button');
    k.className = 'link';
    k.textContent = 'Receipt';
    k.onclick = () => showReceipt(p);
    $('#toast').append(k);
  };
}
