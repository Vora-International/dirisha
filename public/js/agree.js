// Writing an agreement, changing one, and editing a tenant.
import { $, esc, toast } from './ui.js';
import { state, change, iso, ksh } from './store.js';
import { I, A, sheet, signBox, signer, phone } from './desk.js';
import { make, nice } from './paper.js';
export const signedFor = (u) =>
  u &&
  state().papers.find(
    (a) => a.unit === u.id && a.body.tenant === u.tenant && a.sign && a.name === 'Tenancy agreement',
  );
// write an agreement: only what was agreed is filled in, then the landlord signs
export function write(i, done) {
  const r = state(),
    u = r.units[i];
  let g;
  const d = sheet(
    `<h2 id="dh">Agreement for ${esc(u.tenant)}</h2><p class="soft">Fill in what you agreed. The terms are already there and stay the same.</p><form class="fields sg" novalidate><div><label for="a-own">Your name, as landlord</label><input id="a-own" maxlength="80" autocomplete="name" value="${esc(r.owner || '')}"></div><div class="two"><div><label for="a-rent">Rent a month, KSh</label><input id="a-rent" inputmode="numeric" value="${u.rent}"></div><div><label for="a-dep">Deposit, KSh</label><input id="a-dep" inputmode="numeric" placeholder="None"></div></div><div class="two"><div><label for="a-from">Starts</label><input id="a-from" type="date" value="${iso()}"></div><div><label for="a-due">Rent due on day</label><input id="a-due" inputmode="numeric" maxlength="2" value="${r.due}"></div></div><div class="two far"><div><label for="a-not">Notice to leave</label><select id="a-not"><option>1 month</option><option>2 months</option><option>3 months</option></select></div><div><label for="a-wat">Water and power</label><select id="a-wat"><option>Tenant pays both</option><option>Landlord pays both</option><option>Landlord pays water</option><option>Landlord pays power</option></select></div></div>${signBox('', 'Sign and send', 'This is what we agreed')}</form>`,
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
    toast('Sent to the tenant page.');
    done();
  };
}
// a signed agreement is locked. A change is a new paper that the tenant signs
export function amend(u, done) {
  const a = signedFor(u);
  let g;
  const d = sheet(
    `<h2 id="dh">Change the agreement</h2><p class="soft">${u.id}, ${esc(u.tenant)}. The rent changes when the tenant signs.</p><form class="fields sg" novalidate><div class="two"><div><label for="c-rent">New rent, KSh</label><input id="c-rent" inputmode="numeric" value="${u.rent}"></div><div><label for="c-from">From</label><input id="c-from" type="date" value="${iso()}"></div></div>${signBox(a.body.landlord, 'Sign and send', 'The law lets me make this change')}</form>`,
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
    toast('Sent to the tenant page.');
    done();
  };
}
export function edit(u, done) {
  const lock = signedFor(u),
    d = sheet(
      `<h2 id="dh">Edit ${u.id}</h2><form class="fields sg" novalidate><div class="two short"><div><label for="e-h">Home</label><input id="e-h" maxlength="8" value="${esc(u.id)}" ${lock ? 'disabled' : ''}></div><div><label for="e-n">Tenant name</label><input id="e-n" maxlength="60" value="${esc(u.tenant)}" ${lock ? 'disabled' : ''}></div></div><div><label for="e-p">Phone</label><input id="e-p" inputmode="tel" maxlength="16" placeholder="0712 345 678" value="${esc(u.phone || '')}"></div><div><label for="e-r">Rent a month, KSh</label><input id="e-r" inputmode="numeric" value="${u.rent}" ${lock ? 'disabled' : ''}></div>${lock ? `<p class="note">${I(A.lock)}<span>The home, name and rent are locked by the signed agreement.</span></p>` : ''}<p id="s-err" role="alert" hidden></p><button class="btn">Save</button>${lock ? '<button type="button" class="btn q" data-act="amend">Ask to change the rent</button>' : ''}</form>`,
      { amend: () => setTimeout(() => amend(u, done)) },
    );
  $('form', d).onsubmit = (e) => {
    e.preventDefault();
    const id = $('#e-h', d).value.trim(),
      n = $('#e-n', d).value.trim(),
      ph = $('#e-p', d).value.trim(),
      a = Number($('#e-r', d).value.replace(/[^\d]/g, '')) || 0,
      bad = !id
        ? 'Please name the home.'
        : state().units.some((q) => q !== u && q.id.toLowerCase() === id.toLowerCase())
          ? `There is already a home called ${id}.`
          : !n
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
    change((s) => {
      // the new name follows the tenant everywhere, except on papers already signed
      for (const x of [...s.pays, ...s.claims])
        if (x.unit === u.id && x.who === u.tenant) Object.assign(x, { unit: id, who: n });
      for (const x of s.repairs) if (x.unit === u.id) x.unit = id;
      s.papers = s.papers.filter((x) => x.sign || x.unit !== u.id || (x.body.tenant === n && id === u.id));
      Object.assign(u, { id, tenant: n, phone: ph, rent: a });
    });
    d.close();
    toast('Saved.');
    done();
  };
}
