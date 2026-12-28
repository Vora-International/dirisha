// Halisi Rent: setup, landlord app and tenant page.
import {
  state,
  change,
  replace,
  backup,
  restore,
  units as mk,
  status,
  ksh,
  iso,
  short,
  SITE,
  pay,
  bill,
  owed,
  ahead,
  roll,
  monthName,
} from './store.js';
import { I, A, sheet, read, showReceipt, signBox, signer, phone } from './desk.js';
import { make, csv, give, nice } from './paper.js';
import { $, $$, calm, esc, toast } from './ui.js';
import { SPACES } from './config.js';
import { TOWNS } from './sky.js';
const WORD = { paid: 'Paid', part: 'Part paid', owing: 'Owing', empty: 'Empty' };
let B = null,
  sel = -1,
  tab = 'home';
const can3d = () => !document.documentElement.classList.contains('nogl');
// A still picture, for phones that cannot draw in 3D.
function photo(host, front) {
  const h = +new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      hour12: false,
      timeZone: 'Africa/Nairobi',
    }),
    n = h >= 19 || h < 6 ? 'night' : 'day',
    name = front ? 'front' : 'building';
  host.classList.add('photo');
  host.classList.toggle('dim', !!front && n === 'night');
  host.innerHTML = `<img src="img/${name}-${n}.webp" srcset="img/${name}-${n}-m.webp 720w, img/${name}-${n}.webp 1440w" sizes="100vw" width="1440" height="810" alt="A block of flats with white, amber and red doors. A picture of the sample building.">`;
}
export async function mount(host, opt = {}) {
  if (!can3d()) return photo(host, opt.calm);
  try {
    const { block } = await import('./block.js');
    if (!host.isConnected) return;
    const r = state();
    return block(host, {
      units: r.units,
      floors: r.floors,
      per: r.per,
      status,
      name: r.building,
      kind: r.kind,
      site: r.site,
      town: r.site.town,
      ...opt,
    });
  } catch {
    host.replaceChildren();
    photo(host, opt.calm);
  }
}
const sum = (u) => ({
  billed: u.reduce((a, x) => a + (x.tenant ? bill(x) : 0), 0),
  got: u.reduce((a, x) => a + (x.tenant ? Math.min(x.paid, bill(x)) : 0), 0),
  owe: u.filter((x) => owed(x) > 0),
  empty: u.filter((x) => !x.tenant),
});
let seen = null, // door colours last time the building was drawn, so only real changes move
  bar = null;
const month = () => new Date().toLocaleDateString('en-GB', { month: 'long' }),
  dueDay = () =>
    new Date(new Date().getFullYear(), new Date().getMonth() + 1, state().due).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
    });
// ---- power and water: only what the landlord has
const PARTS = {
  kplc: ['KPLC', 'Its own meter for every home'],
  solar: ['Solar', '', 'How many panels?', 2, 12, 4],
  borehole: ['Borehole', 'With a pump and a pipe'],
  tanks: ['Water tanks', '', 'How many tanks?', 1, 6, 2],
  generator: ['Generator', 'For when the power goes'],
  light: ['Security light', 'On at night'],
};
const supplies = (o, houses, notes) =>
  Object.entries(PARTS)
    .map(([k, [name, , ask, lo, hi]]) => {
      const homes = k === 'solar' && houses,
        max = homes ? houses : hi,
        min = homes ? 1 : lo;
      return `<div class="sup" data-sup="${k}"><label class="check" for="p-${k}"><input type="checkbox" id="p-${k}" ${o[k] ? 'checked' : ''}><span>${name}</span></label>${ask && o[k] ? `<div class="many"><label for="n-${k}">${homes ? 'How many houses have it?' : ask}</label><input type="number" id="n-${k}" min="${min}" max="${max}" value="${o[k]}"></div>` : ''}${notes && o[k] ? `<div class="many wide"><label for="t-${k}">Your note</label><input id="t-${k}" maxlength="80" value="${esc(o.notes[k] || '')}" placeholder="Fundi, last service, account"></div>` : ''}</div>`;
    })
    .join('');
// reads one change from the list above. Gives back true if the list must be drawn again.
const changeSupply = (o, e, houses) => {
  const [a, k] = e.target.id.split('-');
  if (!PARTS[k]) return null;
  const [, , ask, lo, hi, start] = PARTS[k],
    max = k === 'solar' && houses ? houses : hi,
    min = k === 'solar' && houses ? 1 : lo;
  if (a === 'p') {
    o[k] = ask ? (e.target.checked ? Math.min(max, start) : 0) : e.target.checked;
    return true;
  }
  if (a === 'n') {
    o[k] = Math.min(max, Math.max(min, Math.round(+e.target.value) || min));
    e.target.value = o[k];
  }
  if (a === 't') o.notes[k] = e.target.value.trim().slice(0, 80);
  return false;
};
const towns = (now) =>
  Object.entries(TOWNS)
    .map(([k, t]) => `<option value="${k}" ${k === now ? 'selected' : ''}>${t[0]}</option>`)
    .join('');
export function setup(v) {
  let step = 1;
  const d = {
      kind: 'flats',
      name: '',
      floors: 3,
      per: 4,
      homes: 8,
      due: 1,
      how: 'Paybill',
      no: '',
      site: SITE(),
    },
    houses = () => d.kind === 'houses',
    shape = () => (houses() ? [1, d.homes] : [d.floors, d.per]);
  let pv, tm;
  const show = () => {
    clearTimeout(tm);
    tm = setTimeout(async () => {
      const h = $('#pv'),
        [fl, per] = shape();
      if (!h || !(fl >= 1 && fl <= 6 && per >= 1 && per <= (houses() ? 40 : 10))) return;
      (await pv)?.dispose?.();
      h.replaceChildren();
      if (h.isConnected)
        pv = mount(h, {
          units: mk(fl, per, true, d.kind),
          floors: fl,
          per,
          kind: d.kind,
          name: d.name,
          site: d.site,
          town: d.site.town,
          mode: 'Sunny',
          words: false,
        });
    }, 180);
  };
  const draw = () => {
    const steps = {
      1: () => `<div><span class="lab">What do you rent out?</span><div class="seg" role="group"><button type="button" data-kind="flats" aria-pressed="${!houses()}">Flats or rooms</button><button type="button" data-kind="houses" aria-pressed="${houses()}">Separate houses</button></div></div>
<div><label for="b-name">Name of the building</label><input id="b-name" value="${esc(d.name)}" maxlength="40" autocomplete="off"></div>
${houses() ? `<div><label for="b-homes">How many houses?</label><input id="b-homes" type="number" min="1" max="40" value="${d.homes}"></div>` : `<div class="two"><div><label for="b-fl">Floors</label><input id="b-fl" type="number" min="1" max="6" value="${d.floors}"></div><div><label for="b-per">Units on each floor</label><input id="b-per" type="number" min="1" max="10" value="${d.per}"></div></div>`}
<div class="two"><div><label for="b-town">Town</label><select id="b-town">${towns(d.site.town)}</select></div><div><label for="b-due">Rent is due on day</label><select id="b-due">${[1, 5, 10].map((n) => `<option ${n === d.due ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div>`,
      2: () =>
        `<div><span class="lab">Your tenants pay to</span><div class="seg" role="group">${['Paybill', 'Till', 'Bank'].map((h) => `<button type="button" data-how="${h}" aria-pressed="${d.how === h}">${h}</button>`).join('')}</div></div><div><label for="b-no">${d.how === 'Bank' ? 'Bank name only' : d.how + ' number'}</label><input id="b-no" value="${esc(d.no)}" maxlength="24" ${d.how === 'Bank' ? '' : 'inputmode="numeric"'}></div><p class="mute">Tenants see this, so they pay you directly.</p>`,
      3: () =>
        `<div>${supplies(d.site, houses() && d.homes)}</div><p class="mute">Turn on only what is there. You can change it later.</p>`,
      4: () =>
        `<div class="rows"><div><span>Building</span><b>${esc(d.name)}</b></div><div><span>${houses() ? 'Houses' : 'Units'}</span><b>${houses() ? d.homes : `${d.floors * d.per}, on ${d.floors} ${d.floors === 1 ? 'floor' : 'floors'}`}</b></div><div><span>Town</span><b>${TOWNS[d.site.town][0]}</b></div><div><span>Rent due</span><b>Day ${d.due}</b></div><div><span>Paid to</span><b>${esc(d.how)} ${esc(d.no)}</b></div></div><p class="mute">Doors are named ${houses() ? 'H1, H2' : 'A1, A2'} and so on. Tap one to add its tenant and rent. ${state().sample ? 'This replaces the sample building.' : `This replaces ${esc(state().building)}. Save a backup of it first.`}</p>`,
    };
    v.innerHTML = `<div class="duo"><div><p class="mute">Step ${step} of 4</p><h1 style="font-size:clamp(40px,6vw,76px);margin:8px 0 30px">${['Your building', 'Where rent goes', 'What does your building have?', 'Check and open'][step - 1]}</h1><form id="sf" class="fields" novalidate>${steps[step]()}<p id="s-err" role="alert" style="color:var(--owe);font-weight:600" hidden></p><div style="display:flex;gap:10px;flex-wrap:wrap">${step > 1 ? '<button type="button" class="btn q" id="bk">Back</button>' : ''}<button class="btn m">${step < 4 ? 'Next' : 'Open my building'}</button>${step === 3 ? '<button type="button" class="btn q" id="skip">Skip</button>' : ''}</div></form></div><div class="side"><div class="block" id="pv"></div></div></div>`;
    show();
    $('#sf').oninput = () => {
      keep();
      show();
    };
    const keep = () => {
      if (step === 1) {
        d.name = $('#b-name').value.trim();
        if (houses()) d.homes = Math.round(+$('#b-homes').value);
        else {
          d.floors = Math.round(+$('#b-fl').value);
          d.per = Math.round(+$('#b-per').value);
        }
        d.site.town = $('#b-town').value;
        d.due = +$('#b-due').value;
      }
      if (step === 2) d.no = $('#b-no').value.trim();
    };
    $('#sf').onchange = (e) => {
      if (step === 3 && changeSupply(d.site, e, houses() && d.homes)) {
        draw();
        $('#' + e.target.id)?.focus();
      }
    };
    $('#sf').onclick = (e) => {
      if (e.target.dataset.kind) {
        keep();
        d.kind = e.target.dataset.kind;
        draw();
      }
      if (e.target.id === 'skip') {
        d.site = { ...SITE(), town: d.site.town };
        step++;
        draw();
      }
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
        if (houses()) {
          if (!(d.homes >= 1 && d.homes <= 40)) return er('Houses must be 1 to 40.');
        } else if (!(d.floors >= 1 && d.floors <= 6)) return er('Floors must be 1 to 6.');
        if (!houses() && !(d.per >= 1 && d.per <= 10)) return er('Units on each floor must be 1 to 10.');
      }
      if (step === 2 && (d.how === 'Bank' ? !d.no : !/^\d{5,7}$/.test(d.no)))
        return er(
          d.how === 'Bank'
            ? 'Please add the bank name.'
            : 'A ' + d.how.toLowerCase() + ' number has 5 to 7 digits.',
        );
      if (step < 4) {
        step++;
        draw();
        $('h1', v).tabIndex = -1;
        $('h1', v).focus();
        return;
      }
      replace({
        building: d.name,
        kind: d.kind,
        site: d.site,
        floors: shape()[0],
        per: shape()[1],
        due: d.due,
        how: d.how,
        no: d.no,
        units: mk(...shape(), true, d.kind),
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
const id0 = (e) => e.target.id,
  FIX = { new: 'New', doing: 'Being fixed', done: 'Fixed' };
// the whole building at a glance: one small door for every home
const wall = (r) =>
  `<span class="fac ${r.kind === 'houses' ? 'apart' : ''}" style="--per:${r.kind === 'houses' ? Math.min(8, r.units.length) : r.per}">${(r.kind ===
  'houses'
    ? [r.units]
    : Array.from({ length: r.floors }, (_, f) => r.units.slice(f * r.per, (f + 1) * r.per)).reverse()
  )
    .map((l) => `<span>${l.map((u) => `<i class="${status(u)}"></i>`).join('')}</span>`)
    .join('')}</span>`;
export const signedFor = (u) =>
  u &&
  state().papers.find(
    (a) => a.unit === u.id && a.body.tenant === u.tenant && a.sign && a.name === 'Tenancy agreement',
  );
// write an agreement: only what was agreed is filled in, then the landlord signs
function write(i, done) {
  const r = state(),
    u = r.units[i];
  let g;
  const d = sheet(
    `<h2 id="dh">Agreement for ${esc(u.tenant)}</h2><p class="lead">Fill in what you agreed. The terms are already there and stay the same.</p><form class="fields sg flat" novalidate><div><label for="a-own">Your name, as landlord</label><input id="a-own" maxlength="80" autocomplete="name" value="${esc(r.owner || '')}"></div><div class="two"><div><label for="a-rent">Rent a month, KSh</label><input id="a-rent" inputmode="numeric" value="${u.rent}"></div><div><label for="a-dep">Deposit, KSh</label><input id="a-dep" inputmode="numeric" placeholder="None"></div></div><div class="two"><div><label for="a-from">Starts</label><input id="a-from" type="date" value="${iso()}"></div><div><label for="a-due">Rent due on day</label><input id="a-due" inputmode="numeric" maxlength="2" value="${r.due}"></div></div><div class="two far"><div><label for="a-not">Notice to leave</label><select id="a-not"><option>1 month</option><option>2 months</option><option>3 months</option></select></div><div><label for="a-wat">Water and power</label><select id="a-wat"><option>Tenant pays both</option><option>Landlord pays both</option><option>Landlord pays water</option><option>Landlord pays power</option></select></div></div>${signBox('', 'Sign and send', 'This is what we agreed')}</form>`,
    { clear: () => g.acts.clear(), draw: () => g.acts.draw(), load: () => g.acts.load() },
  );
  $('#s-name', d).closest('div').hidden = true;
  $('#a-own', d).oninput = (e) => ($('#s-name', d).value = e.target.value);
  $('#s-name', d).value = r.owner || '';
  g = signer(d);
  $('form', d).onsubmit = (e) => {
    e.preventDefault();
    const n = (k) => Number($(k, d).value.replace(/[^\d]/g, '')) || 0,
      er = $('#s-err', d),
      rent = n('#a-rent'),
      due = n('#a-due'),
      bad =
        $('#a-own', d).value.trim().length < 2
          ? 'Please write your name.'
          : rent < 500
            ? 'Please add the monthly rent.'
            : due < 1 || due > 28
              ? 'The day must be 1 to 28.'
              : !$('#a-from', d).value
                ? 'Please choose the start day.'
                : '';
    er.textContent = bad;
    er.hidden = !bad;
    if (bad) return;
    const mine = g.done();
    if (!mine) return;
    change((s) => {
      s.owner = mine.name;
      s.papers = s.papers.filter((a) => a.sign || a.unit !== u.id);
      s.papers.unshift({
        id: 'P' + Date.now(),
        name: 'Tenancy agreement',
        unit: u.id,
        at: iso(),
        mine,
        set: { rent },
        body: make(u, {
          agreed: [
            ['Rent', ksh(rent) + ' a month'],
            ['Due', `Day ${due} of each month`],
            ['Paid to', r.no ? `${r.how} ${r.no}` : 'As the landlord gives in writing'],
            ['Deposit', n('#a-dep') ? ksh(n('#a-dep')) : 'None'],
            ['Water and power', $('#a-wat', d).value],
            ['Notice to leave', $('#a-not', d).value],
          ],
          from: $('#a-from', d).value,
        }),
      });
    });
    d.close();
    toast('Sent to the tenant page.', ['Open it', '#tenant']);
    done();
  };
}
// a signed agreement is locked. A change is a new paper that the tenant signs
function amend(u, done) {
  const a = signedFor(u);
  let g;
  const d = sheet(
    `<h2 id="dh">Change the agreement</h2><p class="lead">${u.id}, ${esc(u.tenant)}. The rent changes when the tenant signs.</p><form class="fields sg flat" novalidate><div class="two"><div><label for="c-rent">New rent, KSh</label><input id="c-rent" inputmode="numeric" value="${u.rent}"></div><div><label for="c-from">From</label><input id="c-from" type="date" value="${iso()}"></div></div>${signBox(a.body.landlord, 'Sign and send', 'The law lets me make this change')}</form>`,
    { clear: () => g.acts.clear(), draw: () => g.acts.draw(), load: () => g.acts.load() },
  );
  g = signer(d);
  $('form', d).onsubmit = (e) => {
    e.preventDefault();
    const rent = Number($('#c-rent', d).value.replace(/[^\d]/g, '')) || 0,
      er = $('#s-err', d),
      bad = rent < 500 ? 'Please add the new rent.' : rent === u.rent ? 'That is the same rent as now.' : '';
    er.textContent = bad;
    er.hidden = !bad;
    if (bad) return;
    const mine = g.done();
    if (!mine) return;
    change((s) => {
      s.papers = s.papers.filter((x) => x.sign || x.unit !== u.id);
      s.papers.unshift({
        id: 'P' + Date.now(),
        name: 'Change to the agreement',
        unit: u.id,
        at: iso(),
        mine,
        set: { rent },
        body: make(u, {
          changes: [
            ['Rent a month', ksh(u.rent), ksh(rent)],
            ['Starts', 'As signed before', nice($('#c-from', d).value || iso())],
          ],
        }),
      });
    });
    d.close();
    toast('Sent to the tenant page.', ['Open it', '#tenant']);
    done();
  };
}
function edit(u, done) {
  const lock = signedFor(u),
    d = sheet(
      `<h2 id="dh">Edit ${u.id}</h2><form class="fields sg flat" novalidate><div><label for="e-n">Tenant name</label><input id="e-n" maxlength="60" value="${esc(u.tenant)}" ${lock ? 'disabled' : ''}></div><div><label for="e-p">Phone</label><input id="e-p" inputmode="tel" maxlength="16" placeholder="0712 345 678" value="${esc(u.phone || '')}"></div><div><label for="e-r">Rent a month, KSh</label><input id="e-r" inputmode="numeric" value="${u.rent}" ${lock ? 'disabled' : ''}></div>${lock ? `<p class="lockd">${I(A.lock)}<span>The name and rent are locked by the signed agreement.</span></p>` : ''}<p id="s-err" role="alert" hidden></p><button class="btn m">Save</button>${lock ? '<button type="button" class="btn q" data-act="amend">Ask to change the rent</button>' : ''}</form>`,
      { amend: () => setTimeout(() => amend(u, done)) },
    );
  $('form', d).onsubmit = (e) => {
    e.preventDefault();
    const n = $('#e-n', d).value.trim(),
      ph = $('#e-p', d).value.trim(),
      a = Number($('#e-r', d).value.replace(/[^\d]/g, '')) || 0,
      bad = !n
        ? 'Please add the tenant’s name.'
        : a < 500
          ? 'Please add the monthly rent.'
          : ph && !phone(ph)
            ? 'That is not a Kenyan mobile number.'
            : '',
      er = $('#s-err', d);
    er.textContent = bad;
    er.hidden = !bad;
    if (bad) return;
    change(() => Object.assign(u, { tenant: n, phone: ph, rent: a }));
    d.close();
    toast('Saved.');
    done();
  };
}
const doorBtn = (u, i) =>
  `<button class="door ${status(u)}" data-u="${i}" aria-pressed="${i === sel}"><b>${u.id}</b><span>${esc(u.tenant || 'Empty')}</span><i>${WORD[status(u)]}</i><span class="leaf" aria-hidden="true"></span></button>`;
function panel(u, i) {
  if (!u) return `<p class="mute">Tap a door to see the tenant and the balance.</p>`;
  const bal = owed(u),
    up = ahead(u),
    paper = state().papers.find(
      (a) => a.unit === u.id && a.body.tenant === u.tenant && a.name === 'Tenancy agreement',
    );
  return u.tenant
    ? `<h2 class="sub">${u.id}, ${esc(u.tenant)}</h2><div class="rows"><div><span>Rent</span><b class="n">${ksh(u.rent)}</b></div>${u.arr > 0 ? `<div><span>From before</span><b class="n">${ksh(u.arr)}</b></div>` : ''}<div><span>Paid</span><b class="n">${ksh(u.paid)}</b></div><div><span>${up ? 'Paid ahead' : 'Still owed'}</span><b class="n">${ksh(up || bal)}</b></div></div><form id="pf" novalidate><label for="amt">Record a payment, KSh</label><input id="amt" inputmode="numeric" value="${bal || ''}"><div class="two"><div><label for="how">Paid by</label><select id="how"><option>M-Pesa</option><option>Bank</option><option>Cash</option></select></div><div><label for="ref">Code</label><input id="ref" maxlength="20" autocapitalize="characters" autocomplete="off" placeholder="If any"></div></div><button class="btn m">Save the payment</button></form><div class="more">${bal > 0 ? `<button class="link" data-rem="${i}">Write a reminder</button>` : ''}<button class="link" data-see="${u.id}">See their page</button>${paper ? `<button class="link" data-read="${paper.id}">Open the agreement</button>` : `<button class="link" data-new="${i}">Write the agreement</button>`}<button class="link" data-ed="${i}">Edit details</button><button class="link" data-out="${i}">Moved out</button></div>`
    : `<h2 class="sub">${u.id} is empty</h2><form id="tf" class="fields" novalidate><div><label for="tn">Tenant name</label><input id="tn" maxlength="60" autocomplete="off"></div><div class="two"><div><label for="tr">Rent a month, KSh</label><input id="tr" inputmode="numeric" value="${u.rent || ''}"></div><div><label for="tp">Phone</label><input id="tp" inputmode="tel" maxlength="16" placeholder="0712 345 678" autocomplete="off"></div></div><button class="btn m">Add tenant</button></form><p style="margin-top:14px"><a class="link" href="${SPACES}/#list">Business unit? List it on Halisi Spaces</a></p>`;
}
const remind = (r, u) =>
  `Hi ${u.tenant.split(' ')[0]}, ${ksh(owed(u))} is still due for ${u.id}, ${r.building}. Pay ${r.no ? `${r.how} ${r.no}` : 'our usual paybill'}, account ${u.id}. Thank you.`;
let press = null; // what a tap on a 3D door does now
let stand = null; // the 3D view that is on the page, and what it was built from
const madeOf = (r) => JSON.stringify([r.kind, r.floors, r.per, { ...r.site, notes: 0 }]);
export function app(v) {
  roll();
  const r = state(),
    // the same building is kept standing; only the doors that changed will move
    keep = B && tab === 'units' && stand?.key === madeOf(r) && stand.units === r.units ? stand.host : null;
  if (!keep) {
    B?.dispose?.();
    B = null;
  }
  const s = sum(r.units),
    T = [
      ['home', 'Home'],
      ['units', 'Units'],
      ['money', 'Money'],
      ['repairs', 'Repairs'],
      ['papers', 'Papers'],
      ['messages', 'Write'],
    ];
  if (sel >= r.units.length) sel = -1;
  const pct = s.billed ? Math.round((s.got / s.billed) * 100) : 0,
    todo = (list) => list.filter((x) => x.st !== 'done');
  const body = {
    home: () =>
      `${r.claims.length ? `<section class="says"><h2 class="sub">Did this arrive?</h2>${r.claims.map((c) => `<div class="claim"><span><b>${esc(c.unit)}, ${esc(c.who)}</b><span>says ${ksh(c.amt)} was paid${c.ref ? `, code <span class="n">${esc(c.ref)}</span>` : ''}</span></span><button class="btn s m" data-yes="${esc(c.id)}">Yes, record it</button><button class="btn s q" data-no="${esc(c.id)}">Not yet</button></div>`).join('')}</section>` : ''}<div class="rh"><div class="slab"><p>Collected in ${month()}</p><p class="big">${ksh(s.got)}</p><p>of ${ksh(s.billed)} billed</p><div class="barr" role="img" aria-label="${pct} percent collected"><span style="width:${pct}%"></span></div><div class="rows"><button data-t="money"><span>Still owed</span><b class="n">${ksh(s.billed - s.got)}</b></button><button data-t="units"><span>Empty units</span><b class="n">${s.empty.length} of ${r.units.length}</b></button></div></div><button class="wall" data-t="units" aria-label="Open the doors">${wall(r)}</button></div>
<div class="rh"><section><h2 class="sub">Repairs</h2><div class="rows">${
        todo(r.repairs)
          .slice(0, 3)
          .map(
            (x) =>
              `<button data-t="repairs"><span>${esc(x.unit)}: ${esc(x.text)}</span><b>${FIX[x.st]}</b></button>`,
          )
          .join('') || '<p class="mute">Nothing is broken.</p>'
      }</div></section><section><h2 class="sub">To do</h2>${r.todos.map((t) => `<label class="check" for="${esc(t.id)}"><input type="checkbox" id="${esc(t.id)}" data-todo="${esc(t.id)}" ${t.done ? 'checked' : ''}>${esc(t.text)}</label>`).join('')}<form id="td" class="add" novalidate><label class="vh" for="tdi">Add a task</label><input id="tdi" maxlength="120" placeholder="Add a task"><button class="btn m">Add</button></form></section></div>`,
    units: () =>
      `<div class="ru"><div><div class="block" id="bl"></div><ul class="key">${Object.keys(WORD)
        .map((k) => `<li class="${k}">${WORD[k]}</li>`)
        .join(
          '',
        )}</ul></div><div class="panel" id="up" tabindex="-1">${panel(r.units[sel], sel)}</div></div>${
        r.kind === 'houses'
          ? `<div class="doors apart">${r.units.map(doorBtn).join('')}</div>`
          : Array.from({ length: r.floors }, (_, f) => f)
              .reverse()
              .map(
                (f) =>
                  `<h3 class="fl">${f ? `Floor ${f}` : 'Ground floor'}</h3><div class="doors" style="--per:${r.per}">${r.units.map((u, i) => (Math.floor(i / r.per) === f ? doorBtn(u, i) : '')).join('')}</div>`,
              )
              .join('')
      }<section class="rh about"><div><h2 class="sub">Name and town</h2><div class="fields"><div><label for="bn">Name on the building</label><input id="bn" maxlength="40" value="${esc(r.building)}"></div><div><label for="bt">Town</label><select id="bt">${towns(r.site.town)}</select></div></div></div><div><h2 class="sub">Power and water</h2>${supplies(r.site, r.kind === 'houses' && r.units.length, true)}</div></section>`,
    money: () => {
      const top = Math.max(1, s.billed, ...r.months.map((m) => m.billed)),
        col = (m, b, g) =>
          `<li><span class="col"><i style="height:${(b / top) * 100}%"></i><u style="height:${(g / top) * 100}%"></u></span><b>${monthName(m).slice(0, 3)}</b><span class="n">${b ? Math.round((g / b) * 100) : 0}%</span></li>`;
      return `<div class="rh"><div><h2 class="sub">Still owed</h2><div class="rows">${s.owe.map((u) => `<button data-u="${r.units.indexOf(u)}"><span>${u.id}, ${esc(u.tenant)}</span><b class="n" style="color:var(--owe)">${ksh(owed(u))}</b></button>`).join('') || '<p class="mute">Everyone has paid.</p>'}</div>${
        r.months.length
          ? `<h2 class="sub" style="margin-top:44px">Month by month</h2><ul class="mons" aria-label="Share of rent collected each month">${r.months
              .slice(-5)
              .map((m) => col(m.m, m.billed, m.got))
              .join('')}${col(r.month, s.billed, s.got)}</ul>`
          : ''
      }</div><div><div class="hd"><h2 class="sub">Payments you recorded</h2>${r.pays.length ? '<button class="link" id="csv">Download for Excel</button>' : ''}</div><div class="rows">${r.pays.map((p, i) => `<button data-rc="${i}"><span>${esc(p.unit)}, ${esc(p.who)}<br><span class="mute">${short(p.at)}${p.how ? ', ' + esc(p.how) : ''}</span></span><b class="n">${ksh(p.amt)}</b></button>`).join('') || '<p class="mute">None yet. Tap a door in Units to record one.</p>'}</div></div></div>`;
    },
    repairs: () =>
      `<div class="rh"><div><h2 class="sub">What is broken</h2>${
        r.repairs
          .slice()
          .sort((a, b) => (a.st === 'done') - (b.st === 'done'))
          .map(
            (x) =>
              `<div class="fix ${x.st}"><b>${esc(x.unit)}</b><span><span>${esc(x.text)}</span><span class="mute">${short(x.at)}</span></span><div class="seg" role="group" aria-label="Where it stands">${Object.entries(
                FIX,
              )
                .map(
                  ([k, n]) =>
                    `<button type="button" data-fix="${esc(x.id)}" data-st="${k}" aria-pressed="${x.st === k}">${n}</button>`,
                )
                .join('')}</div></div>`,
          )
          .join('') ||
        '<p class="mute">Nothing is broken. When a tenant reports something, it shows here.</p>'
      }</div><div><h2 class="sub">Add one yourself</h2><form id="fxf" class="fields" novalidate><div><label for="fxu">Door</label><select id="fxu">${r.units.map((u) => `<option>${u.id}</option>`).join('')}<option>Shared</option></select></div><div><label for="fxt">What is broken</label><input id="fxt" maxlength="200"></div><button class="btn m" style="justify-self:start">Add</button></form></div></div>`,
    papers: () =>
      `<div class="rh"><div><h2 class="sub">Tenancy agreements</h2>${
        r.papers
          .map(
            (a) =>
              `<button class="pap ${a.sign ? 'ok' : ''}" data-read="${esc(a.id)}">${I(A.papers)}<span><b>${esc(a.unit)}, ${esc(a.body.tenant)}</b><span>${esc(a.name)}</span></span><i>${a.sign ? 'Signed' : 'Waiting'}</i></button>`,
          )
          .join('') ||
        '<p class="mute">None yet. Write one for a tenant, sign it, and the tenant signs on their own page.</p>'
      }</div><div><h2 class="sub">Write one</h2>${
        r.units.some((u) => u.tenant)
          ? `<form id="npf" class="fields" novalidate><div><label for="npu">For</label><select id="npu">${r.units.map((u, i) => (u.tenant ? `<option value="${i}">${u.id}, ${esc(u.tenant)}</option>` : '')).join('')}</select></div><button class="btn m" style="justify-self:start">Start</button></form>`
          : '<p class="mute">Add a tenant to a door first.</p>'
      }<p class="lockd">${I(A.lock)}<span>The terms are the same for everyone. A lawyer sets them, and nobody can change them here. The words you see now are a draft.</span></p></div></div>`,
    messages: () =>
      `<div class="rh"><div><h2 class="sub">Write to tenants</h2><form id="mf" class="fields" novalidate><div><label for="mt">To</label><select id="mt"><option value="owe">Everyone who owes (${s.owe.length})</option><option value="all">All tenants (${r.units.length - s.empty.length})</option></select></div><div><label for="mb">Message</label><textarea id="mb" rows="4" maxlength="300">Rent for ${r.building} is due on ${dueDay()}. Thank you.</textarea></div><button class="btn m" style="justify-self:start">Save message</button><p class="mute" style="font-size:15px">Messages are not sent by themselves yet. Press Send and WhatsApp opens with the words ready. You pick the tenant.</p></form></div><div><h2 class="sub">Saved</h2>${r.msgs.map((m, i) => `<div class="msg"><p>${esc(m.text)}</p><p class="mute">To ${esc(m.to)}, ${short(m.at)} <a class="link" target="_blank" rel="noopener" href="https://wa.me/${phone(m.ph)}?text=${encodeURIComponent(m.text)}">Send on WhatsApp</a><button class="link" data-copy="${i}">Copy</button></p></div>`).join('') || '<p class="mute">No messages yet.</p>'}</div></div>`,
  }[tab]();
  v.innerHTML = `<div class="top"><h1>${esc(r.building)}</h1><div class="tools"><a class="link" href="#setup">New building</a><button class="link" id="bkp">Back up</button><label class="link" for="rst-f" style="margin:0;cursor:pointer;position:relative">Restore<input type="file" id="rst-f" accept="application/json,.json" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label></div></div>${r.sample ? '<p class="mute smp">This is a sample. Try anything, then set up your own.</p>' : ''}<nav class="tabs" aria-label="Rent">${T.map(([k, n]) => `<button data-t="${k}" ${k === tab ? 'aria-current="page"' : ''}>${I(A[k])}<span>${n}</span>${(k === 'home' && r.claims.length) || (k === 'repairs' && r.repairs.some((x) => x.st === 'new')) ? '<em aria-label="Something new"></em>' : ''}</button>`).join('')}</nav>${body}`;
  const go = (i) => {
    // the same door again, or the ground: close it
    if (tab === 'units' && (i < 0 || i === sel)) i = -1;
    sel = i;
    if (tab !== 'units') {
      tab = 'units';
      return app(v);
    }
    B?.select(i);
    $('#up').innerHTML = panel(r.units[i], i);
    $$('.door', v).forEach((b) => b.setAttribute('aria-pressed', +b.dataset.u === i));
    bind();
    if (i >= 0 && innerWidth < 900)
      $('#up').scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth',
      });
  };
  press = go;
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
        const p = pay(u, a, { how: $('#how').value, ref: $('#ref').value.trim().toUpperCase() });
        app(v);
        toast(`${ksh(a)} saved for ${u.id}.`);
        const k = document.createElement('button');
        k.className = 'link';
        k.textContent = 'Receipt';
        k.onclick = () => showReceipt(p);
        $('#toast').append(k);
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
        const ph = $('#tp').value.trim();
        if (ph && !phone(ph)) {
          toast('That is not a Kenyan mobile number.');
          $('#tp').focus();
          return;
        }
        change(() => Object.assign(r.units[sel], { tenant: n, rent: a, paid: 0, arr: 0, phone: ph }));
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
    if (b.id === 'csv') {
      give(new Blob([csv()], { type: 'text/csv' }), `Payments ${r.building} ${iso()}.csv`);
      toast('Saved to your downloads.');
      return;
    }
    const x = b.dataset,
      again = () => location.hash === '#building' && app(v);
    if (x.yes) {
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
    } else if (x.rc != null) {
      const p = r.pays[+x.rc];
      showReceipt(p);
      // typed wrong: take it out again
      if (p.m === r.month || (!p.m && p.at.startsWith(r.month))) {
        const k = document.createElement('button');
        k.type = 'button';
        k.className = 'link';
        k.textContent = 'Remove this payment';
        k.onclick = () => {
          const u = r.units.find((q) => q.id === p.unit && q.tenant === p.who),
            list = r.pays.slice();
          change(() => {
            r.pays = r.pays.filter((q) => q !== p);
            if (u) u.paid = Math.max(0, u.paid - p.amt);
          });
          k.closest('dialog').close();
          app(v);
          undo('Payment removed.', () => {
            change(() => {
              r.pays = list;
              if (u) u.paid += p.amt;
            });
            again();
          });
        };
        $('.deal .acts').append(k);
      }
    } else if (x.see) {
      tenantAt = x.see;
      location.hash = '#tenant';
    } else if (x.new != null) write(+x.new, again);
    else if (x.ed != null) edit(r.units[x.ed], again);
    else if (x.read) read(x.read, 'landlord', again);
    else if (x.t) {
      tab = x.t;
      app(v);
    } else if (x.u != null) go(+x.u);
    else if (x.rem != null) {
      const u = r.units[x.rem];
      change(() =>
        r.msgs.unshift({ to: `${u.id}, ${u.tenant}`, text: remind(r, u), at: iso(), ph: phone(u.phone) }),
      );
      tab = 'messages';
      app(v);
      toast('Reminder written. Press Send to open WhatsApp.');
    } else if (x.out != null) {
      const u = r.units[x.out],
        was = { ...u };
      change(() => Object.assign(u, { tenant: '', paid: 0, arr: 0, phone: '' }));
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
    if (e.target.id === 'bn') {
      const t = e.target.value.trim();
      if (!t) {
        e.target.value = r.building;
        B?.name(r.building);
        toast('A building needs a name.');
      } else if (t !== r.building) {
        change(() => (r.building = t));
        $('h1', v).textContent = t;
        if (seen) seen.name = t;
      }
      return;
    }
    if (e.target.id === 'bt') {
      change(() => (r.site.town = e.target.value));
      return build();
    }
    if (e.target.closest('.sup')) {
      let again;
      change(() => (again = changeSupply(r.site, e, r.kind === 'houses' && r.units.length)));
      if (again) {
        const box = e.target.closest('.sup').parentElement,
          id = e.target.id;
        box.innerHTML =
          '<h2 class="sub">Power and water</h2>' +
          supplies(r.site, r.kind === 'houses' && r.units.length, true);
        $('#' + id).focus();
      }
      if (!id0(e).startsWith('t')) build();
      return;
    }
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
  if ($('#npf'))
    $('#npf').onsubmit = (e) => {
      e.preventDefault();
      const u = r.units[+$('#npu').value];
      signedFor(u) ? amend(u, () => app(v)) : write(+$('#npu').value, () => app(v));
    };
  if ($('#fxf'))
    $('#fxf').onsubmit = (e) => {
      e.preventDefault();
      const t = $('#fxt').value.trim();
      if (!t) return toast('Please say what is broken.');
      change(() =>
        r.repairs.unshift({ id: 'r' + Date.now(), unit: $('#fxu').value, text: t, at: iso(), st: 'new' }),
      );
      app(v);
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
    if (keep) {
      $('#bl').replaceWith(keep);
      B.name(r.building);
      B.select(sel);
      B.refresh();
    } else build();
    $('#bn').oninput = (e) => B?.name(e.target.value);
  }
  function build() {
    const h = $('#bl'),
      now = r.units.map(status),
      from = seen?.length === now.length && seen.name === r.building ? seen : null;
    seen = now;
    seen.name = r.building;
    B?.dispose();
    B = null;
    h.replaceChildren();
    stand = { host: h, key: madeOf(r), units: r.units };
    mount(h, {
      selected: sel,
      from,
      pick: (i) => press?.(i),
      // a tank or a panel: go to its note
      onPart(k) {
        const n = $('#t-' + k);
        n?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
        n?.focus({ preventScroll: true });
      },
    }).then((x) => {
      B = x;
    });
  }
}
// ---- what a tenant sees
let tenantAt = 'A4';
export function tenant(v) {
  roll();
  const r = state(),
    all = r.units.filter((x) => x.tenant),
    u = all.find((x) => x.id === tenantAt) || all[0];
  if (!u) {
    v.innerHTML = `<div class="empty"><h1>No tenants yet</h1><p>Add a tenant to a door first. Then this page shows what they see.</p><a class="btn m" href="#building">Open the building</a></div>`;
    return;
  }
  const bal = owed(u),
    ps = r.pays.filter((p) => p.unit === u.id && p.who === u.tenant),
    mine = r.repairs.filter((x) => x.unit === u.id),
    papers = r.papers.filter((a) => a.unit === u.id && a.body.tenant === u.tenant),
    said = r.claims.find((c) => c.unit === u.id && c.who === u.tenant),
    due = papers.find((a) => !a.sign);
  v.innerHTML = `<div class="top"><h1>${u.id}, ${esc(r.building)}</h1><div class="as"><label for="as">You are looking as</label><select id="as">${all.map((x) => `<option ${x === u ? 'selected' : ''} value="${x.id}">${x.id}, ${esc(x.tenant)}</option>`).join('')}</select></div></div>
${due ? `<button class="due" data-read="${esc(due.id)}">${I(A.papers)}<span><b>${esc(due.name)}</b><span>Read it, then sign</span></span>${I(A.go)}</button>` : ''}
<div class="rh ten"><div class="slab"><p>${bal ? 'You still owe' : 'You have paid for ' + month()}</p><p class="big">${ksh(bal || Math.max(0, u.paid))}</p>${
    bal
      ? `<div class="rows"><div><span>${esc(r.how || 'Paybill')}</span><b class="n">${esc(r.no || 'From your landlord')}</b></div><div><span>Account</span><b class="n">${u.id}</b></div></div><p class="sm">Pay from your own M-Pesa menu. The money goes straight to your landlord.</p>`
      : `<p>Next rent is due on ${dueDay()}.</p>`
  }${
    said
      ? `<p class="told"><b>You told your landlord.</b> ${ksh(said.amt)}, waiting for a yes.</p>`
      : bal
        ? `<button class="btn w" data-told>I have paid</button>`
        : ''
  }</div><section><h2 class="sub">Receipts</h2><div class="rows">${ps.map((p) => `<button data-rc="${r.pays.indexOf(p)}"><span>${short(p.at)}</span><b class="n">${ksh(p.amt)}</b></button>`).join('') || '<p class="mute">Your receipts show here after your landlord records a payment.</p>'}</div></section></div>
<div class="rh"><section><h2 class="sub">Something broken?</h2><form id="rf" class="fields" novalidate><div><label for="rt">Tell your landlord</label><textarea id="rt" rows="3" maxlength="200" placeholder="The kitchen tap is leaking"></textarea></div><button class="btn m" style="justify-self:start">Report it</button></form></section><section><h2 class="sub">Reported</h2>${
    mine
      .map(
        (x) =>
          `<div class="step ${x.st}"><p>${esc(x.text)}</p><ol>${Object.entries(FIX)
            .map(
              ([k, n], i) =>
                `<li class="${i <= Object.keys(FIX).indexOf(x.st) ? 'on' : ''}">${k === 'new' ? 'Seen by landlord' : n}</li>`,
            )
            .join('')}</ol></div>`,
      )
      .join('') || '<p class="mute">Nothing reported.</p>'
  }${
    papers.some((a) => a.sign)
      ? `<h2 class="sub" style="margin-top:40px">Papers</h2>${papers
          .filter((a) => a.sign)
          .map(
            (a) =>
              `<button class="pap ok" data-read="${esc(a.id)}">${I(A.papers)}<span><b>${esc(a.name)}</b><span>Signed ${nice(a.sign.at)}</span></span><i>Open</i></button>`,
          )
          .join('')}`
      : ''
  }</section></div>`;
  $('#as').onchange = (e) => {
    tenantAt = e.target.value;
    tenant(v);
  };
  $('#rf').onsubmit = (e) => {
    e.preventDefault();
    const t = $('#rt').value.trim();
    if (!t) {
      toast('Please say what is broken.');
      $('#rt').focus();
      return;
    }
    change(() => r.repairs.unshift({ id: 'r' + Date.now(), unit: u.id, text: t, at: iso(), st: 'new' }));
    tab = 'home';
    tenant(v);
    toast('Reported. Your landlord sees it now.');
  };
  v.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.rc != null) showReceipt(r.pays[+b.dataset.rc]);
    else if (b.dataset.read) read(b.dataset.read, 'tenant', () => tenant(v));
    else if ('told' in b.dataset) {
      const d = sheet(
        `<h2 id="dh">Tell your landlord</h2><p class="lead">They check their phone, press yes, and your receipt appears here.</p><form class="fields sg flat" novalidate><div><label for="k-a">Amount, KSh</label><input id="k-a" inputmode="numeric" value="${bal}"></div><div><label for="k-r">M-Pesa code</label><input id="k-r" maxlength="20" autocapitalize="characters" autocomplete="off" placeholder="If you have it"></div><p id="s-err" role="alert" hidden></p><button class="btn m">Tell them</button></form>`,
      );
      $('form', d).onsubmit = (e) => {
        e.preventDefault();
        const a = Number($('#k-a', d).value.replace(/[^\d]/g, '')) || 0,
          er = $('#s-err', d),
          bad =
            a < 1
              ? 'Please type the amount paid.'
              : a > u.rent * 24
                ? 'That is more than two years of rent.'
                : '';
        er.textContent = bad;
        er.hidden = !bad;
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
    }
  };
}
