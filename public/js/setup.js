// Add a building: one page. The doors on the right are the building being described.
import { $, esc, toast } from './ui.js';
import { state, replace, units } from './store.js';
import { grid } from './tiles.js';
import { openTab } from './landlord.js';
export function setup(v) {
  const d = { kind: 'flats', name: '', floors: 3, per: 4, homes: 8, due: 1, how: 'Paybill', no: '' },
    houses = () => d.kind === 'houses',
    shape = () => (houses() ? [1, d.homes] : [d.floors, d.per]),
    ok = () => shape()[0] >= 1 && shape()[0] <= 6 && shape()[1] >= 1 && shape()[1] <= (houses() ? 40 : 10);
  const seg = (k, list, now) =>
    `<div class="seg" role="group">${list.map(([a, n]) => `<button type="button" data-${k}="${a}" aria-pressed="${a === now}">${n}</button>`).join('')}</div>`;
  const step = (id, n, min, max) =>
    `<div class="num"><button type="button" data-by="-1" data-for="${id}" aria-label="Less">−</button><input id="${id}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${n}"><button type="button" data-by="1" data-for="${id}" aria-label="More">+</button></div>`;
  const draw = () => {
    v.innerHTML = `<div class="setup"><form id="sf" class="fields" novalidate><h1>Add your building.</h1>
<div><label for="b-name">Name</label><input id="b-name" value="${esc(d.name)}" maxlength="40" autocomplete="off" placeholder="Kahawa Court"></div>
<div><span class="lab">What do you rent out?</span>${seg(
      'kind',
      [
        ['flats', 'Flats or rooms'],
        ['houses', 'Houses'],
      ],
      d.kind,
    )}</div>
${houses() ? `<div><label for="b-homes">How many houses</label>${step('b-homes', d.homes, 1, 40)}</div>` : `<div class="two"><div><label for="b-fl">Floors</label>${step('b-fl', d.floors, 1, 6)}</div><div><label for="b-per">Doors on each floor</label>${step('b-per', d.per, 1, 10)}</div></div>`}
<div><span class="lab">Rent is due on day</span>${seg(
      'due',
      [1, 5, 10].map((n) => [n, n]),
      d.due,
    )}</div>
<div><span class="lab">Tenants pay to your</span>${seg(
      'how',
      ['Paybill', 'Till', 'Bank'].map((n) => [n, n]),
      d.how,
    )}</div>
<div><label for="b-no">${d.how === 'Bank' ? 'Bank name only' : d.how + ' number'}</label><input id="b-no" value="${esc(d.no)}" maxlength="24" ${d.how === 'Bank' ? '' : 'inputmode="numeric"'}></div>
<p id="s-err" role="alert" hidden></p><div><button class="btn m">Open my building</button><p class="mute small">${state().sample ? 'This replaces the sample.' : `This replaces ${esc(state().building)}. Back it up first, in Settings.`}</p></div></form><aside aria-hidden="true"><div id="pv"></div></aside></div>`;
    see();
    const f = $('#sf');
    f.oninput = () => {
      keep();
      see();
    };
    f.onclick = (e) => {
      const b = e.target.closest('button'),
        x = b?.dataset;
      if (!x || b.type === 'submit') return;
      if (x.for) {
        const i = $('#' + x.for);
        i.value = Math.min(+i.max, Math.max(+i.min, (Math.round(+i.value) || 0) + +x.by));
        keep();
        see();
        return;
      }
      keep();
      if (x.kind) d.kind = x.kind;
      if (x.due) d.due = +x.due;
      if (x.how && x.how !== d.how) {
        d.how = x.how;
        d.no = '';
      }
      const k = Object.keys(x)[0];
      draw();
      $(`[data-${k}="${x[k]}"]`, v)?.focus();
    };
    f.onsubmit = (e) => {
      e.preventDefault();
      keep();
      const bad = !d.name
          ? ['Please name the building.', '#b-name']
          : houses() && !ok()
            ? ['Houses must be 1 to 40.', '#b-homes']
            : !(d.floors >= 1 && d.floors <= 6)
              ? ['Floors must be 1 to 6.', '#b-fl']
              : !ok()
                ? ['Doors on each floor must be 1 to 10.', '#b-per']
                : d.how === 'Bank' && !d.no
                  ? ['Please add the bank name.', '#b-no']
                  : d.how !== 'Bank' && !/^\d{5,7}$/.test(d.no)
                    ? [`A ${d.how.toLowerCase()} number has 5 to 7 digits.`, '#b-no']
                    : null,
        er = $('#s-err');
      er.hidden = !bad;
      if (bad) {
        er.textContent = bad[0];
        return $(bad[1]).focus();
      }
      const saved = replace({
        building: d.name,
        kind: d.kind,
        floors: shape()[0],
        per: shape()[1],
        due: d.due,
        how: d.how,
        no: d.no,
        units: units(...shape(), true, d.kind),
        todos: [],
        msgs: [],
        pays: [],
      });
      openTab('rent');
      location.hash = '#building';
      toast(
        saved
          ? 'Your building is open. Tap a door to add its tenant.'
          : 'This browser did not save it. Back it up in Settings.',
      );
    };
  };
  const keep = () => {
    d.name = $('#b-name').value.trim();
    if (houses()) d.homes = Math.round(+$('#b-homes').value);
    else {
      d.floors = Math.round(+$('#b-fl').value);
      d.per = Math.round(+$('#b-per').value);
    }
    d.no = $('#b-no').value.trim();
  };
  const see = () => {
    if (!ok()) return;
    const [fl, per] = shape();
    $('#pv').innerHTML =
      `<p class="pv-n">${esc(d.name || 'Your building')}</p>${grid({ kind: d.kind, floors: fl, per, units: units(fl, per, true, d.kind) })}<p class="mute">${fl * per} ${fl * per === 1 ? 'door' : 'doors'}</p>`;
  };
  draw();
}
