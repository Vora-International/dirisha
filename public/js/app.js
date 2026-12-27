import { reset } from './store.js';
import { $, $$, lockup, toast } from './ui.js';
import { G } from './logo.js';
import { VORA, SPACES } from './config.js';
import * as R from './pages.js';
const still = matchMedia('(prefers-reduced-motion:reduce)').matches,
  home = $('#home'),
  view = $('#view'),
  bar = $('#bar'),
  menu = $('#menu');
// header, menu, footer
const LINKS = [
    ['#home', 'How it works'],
    ['#building', 'Building'],
    ['#tenant', 'Tenant page'],
    [SPACES, 'Halisi Spaces'],
  ],
  nav = LINKS.map((l) => `<a href="${l[0]}">${l[1]}</a>`).join('');
bar.innerHTML = `<a href="#home" aria-label="Halisi Rent, home">${lockup('rent', 30)}</a><nav aria-label="Main">${nav}</nav><a class="btn s" href="#setup">Set up your building</a><button id="menuB" aria-haspopup="dialog">Menu</button>`;
menu.innerHTML = `<header><a href="#home">${lockup('rent', 30)}</a><button class="link" id="menuX">Close</button></header><nav>${nav}</nav><a class="btn" href="#setup">Set up your building</a>`;
const openMenu = (o) => {
  menu.classList.toggle('open', o);
  document.body.style.overflow = o ? 'hidden' : '';
  $('main').inert = $('#foot').inert = o;
  (o ? $('#menuX') : $('#menuB'))?.focus();
};
const W = G.wordW;
$('#foot').innerHTML =
  `<div class="wrap go"><h2>Look at your building.</h2><div><a class="btn" href="#setup">Set it up</a><a class="btn q" href="#building">Try the sample</a></div></div>
<div class="wrap cols"><div><p>Who has paid, who owes and which door is empty. For landlords who collect rent by <span class="nb">M-Pesa</span>.</p></div><div><h3>Rent</h3><a href="#home">How it works</a><a href="#building">Building</a><a href="#tenant">Tenant page</a></div><div><h3>Your data</h3><a href="#privacy">Privacy</a><button id="rst">Reset sample</button></div><div><h3>Halisi</h3><a href="${SPACES}">Halisi Spaces</a></div></div>
<svg id="giant" viewBox="0 -78 ${W + 86} 80" role="img" aria-label="Halisi"><path fill="#fff" transform="translate(86 0)" d="${G.word}"/><path fill="#fff" transform="translate(-3.8 -77.4) scale(1.27)" d="${G.posts}"/><path id="gb" fill="#e0603a" d="${G.beacon}" transform="translate(-3.8 -77.4) scale(1.27)"/></svg>
<div class="wrap end"><a href="${VORA}" target="_blank" rel="noopener" id="vora">Halisi Rent is a Vora product</a><span>Early version. The sample names and amounts are made up.</span></div>`;
// routes
const ROUTES = { setup: R.setup, building: R.app, tenant: R.tenant, privacy },
  NAMES = {
    setup: 'Set up your building',
    building: 'Your building',
    tenant: 'Tenant page',
    privacy: 'Privacy',
  };
function privacy(v) {
  v.innerHTML = `<div class="narrow"><h1 style="font-size:clamp(40px,6vw,76px)">Privacy</h1><div class="fields" style="margin-top:30px"><p>Everything you type stays in this browser, on this device. We cannot see your tenants or your money.</p><p>That also means we cannot get it back for you. If you clear this browser or lose the phone, it is gone. Back up from your building page.</p><p>A message leaves your phone only when you press send in WhatsApp.</p><button class="btn m" id="wipe" style="justify-self:start">Delete my data</button><p class="mute">A full policy comes with accounts and online saving.</p></div></div>`;
  const b = $('#wipe');
  b.onclick = () => {
    if (!b.dataset.sure) {
      b.dataset.sure = 1;
      b.textContent = 'Press again to delete everything';
      return;
    }
    reset();
    try {
      sessionStorage.clear();
    } catch {}
    delete b.dataset.sure;
    b.textContent = 'Delete my data';
    toast('Deleted. The sample is back.');
  };
}
let cur = '',
  pos = {},
  B = null;
// The new page is there at once, then fades up. This is a tool, so nobody waits for motion.
function route() {
  const first = !cur;
  show();
  if (!first && !still) (home.hidden ? view : home).animate([{ opacity: 0.25 }, { opacity: 1 }], 200);
}
function show() {
  const h = location.hash.slice(1) || 'home';
  pos[cur] = scrollY;
  const back = route.pop,
    same = cur === h;
  route.pop = false;
  if (menu.classList.contains('open')) openMenu(false);
  view.onclick = view.onchange = null;
  home.hidden = h !== 'home';
  if (h === 'home') {
    view.innerHTML = '';
    document.title = 'Halisi Rent';
    if (!B) {
      B = 1;
      const u = R.tally(),
        say = (n) => ($('#tally').textContent = `${n} of ${u.full} tenants have paid`);
      say(u.paid);
      R.mount($('#hero-block'), { spin: true, pick: R.openDoor, month: true, onPaid: say });
    }
  } else {
    if (B) {
      $('#hero-block').replaceChildren();
      B = null;
    }
    if (ROUTES[h]) ROUTES[h](view);
    else
      view.innerHTML = `<div class="empty"><h1 style="font-size:48px">That page is not here</h1><p style="margin-top:14px">The link may be old or mistyped.</p><a class="btn" href="#home">Go to the start</a></div>`;
    document.title = (NAMES[h] || 'Not found') + ' | Halisi Rent';
    if (cur) view.focus({ preventScroll: true });
  }
  if (!same) scrollTo(0, back ? pos[h] || 0 : 0);
  $$('#bar nav a').forEach((x) =>
    x.toggleAttribute('aria-current', x.hash === '#' + h && x.host === location.host),
  );
  cur = h;
  onScroll();
}
addEventListener('popstate', () => {
  route.pop = true;
});
addEventListener('hashchange', route);
document.addEventListener('click', (e) => {
  const l = e.target.closest('a[href^="#"]');
  if (l) {
    if (l.hash === location.hash) {
      e.preventDefault();
      route();
    } else setTimeout(() => (route.pop = false));
  }
  if (e.target.id === 'menuB') openMenu(true);
  if (e.target.id === 'menuX') openMenu(false);
  if (e.target.id === 'rst') {
    const b = e.target;
    if (!b.dataset.sure) {
      b.dataset.sure = 1;
      b.textContent = 'Press again to clear your building';
      setTimeout(() => {
        delete b.dataset.sure;
        b.textContent = 'Reset sample';
      }, 4000);
      return;
    }
    reset();
    route();
    toast('The sample building is back.');
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('open')) openMenu(false);
});
const cl = (v) => Math.min(1, Math.max(0, v));
let ly = 0;
function onScroll() {
  const y = scrollY,
    H = innerHeight;
  bar.classList.toggle('solid', y > 60);
  bar.classList.toggle('away', y > ly && y > 220 && !menu.classList.contains('open'));
  ly = y;
  const f = $('#giant').getBoundingClientRect();
  if (f.top < H + 60) {
    const p = still ? 1 : cl((H - f.top) / Math.max(1, f.height * 1.05)),
      e = 1 - (1 - p) ** 3;
    $('#gb').setAttribute(
      'transform',
      `translate(-3.8 ${-77.4 - (1 - e) * 70}) rotate(${(1 - e) * 180} ${32 * 1.27} ${32 * 1.27}) scale(1.27)`,
    );
  }
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
// 3D only where the device can take it. Every door is also a plain button.
const slow = navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType || ''),
  gl = () => {
    try {
      const x = document.createElement('canvas').getContext('webgl2');
      x?.getExtension('WEBGL_lose_context')?.loseContext();
      return !!x;
    } catch {
      return false;
    }
  };
if (slow || !gl()) document.documentElement.classList.add('nogl');
route();
// works offline after the first visit
if ('serviceWorker' in navigator && self === top) navigator.serviceWorker.register('sw.js').catch(() => {});
