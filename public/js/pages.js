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
} from './store.js';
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
// ---- the front page
// Samples that belong to nobody. Nothing here that does not help to read the doors.
const CALM = () => ({ ...SITE(), light: true });
const show3 = {
  // a phone is narrow, so its sample is taller and slimmer
  flats: () => (innerWidth < 620 ? sample('flats', 4, 4) : sample('flats', 3, 6)),
  row: () => sample('flats', 1, innerWidth < 620 ? 4 : 7),
  houses: () => sample('houses', 1, innerWidth < 620 ? 4 : 8),
};
const sample = (kind, floors, per) => ({ units: demo(floors, per, kind), floors, per, kind, site: CALM() });
const demo = (f, p, kind) =>
  mk(f, p, false, kind).map((u, i) => ({
    ...u,
    ...(i === 5 ? { tenant: '', paid: 0 } : i === 2 ? { paid: 0 } : i === 6 ? { paid: u.rent / 2 } : {}),
  }));
export async function hero(kind = 'flats') {
  const box = $('#hero-block'),
    card = $('#card'),
    o = show3[kind](),
    full = o.units.filter((u) => u.tenant).length,
    say = (n) => ($('#tally').textContent = `${n} of ${full} tenants have paid`),
    shut = (back) => {
      card.hidden = true;
      three?.select(-1);
      if (back) box.focus();
    };
  let three;
  box.replaceChildren();
  shut();
  say(o.units.filter((u) => u.tenant && u.paid >= u.rent).length);
  $$('.kinds button').forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.kind === kind);
    b.onclick = () => b.dataset.kind !== kind && hero(b.dataset.kind);
  });
  three = await mount(box, {
    ...o,
    name: '', // no name here: the name is the landlord's own
    calm: true, // no numbers, no washing, no motorbike
    spin: true,
    month: true,
    lift: 0.3,
    onPaid: say,
    pick(i) {
      const u = o.units[i];
      if (!u) return shut();
      three?.select(i);
      card.hidden = false;
      card.innerHTML = `<button type="button" class="link" id="c-x">Close</button><h2>${u.tenant ? (u.paid >= u.rent ? 'Paid' : u.paid ? 'Part paid' : 'Still owes') : 'Empty'}</h2>${
        u.tenant
          ? `<div class="rows"><div><span>Tenant</span><b>${esc(u.tenant)}</b></div><div><span>Rent</span><b class="n">${ksh(u.rent)}</b></div><div><span>Paid</span><b class="n">${ksh(u.paid)}</b></div><div><span>Balance</span><b class="n">${ksh(Math.max(0, u.rent - u.paid))}</b></div></div>`
          : '<p>Ready for a new tenant.</p>'
      }<button type="button" class="btn m" id="c-go">${u.tenant ? 'Record a payment' : 'Add a tenant'}</button>`;
      $('#c-x').onclick = () => shut(true);
      $('#c-go').onclick = () => openDoor(state().units.findIndex((x) => status(x) === status(u)));
    },
  });
  onkeydown = (e) => {
    if (e.key === 'Escape' && !card.hidden) shut(true);
  };
}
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
// A door in the list is drawn as the room's floor plan: walls, door swing, window, bed and kitchen.
const plan = (i) => {
  const f = i % 2 ? 'transform="translate(120 0) scale(-1 1)"' : '';
  return `<svg viewBox="0 0 120 84" aria-hidden="true"><g ${f}><path class="w" d="M4 80V4h112v76M4 80h14M46 80h20M100 80h16M78 4v26M78 44v0M78 30h38"/><path class="t" d="M66 78h34M66 82h34M12 12h22v34H12zM12 20h22M84 10h12v13H84zM104 9h7v15h-7zM88 56h22v10H88zM91 61h0M99 61h0M50 12h20v9H50z"/><g class="leaf"><path class="w2" d="M18 80V52"/></g><path class="arc" d="M18 52A28 28 0 0 1 46 80"/></g></svg>`;
};
const id0 = (e) => e.target.id;
const doorBtn = (u, i) =>
  `<button class="door ${status(u)}" data-u="${i}" aria-pressed="${i === sel}"><b>${u.id}</b><span>${esc(u.tenant || 'Empty')}</span><i>${WORD[status(u)]}</i>${plan(i)}</button>`;
function panel(u, i) {
  if (!u) return `<p class="mute">Tap a door to see the tenant and the balance.</p>`;
  const bal = u.rent - u.paid;
  return u.tenant
    ? `<h2 class="sub">${u.id}, ${esc(u.tenant)}</h2><div class="rows"><div><span>Rent</span><b class="n">${ksh(u.rent)}</b></div><div><span>Paid</span><b class="n">${ksh(u.paid)}</b></div><div><span>${bal < 0 ? 'Paid ahead' : 'Still owed'}</span><b class="n">${ksh(Math.abs(bal))}</b></div></div><form id="pf" style="margin-top:16px" novalidate><label for="amt">Record a payment, KSh</label><div style="display:flex;gap:8px"><input id="amt" inputmode="numeric" value="${bal > 0 ? bal : ''}"><button class="btn m">Save</button></div></form><div style="display:flex;gap:22px;flex-wrap:wrap;margin-top:8px">${bal > 0 ? `<button class="link" data-rem="${i}">Write a reminder</button>` : ''}<button class="link" data-out="${i}">Tenant moved out</button></div>`
    : `<h2 class="sub">${u.id} is empty</h2><form id="tf" class="fields" novalidate><div><label for="tn">Tenant name</label><input id="tn" maxlength="60"></div><div><label for="tr">Rent a month, KSh</label><input id="tr" inputmode="numeric" value="${u.rent || ''}"></div><button class="btn m">Add tenant</button></form><p style="margin-top:14px"><a class="link" href="${SPACES}/#list">Business unit? List it on Halisi Spaces</a></p>`;
}
const remind = (r, u) =>
  `Hi ${u.tenant.split(' ')[0]}, ${ksh(u.rent - u.paid)} is still due for ${u.id}, ${r.building}. Pay ${r.no ? `${r.how} ${r.no}` : 'our usual paybill'}, account ${u.id}. Thank you.`;
let press = null; // what a tap on a 3D door does now
let stand = null; // the 3D view that is on the page, and what it was built from
const madeOf = (r) => JSON.stringify([r.kind, r.floors, r.per, { ...r.site, notes: 0 }]);
export function app(v) {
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
    money: () =>
      `<div class="rh"><div><h2 class="sub">Still owed</h2><div class="rows">${s.owe.map((u) => `<button data-u="${r.units.indexOf(u)}"><span>${u.id}, ${esc(u.tenant)}</span><b class="n" style="color:var(--owe)">${ksh(u.rent - u.paid)}</b></button>`).join('') || '<p class="mute">Everyone has paid.</p>'}</div></div><div><h2 class="sub">Payments you recorded</h2><div class="rows">${r.pays.map((p) => `<div><span>${esc(p.unit)}, ${esc(p.who)}<br><span class="mute">${short(p.at)}</span></span><b class="n">${ksh(p.amt)}</b></div>`).join('') || '<p class="mute">None yet. Tap a door in Units to record one.</p>'}</div></div></div>`,
    messages: () =>
      `<div class="rh"><div><h2 class="sub">Write to tenants</h2><form id="mf" class="fields" novalidate><div><label for="mt">To</label><select id="mt"><option value="owe">Everyone who owes (${s.owe.length})</option><option value="all">All tenants (${r.units.length - s.empty.length})</option></select></div><div><label for="mb">Message</label><textarea id="mb" rows="4" maxlength="300">Rent for ${r.building} is due on ${dueDay()}. Thank you.</textarea></div><button class="btn m" style="justify-self:start">Save message</button><p class="mute" style="font-size:15px">Messages are not sent by themselves yet. Press Send and WhatsApp opens with the words ready. You pick the tenant.</p></form></div><div><h2 class="sub">Saved</h2>${r.msgs.map((m, i) => `<div class="msg"><p>${esc(m.text)}</p><p class="mute">To ${esc(m.to)}, ${short(m.at)} <a class="link" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(m.text)}">Send on WhatsApp</a><button class="link" data-copy="${i}">Copy</button></p></div>`).join('') || '<p class="mute">No messages yet.</p>'}</div></div>`,
  }[tab]();
  v.innerHTML = `<div class="top" style="margin-bottom:22px"><h1 style="font-size:clamp(34px,4.4vw,62px)">${esc(r.building)}</h1><div style="display:flex;flex-wrap:wrap;gap:4px 22px"><a class="link" href="#setup">New building</a><button class="link" id="bkp">Back up</button><label class="link" for="rst-f" style="margin:0;cursor:pointer;position:relative">Restore<input type="file" id="rst-f" accept="application/json,.json" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label></div></div>${r.sample ? '<p class="mute" style="margin:-8px 0 20px">This is a sample. Try anything, then set up your own.</p>' : ''}<nav class="tabs" aria-label="Rent">${T.map(([k, n]) => `<button data-t="${k}" ${k === tab ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</nav>${body}`;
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
