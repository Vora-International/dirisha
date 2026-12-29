// What a tenant sees: what is owed, how to pay, receipts, repairs, papers. One page.
import { $, esc, toast } from './ui.js';
import { state, change, owed, roll, ksh, iso, short, monthName } from './store.js';
import { I, A, sheet, read, showReceipt } from './desk.js';
import { line, FIX } from './landlord.js';
import { nice } from './paper.js';
let at = 'A4';
export const seeAs = (id) => (at = id);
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
    v.innerHTML = `<div class="col"><h1>No tenants yet.</h1><p>Add one to a home first. Then this page shows what they see.</p><a class="btn" href="#building">Open the building</a></div>`;
    return;
  }
  const bal = owed(u),
    ps = r.pays.filter((p) => p.unit === u.id && p.who === u.tenant),
    mine = r.repairs.filter((x) => x.unit === u.id),
    papers = r.papers.filter((a) => a.unit === u.id && a.body.tenant === u.tenant),
    said = r.claims.find((c) => c.unit === u.id && c.who === u.tenant),
    due = papers.find((a) => !a.sign),
    done = papers.filter((a) => a.sign);
  v.innerHTML = `<div class="app"><header class="sum"><p>${esc(u.id)}, ${esc(r.building)}</p><h1>${bal ? ksh(bal) : 'Paid.'}</h1><p>${bal ? `due for ${monthName(r.month)}` : `Next rent is due on ${dueDay(r.due)}.`}</p>${bal && !said ? '<button type="button" class="btn" data-told>I have paid</button>' : ''}</header>
${said && bal ? `<div class="claim"><p>You told your landlord that ${ksh(said.amt)} was paid. Waiting for a yes.</p></div>` : ''}
${due ? `<div class="claim"><p><b>${esc(due.name)}</b> is ready for you to read.</p><button type="button" class="btn s" data-read="${esc(due.id)}">Read and sign</button></div>` : ''}
${bal ? `<dl class="facts pay">${r.no ? `<div><dt>${esc(r.how)}</dt><dd><button type="button" class="text" data-cp="${esc(r.no)}">${esc(r.no)}${I(A.copy)}</button></dd></div>` : ''}<div><dt>Account</dt><dd><button type="button" class="text" data-cp="${esc(u.id)}">${esc(u.id)}${I(A.copy)}</button></dd></div></dl><p class="soft">Pay ${r.no ? 'from your own M-Pesa menu' : 'the way you always do'}. The money goes straight to your landlord.</p>` : ''}
<h2>Receipts</h2><div class="lines">${ps.map((p) => line(`data-rc="${r.pays.indexOf(p)}"`, ksh(p.amt), `${short(p.at)}${p.how ? ', ' + esc(p.how) : ''}`, I(A.go))).join('') || '<p class="soft">They show here when your landlord records a payment.</p>'}</div>
<h2>Something broken?</h2><form id="rf" class="one" novalidate><label class="vh" for="rt">Tell your landlord</label><input id="rt" maxlength="200" placeholder="The kitchen tap is leaking"><button class="btn">Report</button></form><div class="lines">${mine.map((x) => `<div class="ln ${x.st}"><span><b>${esc(x.text)}</b><small>${short(x.at)}</small></span><em>${FIX[x.st]}</em></div>`).join('')}</div>
${done.length ? `<h2>Papers</h2><div class="lines">${done.map((a) => line(`data-read="${esc(a.id)}"`, esc(a.name), `Signed ${nice(a.sign.at)}`, I(A.go), 'pap')).join('')}</div>` : ''}
<div class="as"><label for="as">This is what one tenant sees. Show</label><select id="as">${all.map((x) => `<option ${x === u ? 'selected' : ''} value="${esc(x.id)}">${esc(x.id)}, ${esc(x.tenant)}</option>`).join('')}</select><a class="text" href="#building">Back to the building</a></div></div>`;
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
      `<h2 id="dh">Tell your landlord</h2><p class="soft">They check their phone, press yes, and your receipt appears here.</p><form class="fields" novalidate><div><label for="k-a">Amount, KSh</label><input id="k-a" inputmode="numeric" value="${bal}"></div><div><label for="k-r">M-Pesa code, if you have it</label><input id="k-r" maxlength="20" autocapitalize="characters" autocomplete="off"></div><p id="s-err" role="alert" hidden></p><button class="btn">Tell them</button></form>`,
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
