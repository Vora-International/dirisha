// Add a building: its name, and how many homes. That is all.
import { $, esc, toast } from './ui.js';
import { state, replace, homes } from './store.js';
import { openTab } from './landlord.js';
export function setup(v) {
  v.innerHTML = `<form class="setup" id="sf" novalidate><h1>Your building</h1><div><label for="b-name">What is it called?</label><input id="b-name" maxlength="40" autocomplete="off" placeholder="Kahawa Court"></div><div><label for="b-n">How many homes?</label><div class="num"><button type="button" data-by="-1" aria-label="One less">−</button><input id="b-n" type="number" inputmode="numeric" min="1" max="60" value="8"><button type="button" data-by="1" aria-label="One more">+</button></div></div><p id="s-err" role="alert" hidden></p><button class="btn">Create it</button><p class="soft">${state().sample ? 'This replaces the sample.' : `This replaces ${esc(state().building)}. Back it up first, under More.`}</p></form>`;
  const n = $('#b-n'),
    f = $('#sf');
  f.onclick = (e) => {
    const by = e.target.closest('[data-by]')?.dataset.by;
    if (by) n.value = Math.min(60, Math.max(1, (Math.round(+n.value) || 0) + +by));
  };
  f.onsubmit = (e) => {
    e.preventDefault();
    const name = $('#b-name').value.trim(),
      k = Math.round(+n.value),
      bad = !name
        ? ['Please give it a name.', '#b-name']
        : !(k >= 1 && k <= 60)
          ? ['It can be 1 to 60 homes.', '#b-n']
          : null;
    $('#s-err').hidden = !bad;
    if (bad) {
      $('#s-err').textContent = bad[0];
      return $(bad[1]).focus();
    }
    const saved = replace({
      building: name,
      kind: 'homes',
      floors: 1,
      per: k,
      due: 5,
      how: 'Paybill',
      no: '',
      units: homes(k),
      todos: [],
      msgs: [],
      pays: [],
    });
    openTab('rent');
    location.hash = '#building';
    toast(
      saved ? 'Ready. Tap a home to add its tenant.' : 'This browser did not save it. Back it up under More.',
    );
  };
}
