// The header: the name, three links, one button. On a phone the links fill one plain sheet.
import { $, $$, stacked } from './ui.js';
import { I, A } from './desk.js';
export function nav({ bar, menu, links, action, tiles, talk }) {
  const logo = stacked(38),
    list = links.map(([n, h]) => `<a href="${h}">${n}</a>`).join('');
  bar.innerHTML = `<a href="#home" aria-label="Halisi Rent, home">${logo}</a><nav aria-label="Main">${list}</nav><a class="btn act" href="${action[1]}">${action[0]}</a><button id="menuB" class="burger" type="button" aria-label="Menu" aria-haspopup="dialog" aria-expanded="false" aria-controls="menu"><i></i><i></i></button>`;
  menu.innerHTML = `<div class="m-top"><a href="#home" aria-label="Halisi Rent, home">${logo}</a><button id="menuX" class="burger" type="button" aria-label="Close menu"><i></i><i></i></button></div>
<div class="m-tiles">${tiles.map(([n, t, h, img]) => `<a href="${h}"><img src="${img}" alt="" decoding="async"><b>${n}</b><span>${t}</span></a>`).join('')}</div>
<nav aria-label="Menu">${links.map(([n, h]) => `<a href="${h}"><span>${n}</span>${I(A.go)}</a>`).join('')}</nav>
<div class="m-end"><a class="btn m" href="${action[1]}">${action[0]}</a><a class="btn q" href="${talk}" target="_blank" rel="noopener">WhatsApp</a></div>`;
  let on = false;
  const open = (o, focus = true) => {
    if (o === on) return;
    on = o;
    document.body.style.overflow = o ? 'hidden' : '';
    $('main').inert = $('#foot').inert = bar.inert = o;
    $('#menuB').setAttribute('aria-expanded', o);
    menu.classList.toggle('open', o);
    if (focus) $(o ? '#menuX' : '#menuB').focus();
  };
  $('#menuB').onclick = () => open(true);
  menu.onclick = (e) => {
    if (e.target.closest('#menuX')) open(false);
    else if (e.target.closest('a')) open(false, false);
  };
  menu.onkeydown = (e) => {
    if (e.key === 'Escape') open(false);
    if (e.key !== 'Tab') return;
    const f = $$('a,button', menu),
      a = e.shiftKey ? f[0] : f.at(-1);
    if (document.activeElement === a) {
      e.preventDefault();
      (e.shiftKey ? f.at(-1) : f[0]).focus();
    }
  };
  addEventListener('resize', () => innerWidth > 960 && on && open(false, false));
  return { open, isOpen: () => on };
}
