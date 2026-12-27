// Halisi Rent: setup, landlord app and tenant page.
import { state, change, replace, backup, restore, units as mk, status, ksh, iso, short } from './store.js';
import { $, $$, calm, esc, toast } from './ui.js';
import { SPACES } from './config.js';
const WORD = { paid: 'Paid', part: 'Part paid', owing: 'Owing', empty: 'Empty' };
let B = null,
  sel = -1,
  tab = 'home';
const can3d = () => !document.documentElement.classList.contains('nogl');
export async function mount(host, opt = {}) {
  if (!can3d()) {
    host.style.height = 'auto';
    return;
  }
  try {
    const { block } = await import('./block.js');
    if (!host.isConnected) return;
    const r = state();
    return block(host, { units: r.units, floors: r.floors, per: r.per, status, ...opt });
  } catch {
    host.style.display = 'none';
  }
}
const sum = (u) => ({
  billed: u.reduce((a, x) => a + (x.tenant ? x.rent : 0), 0),
  got: u.reduce((a, x) => a + Math.min(x.paid, x.rent), 0),
  owe: u.filter((x) => x.tenant && x.paid < x.rent),
  empty: u.filter((x) => !x.tenant),
});
export const tally = () => {
  const f = state().units.filter((u) => u.tenant);
  return { full: f.length, paid: f.filter((u) => u.paid >= u.rent).length };
};
let seen = null, // door colours last time the building was drawn, so only real changes move
  bar = null;
const month = () => new Date().toLocaleDateString('en-GB', { month: 'long' }),
  dueDay = () =>
    new Date(new Date().getFullYear(), new Date().getMonth() + 1, state().due).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
    });
export function setup(v) {
  let step = 1;
  const d = { name: '', floors: 3, per: 4, due: 1, how: 'Paybill', no: '' };
  let pv, tm;
  const show = () => {
    clearTimeout(tm);
    tm = setTimeout(async () => {
      const h = $('#pv');
      if (!h || innerWidth <= 1000 || !(d.floors >= 1 && d.floors <= 6 && d.per >= 1 && d.per <= 10)) return;
      (await pv)?.dispose?.();
      h.replaceChildren();
      if (h.isConnected) pv = mount(h, { units: mk(d.floors, d.per, true), floors: d.floors, per: d.per });
    }, 180);
  };
  const draw = () => {
    v.innerHTML = `<div class="duo"><div><p class="mute">Step ${step} of 3</p><h1 style="font-size:clamp(40px,6vw,76px);margin:8px 0 30px">${['Your building', 'Where rent goes', 'Check and open'][step - 1]}</h1><form id="sf" class="fields" novalidate>${step === 1 ? `<div><label for="b-name">Building name</label><input id="b-name" value="${esc(d.name)}" maxlength="40"></div><div class="two"><div><label for="b-fl">Floors</label><input id="b-fl" type="number" min="1" max="6" value="${d.floors}"></div><div><label for="b-per">Units on each floor</label><input id="b-per" type="number" min="1" max="10" value="${d.per}"></div></div><div><label for="b-due">Rent is due on day</label><select id="b-due">${[1, 5, 10].map((n) => `<option ${n === d.due ? 'selected' : ''}>${n}</option>`).join('')}</select></div>` : step === 2 ? `<div><span class="lab">Your tenants pay to</span><div class="seg" role="group">${['Paybill', 'Till', 'Bank'].map((h) => `<button type="button" data-how="${h}" aria-pressed="${d.how === h}">${h}</button>`).join('')}</div></div><div><label for="b-no">${d.how === 'Bank' ? 'Bank name only' : d.how + ' number'}</label><input id="b-no" value="${esc(d.no)}" maxlength="24" ${d.how === 'Bank' ? '' : 'inputmode="numeric"'}></div><p class="mute">We show this to tenants so they pay you directly.</p>` : `<div class="rows"><div><span>Building</span><b>${esc(d.name)}</b></div><div><span>Units</span><b>${d.floors * d.per}, on ${d.floors} ${d.floors === 1 ? 'floor' : 'floors'}</b></div><div><span>Rent due</span><b>Day ${d.due}</b></div><div><span>Paid to</span><b>${esc(d.how)} ${esc(d.no)}</b></div></div><p class="mute">Doors are named A1, A2 and so on. Tap a door to add its tenant and rent. ${state().sample ? 'This replaces the sample building.' : `This replaces ${esc(state().building)}. Save a backup of it first.`}</p>`}<p id="s-err" role="alert" style="color:var(--owe);font-weight:600" hidden></p><div style="display:flex;gap:10px">${step > 1 ? '<button type="button" class="btn q" id="bk">Back</button>' : ''}<button class="btn m">${step < 3 ? 'Next' : 'Open my building'}</button></div></form></div><div class="side"><div class="block" id="pv"></div></div></div>`;
    show();
    $('#sf').oninput = () => {
      keep();
      show();
    };
    const keep = () => {
      if (step === 1) {
        d.name = $('#b-name').value.trim();
        d.floors = Math.round(+$('#b-fl').value);
        d.per = Math.round(+$('#b-per').value);
        d.due = +$('#b-due').value;
      }
      if (step === 2) d.no = $('#b-no').value.trim();
    };
    $('#sf').onclick = (e) => {
      if (e.target.dataset.how) {
        keep();
        d.how = e.target.dataset.how;
        d.no = '';
        draw();
      }
      if (e.target.id === 'bk') {
        keep();
        step--;
        draw();
      }
    };
    $('#sf').onsubmit = (e) => {
      e.preventDefault();
      keep();
      const er = (m) => {
        $('#s-err').textContent = m;
        $('#s-err').hidden = false;
      };
      if (step === 1) {
        if (!d.name) return er('Please name the building.');
        if (!(d.floors >= 1 && d.floors <= 6)) return er('Floors must be 1 to 6.');
        if (!(d.per >= 1 && d.per <= 10)) return er('Units on each floor must be 1 to 10.');
      }
      if (step === 2 && (d.how === 'Bank' ? !d.no : !/^\d{5,7}$/.test(d.no)))
        return er(
          d.how === 'Bank'
            ? 'Please add the bank name.'
            : 'A ' + d.how.toLowerCase() + ' number has 5 to 7 digits.',
        );
      if (step < 3) {
        step++;
        draw();
        $('h1', v).tabIndex = -1;
        $('h1', v).focus();
        return;
      }
      replace({
        building: d.name,
        floors: d.floors,
        per: d.per,
        due: d.due,
        how: d.how,
        no: d.no,
        units: mk(d.floors, d.per, true),
        todos: [],
        msgs: [],
        pays: [],
      });
      tab = 'units';
      sel = -1;
      location.hash = '#building';
      toast('Your building is open. Tap a door to add a tenant.');
    };
  };
  draw();
}
const undo = (msg, fn) => {
  toast(msg);
  const t = $('#toast'),
    k = document.createElement('button');
  k.className = 'link';
  k.style.cssText = 'color:var(--clay);margin-left:12px';
  k.textContent = 'Undo';
  k.onclick = () => {
    fn();
    t.classList.remove('on');
  };
  t.append(k);
};
export const openDoor = (i) => {
  sel = i;
  tab = 'units';
  location.hash = '#building';
};
const doorBtn = (u, i) =>
  `<button class="door ${status(u)}" data-u="${i}" aria-pressed="${i === sel}"><b>${u.id}</b><span>${esc(u.tenant || 'Empty')}</span><i>${WORD[status(u)]}</i></button>`;
function panel(u, i) {
  if (!u) return `<p class="mute">Tap a door to see the tenant and the balance.</p>`;
  const bal = u.rent - u.paid;
  return u.tenant
    ? `<h2 class="sub">${u.id}, ${esc(u.tenant)}</h2><div class="rows"><div><span>Rent</span><b class="n">${ksh(u.rent)}</b></div><div><span>Paid</span><b class="n">${ksh(u.paid)}</b></div><div><span>${bal < 0 ? 'Paid ahead' : 'Still owed'}</span><b class="n">${ksh(Math.abs(bal))}</b></div></div><form id="pf" style="margin-top:16px" novalidate><label for="amt">Record a payment, KSh</label><div style="display:flex;gap:8px"><input id="amt" inputmode="numeric" value="${bal > 0 ? bal : ''}"><button class="btn m">Save</button></div></form><div style="display:flex;gap:22px;flex-wrap:wrap;margin-top:8px">${bal > 0 ? `<button class="link" data-rem="${i}">Write a reminder</button>` : ''}<button class="link" data-out="${i}">Tenant moved out</button></div>`
    : `<h2 class="sub">${u.id} is empty</h2><form id="tf" class="fields" novalidate><div><label for="tn">Tenant name</label><input id="tn" maxlength="60"></div><div><label for="tr">Rent a month, KSh</label><input id="tr" inputmode="numeric" value="${u.rent || ''}"></div><button class="btn m">Add tenant</button></form><p style="margin-top:14px"><a class="link" href="${SPACES}/#list">Business unit? List it on Halisi Spaces</a></p>`;
}
const remind = (r, u) =>
  `Hi ${u.tenant.split(' ')[0]}, ${ksh(u.rent - u.paid)} is still due for ${u.id}, ${r.building}. Pay ${r.no ? `${r.how} ${r.no}` : 'our usual paybill'}, account ${u.id}. Thank you.`;
export function app(v) {
  B?.dispose?.();
  B = null;
  const r = state(),
    s = sum(r.units),
    T = [
      ['home', 'Home'],
      ['units', 'Units'],
      ['money', 'Money'],
      ['messages', 'Messages'],
    ];
  if (sel >= r.units.length) sel = -1;
  const body = {
    home: () =>
      `<div class="rh"><div><p>Collected in ${month()}</p><p class="big">${ksh(s.got)}</p><p class="mute">of ${ksh(s.billed)} billed</p><div class="barr" role="img" aria-label="${s.billed ? Math.round((s.got / s.billed) * 100) : 0} percent collected"><span style="width:${s.billed ? (s.got / s.billed) * 100 : 0}%"></span></div><div class="rows" style="margin-top:26px"><button data-t="money"><span>Still owed</span><b class="n">${ksh(s.billed - s.got)}</b></button><button data-t="units"><span>Empty units</span><b class="n">${s.empty.length} of ${r.units.length}</b></button></div></div><div><h2 class="sub">To do</h2>${r.todos.map((t) => `<label class="check" for="${esc(t.id)}"><input type="checkbox" id="${esc(t.id)}" data-todo="${esc(t.id)}" ${t.done ? 'checked' : ''}><span style="${t.done ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(t.text)}</span></label>`).join('') || '<p class="mute">Nothing waiting.</p>'}<form id="td" style="display:flex;gap:8px;margin-top:16px" novalidate><input id="tdi" aria-label="New task" placeholder="Add a task" maxlength="120"><button class="btn q">Add</button></form></div></div>`,
    units: () =>
      `<div class="ru"><div><div class="block" id="bl"></div><ul class="key">${Object.keys(WORD)
        .map((k) => `<li class="${k}">${WORD[k]}</li>`)
        .join(
          '',
        )}</ul></div><div class="panel" id="up" tabindex="-1">${panel(r.units[sel], sel)}</div></div><div class="doors">${r.units.map(doorBtn).join('')}</div>`,
    money: () =>
      `<div class="rh"><div><h2 class="sub">Still owed</h2><div class="rows">${s.owe.map((u) => `<button data-u="${r.units.indexOf(u)}"><span>${u.id}, ${esc(u.tenant)}</span><b class="n" style="color:var(--owe)">${ksh(u.rent - u.paid)}</b></button>`).join('') || '<p class="mute">Everyone has paid.</p>'}</div></div><div><h2 class="sub">Payments you recorded</h2><div class="rows">${r.pays.map((p) => `<div><span>${esc(p.unit)}, ${esc(p.who)}<br><span class="mute">${short(p.at)}</span></span><b class="n">${ksh(p.amt)}</b></div>`).join('') || '<p class="mute">None yet. Tap a door in Units to record one.</p>'}</div></div></div>`,
    messages: () =>
      `<div class="rh"><div><h2 class="sub">Write to tenants</h2><form id="mf" class="fields" novalidate><div><label for="mt">To</label><select id="mt"><option value="owe">Everyone who owes (${s.owe.length})</option><option value="all">All tenants (${r.units.length - s.empty.length})</option></select></div><div><label for="mb">Message</label><textarea id="mb" rows="4" maxlength="300">Rent for ${r.building} is due on ${dueDay()}. Thank you.</textarea></div><button class="btn m" style="justify-self:start">Save message</button><p class="mute" style="font-size:15px">Messages are not sent by themselves yet. Press Send and WhatsApp opens with the words ready. You pick the tenant.</p></form></div><div><h2 class="sub">Saved</h2>${r.msgs.map((m, i) => `<div class="msg"><p>${esc(m.text)}</p><p class="mute">To ${esc(m.to)}, ${short(m.at)} <a class="link" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(m.text)}">Send on WhatsApp</a><button class="link" data-copy="${i}">Copy</button></p></div>`).join('') || '<p class="mute">No messages yet.</p>'}</div></div>`,
  }[tab]();
  v.innerHTML = `<div class="top" style="margin-bottom:22px"><h1 style="font-size:clamp(34px,4.4vw,62px)">${esc(r.building)}</h1><div style="display:flex;flex-wrap:wrap;gap:4px 22px"><a class="link" href="#setup">New building</a><button class="link" id="bkp">Back up</button><label class="link" for="rst-f" style="margin:0;cursor:pointer;position:relative">Restore<input type="file" id="rst-f" accept="application/json,.json" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label></div></div>${r.sample ? '<p class="mute" style="margin:-8px 0 20px">This is a sample. Try anything, then set up your own.</p>' : ''}<nav class="tabs" aria-label="Rent">${T.map(([k, n]) => `<button data-t="${k}" ${k === tab ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</nav>${body}`;
  const go = (i) => {
    sel = i;
    if (tab !== 'units') {
      tab = 'units';
      return app(v);
    }
    B?.select(i);
    $('#up').innerHTML = panel(r.units[i], i);
    $$('.door', v).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.u === i));
    bind();
    if (innerWidth < 900)
      $('#up').scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth',
      });
  };
  const num = (x) => Number(String(x).replace(/[^\d]/g, '')) || 0;
  function bind() {
    const pf = $('#pf'),
      tf = $('#tf');
    if (pf)
      pf.onsubmit = (e) => {
        e.preventDefault();
        const a = num($('#amt').value);
        if (a < 1) {
          toast('Please type the amount paid.');
          $('#amt').focus();
          return;
        }
        const u = r.units[sel];
        if (a > u.rent * 24) {
          toast('That is more than two years of rent. Please check it.');
          return;
        }
        change(() => {
          u.paid += a;
          r.pays.unshift({ unit: u.id, who: u.tenant, amt: a, at: iso() });
        });
        toast(`${ksh(a)} saved for ${u.id}.`);
        app(v);
      };
    if (tf)
      tf.onsubmit = (e) => {
        e.preventDefault();
        const n = $('#tn').value.trim(),
          a = num($('#tr').value);
        if (!n) {
          toast('Please add the tenant’s name.');
          $('#tn').focus();
          return;
        }
        if (a < 500) {
          toast('Please add the monthly rent.');
          $('#tr').focus();
          return;
        }
        change(() => Object.assign(r.units[sel], { tenant: n, rent: a, paid: 0 }));
        toast(n + ' added.');
        app(v);
      };
  }
  v.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'bkp') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([backup()], { type: 'application/json' }));
      a.download = `Halisi Rent ${r.building.replace(/[^\w ]/g, '')} ${iso()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast('Backup saved to your downloads.');
      return;
    }
    const x = b.dataset;
    if (x.t) {
      tab = x.t;
      app(v);
    } else if (x.u != null) go(+x.u);
    else if (x.rem != null) {
      const u = r.units[x.rem];
      change(() => r.msgs.unshift({ to: `${u.id}, ${u.tenant}`, text: remind(r, u), at: iso() }));
      tab = 'messages';
      app(v);
      toast('Reminder written. Press Send to open WhatsApp.');
    } else if (x.out != null) {
      const u = r.units[x.out],
        was = { ...u };
      change(() => Object.assign(u, { tenant: '', paid: 0 }));
      app(v);
      undo(`${u.id} is empty now.`, () => {
        change(() => Object.assign(u, was));
        if (location.hash === '#building') app(v);
      });
    } else if (x.copy != null)
      navigator.clipboard.writeText(r.msgs[x.copy].text).then(
        () => toast('Copied.'),
        () => toast('Your browser blocked copying. Select the text instead.'),
      );
  };
  v.onchange = async (e) => {
    if (e.target.id === 'rst-f') {
      const f = e.target.files[0];
      if (!f) return;
      const before = backup();
      if (f.size < 2e6 && restore(await f.text())) {
        sel = -1;
        app(v);
        undo(state().building + ' is back.', () => {
          restore(before);
          app(v);
        });
      } else {
        toast('That file is not a Halisi Rent backup.');
        e.target.value = '';
      }
      return;
    }
    const id = e.target.dataset?.todo;
    if (id) {
      change(() => {
        const t = r.todos.find((t) => t.id === id);
        t.done = !t.done;
      });
      app(v);
    }
  };
  if ($('#td'))
    $('#td').onsubmit = (e) => {
      e.preventDefault();
      const t = $('#tdi').value.trim();
      if (!t) return;
      change(() => r.todos.unshift({ id: 't' + Date.now(), text: t, done: false }));
      app(v);
      $('#tdi').focus();
    };
  if ($('#mf'))
    $('#mf').onsubmit = (e) => {
      e.preventDefault();
      const t = $('#mb').value.trim();
      if (!t) {
        toast('Please write a message.');
        return;
      }
      const o = $('#mt');
      change(() => r.msgs.unshift({ to: o.options[o.selectedIndex].text, text: t, at: iso() }));
      app(v);
    };
  bind();
  // the collected bar grows from where it stood before
  const fill = $('.barr span', v);
  if (fill) {
    const to = fill.style.width;
    if (!calm()) {
      fill.animate([{ width: bar ?? '0%' }, { width: to }], {
        duration: 700,
        easing: 'cubic-bezier(.16,1,.3,1)',
      });
    }
    bar = to;
  }
  if (tab === 'units') {
    const h = $('#bl');
    const now = r.units.map(status),
      from = seen?.length === now.length && seen.name === r.building ? seen : null;
    seen = now;
    seen.name = r.building;
    mount(h, { selected: sel, pick: go, from }).then((x) => {
      B = x;
    });
  }
}
export function tenant(v) {
  const r = state(),
    u = r.units.find((x) => x.id === 'A4' && x.tenant) || r.units.find((x) => x.tenant);
  if (!u) {
    v.innerHTML = `<div class="empty"><h1 style="font-size:48px">No tenants yet</h1><p style="margin-top:14px">Add a tenant to a door first. Then this page shows what they see.</p><a class="btn m" href="#building">Open the building</a></div>`;
    return;
  }
  const bal = Math.max(0, u.rent - u.paid),
    ps = r.pays.filter((p) => p.unit === u.id);
  v.innerHTML = `<div class="narrow"><p class="mute">What ${esc(u.tenant)} will see on their own page</p><h1 style="font-size:clamp(40px,6vw,72px);margin:8px 0 34px">${u.id}, ${esc(r.building)}</h1><div class="panel"><p>${bal ? 'You still owe' : 'You have paid for ' + month()}</p><p class="big">${ksh(bal || u.rent)}</p>${bal ? `<div class="rows"><div><span>${esc(r.how || 'Paybill')}</span><b class="n">${esc(r.no || 'From your landlord')}</b></div><div><span>Account</span><b class="n">${u.id}</b></div></div><p class="mute" style="margin-top:12px">Pay from your own M-Pesa menu. The money goes straight to your landlord.</p>` : `<p class="mute">Next rent is due on ${dueDay()}.</p>`}</div><h2 class="sub" style="margin-top:48px">Receipts</h2><div class="rows">${ps.map((p) => `<div><span>${short(p.at)}</span><b class="n">${ksh(p.amt)}</b></div>`).join('') || (u.paid ? `<div><span>${month()} rent</span><b class="n">${ksh(u.paid)}</b></div>` : '<p class="mute">None yet.</p>')}</div>
 <h2 class="sub" style="margin-top:48px">Something broken?</h2><form id="rf" class="fields" novalidate><div><label for="rt">Tell your landlord</label><textarea id="rt" rows="3" maxlength="200" placeholder="The kitchen tap is leaking"></textarea></div><button class="btn m" style="justify-self:start">Report it</button></form></div>`;
  $('#rf').onsubmit = (e) => {
    e.preventDefault();
    const t = $('#rt').value.trim();
    if (!t) {
      toast('Please say what is broken.');
      $('#rt').focus();
      return;
    }
    change(() => r.todos.unshift({ id: 't' + Date.now(), text: `${u.id}: ${t}`, done: false }));
    tab = 'home';
    $('#rf').outerHTML =
      `<div class="panel" id="rd" tabindex="-1"><p><b>Reported.</b> It is on your landlord’s to-do list.</p><a class="link" href="#building">See the landlord’s side</a></div>`;
    $('#rd').focus();
  };
}
