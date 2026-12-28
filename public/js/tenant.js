// What a tenant sees: what is owed, how to pay, receipts, repairs, papers. One page.
import { $, esc, toast } from './ui.js';
import { state, change, owed, roll, ksh, iso, short, monthName } from './store.js';
import { I, A, sheet, read, showReceipt } from './desk.js';
import { nice } from './paper.js';
let at = 'A4';
export const seeAs = (id) => (at = id);
const STEP = ['Seen', 'Being fixed', 'Fixed'];
const dueDay = (due) => {
  const d = new Date(),
    n = new Date(d.getFullYear(), d.getMonth() + (d.getDate() >= due ? 1 : 0), due);
  return n.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
};
export function tenant(v) {
  roll();
  const r = state(),
    all = r.units.filter((x) => x.tenant),
    u = all.find((x) => x.id === at) || all[0];
  if (!u) {
    v.innerHTML = `<div class="empty"><h1>No tenants yet.</h1><p>Add a tenant to a door first. Then this page shows what they see.</p><a class="btn m" href="#building">Open the building</a></div>`;
    return;
  }
  const bal = owed(u),
    ps = r.pays.filter((p) => p.unit === u.id && p.who === u.tenant),
    mine = r.repairs.filter((x) => x.unit === u.id),
    papers = r.papers.filter((a) => a.unit === u.id && a.body.tenant === u.tenant),
    said = r.claims.find((c) => c.unit === u.id && c.who === u.tenant),
    due = papers.find((a) => !a.sign),
    done = papers.filter((a) => a.sign),
    copy = (l, t) =>
      `<button type="button" class="cp" data-cp="${esc(t)}"><span>${l}</span><b>${esc(t)}</b>${I(A.copy)}</button>`;
  v.innerHTML = `<div class="ten"><header class="top"><div><h1>${u.id}</h1><p class="mute">${esc(r.building)}</p></div><div class="as"><label for="as">You are looking as</label><select id="as">${all.map((x) => `<option ${x === u ? 'selected' : ''} value="${x.id}">${x.id}, ${esc(x.tenant)}</option>`).join('')}</select></div></header>
${due ? `<button type="button" class="due" data-read="${esc(due.id)}"><span><b>${esc(due.name)}</b>Read it, then sign</span>${I(A.go)}</button>` : ''}
<section class="owe ${bal ? '' : 'ok'}"><p>${bal ? 'You owe' : 'You have paid for ' + monthName(r.month)}</p><p class="big">${ksh(bal || Math.max(0, u.paid))}</p>${
    bal
      ? `<div class="cps">${r.no ? copy(esc(r.how || 'Paybill'), r.no) : `<p class="cp"><span>${esc(r.how || 'Paybill')}</span><b>Ask your landlord</b></p>`}${copy('Account', u.id)}</div><p class="small">Pay from your own M-Pesa menu. The money goes straight to your landlord.</p>${said ? `<p class="told"><b>You told your landlord.</b> ${ksh(said.amt)}, waiting for a yes.</p>` : '<button type="button" class="btn w" data-told>I have paid</button>'}`
      : `<p class="small">Next rent is due on ${dueDay(r.due)}.</p>`
  }</section>
<section><h2>Receipts</h2>${ps.length ? `<div class="list pays">${ps.map((p) => `<button type="button" data-rc="${r.pays.indexOf(p)}"><b>${short(p.at)}</b><span>${esc(p.how || '')}</span><b class="amt">${ksh(p.amt)}</b></button>`).join('')}</div>` : '<p class="mute">They show here after your landlord records a payment.</p>'}</section>
<section><h2>Something broken?</h2><form id="rf" class="one" novalidate><label class="vh" for="rt">Tell your landlord</label><input id="rt" maxlength="200" placeholder="The kitchen tap is leaking"><button class="btn m">Report it</button></form>${mine
    .map(
      (x) =>
        `<div class="step ${x.st}"><p>${esc(x.text)}</p><ol>${STEP.map((n, i) => `<li class="${i <= ['new', 'doing', 'done'].indexOf(x.st) ? 'on' : ''}">${n}</li>`).join('')}</ol></div>`,
    )
    .join('')}</section>
${done.length ? `<section><h2>Papers</h2><div class="list papers">${done.map((a) => `<button type="button" class="pap" data-read="${esc(a.id)}"><b>${esc(a.name)}</b><span></span><span class="mute">Signed ${nice(a.sign.at)}</span><i class="paid">Open</i></button>`).join('')}</div></section>` : ''}</div>`;
  $('#as').onchange = (e) => {
    at = e.target.value;
    tenant(v);
  };
  $('#rf').onsubmit = (e) => {
    e.preventDefault();
    const t = $('#rt').value.trim();
    if (!t) {
      toast('Please say what is broken.');
      return $('#rt').focus();
    }
    change(() => r.repairs.unshift({ id: 'r' + Date.now(), unit: u.id, text: t, at: iso(), st: 'new' }));
    tenant(v);
    toast('Reported. Your landlord sees it now.');
  };
  v.onclick = async (e) => {
    const b = e.target.closest('button'),
      x = b?.dataset;
    if (!x) return;
    if (x.rc != null) showReceipt(r.pays[+x.rc]);
    else if (x.read) read(x.read, 'tenant', () => tenant(v));
    else if (x.cp) {
      try {
        await navigator.clipboard.writeText(x.cp);
        toast(`${x.cp} copied.`);
      } catch {
        toast('Your browser blocked copying. Press and hold the number instead.');
      }
    } else if ('told' in x) tell();
  };
  const tell = () => {
    const d = sheet(
      `<h2 id="dh">Tell your landlord</h2><p class="lead">They check their phone, press yes, and your receipt appears here.</p><form class="fields" novalidate><div><label for="k-a">Amount, KSh</label><input id="k-a" inputmode="numeric" value="${bal}"></div><div><label for="k-r">M-Pesa code, if you have it</label><input id="k-r" maxlength="20" autocapitalize="characters" autocomplete="off"></div><p id="s-err" role="alert" hidden></p><button class="btn m">Tell them</button></form>`,
    );
    $('form', d).onsubmit = (e) => {
      e.preventDefault();
      const a = Number($('#k-a', d).value.replace(/[^\d]/g, '')) || 0,
        bad =
          a < 1
            ? 'Please type the amount paid.'
            : a > u.rent * 24
              ? 'That is more than two years of rent.'
              : '';
      $('#s-err', d).textContent = bad;
      $('#s-err', d).hidden = !bad;
      if (bad) return;
      change(() =>
        r.claims.push({
          id: 'c' + Date.now(),
          unit: u.id,
          who: u.tenant,
          amt: a,
          ref: $('#k-r', d).value.trim().toUpperCase(),
          at: iso(),
        }),
      );
      d.close();
      tenant(v);
    };
  };
}
