import { reset } from './store.js';
import { $, $$, stacked, toast, wa } from './ui.js';
import { VORA, SPACES, WHATSAPP } from './config.js';
import { nav } from './nav.js';
import { letters } from './letters.js';
import * as R from './pages.js';
import * as F from './front.js';
const still = matchMedia('(prefers-reduced-motion:reduce)').matches,
  home = $('#home'),
  view = $('#view'),
  bar = $('#bar'),
  menu = $('#menu'),
  talk = wa('Hello, I have a question about Halisi Rent.');
const { open: openMenu, isOpen } = nav({
  bar,
  menu,
  talk,
  links: [
    ['Landlords', '#building'],
    ['Tenants', '#tenant'],
    ['About', '#about'],
    ['Contact', '#contact'],
  ],
  action: ['Add your building', '#setup'],
  tiles: [
    ['For landlords', 'Rent, repairs, agreements', '#building', 'img/key-a-m.webp'],
    ['For tenants', 'Balance and receipts', '#tenant', 'img/key-b-m.webp'],
  ],
});
$('#foot').innerHTML =
  `<div class="wrap f-top"><div class="f-go"><h2>Rent day, without the notebook.</h2><a class="btn m" href="#setup">Add your building</a></div>
<nav aria-label="Footer"><div><a href="#building">Landlords</a><a href="#tenant">Tenants</a><a href="#about">About</a><a href="#contact">Contact</a></div><div><a href="${SPACES}">Halisi Spaces</a><a href="#privacy">Privacy</a><a href="${talk}" target="_blank" rel="noopener">WhatsApp</a><a href="tel:+${WHATSAPP}">0789 979 124</a></div></nav></div>
<div class="wrap" id="word"></div>
<div class="wrap end"><a href="${VORA}" target="_blank" rel="noopener" id="vora">Made by Vora</a><button id="rst">Reset sample</button><small>Early version. Sample tenants and amounts are made up. <a href="https://www.met.no/en" target="_blank" rel="noopener">Weather: MET Norway, CC BY 4.0</a></small></div>`;
letters($('#word'));
// routes
const ROUTES = {
    setup: R.setup,
    building: R.app,
    tenant: R.tenant,
    about: F.about,
    contact: F.contact,
    admin: (v) => import('./admin.js').then((m) => location.hash === '#admin' && m.admin(v)),
    privacy,
  },
  NAMES = {
    setup: 'Add your building',
    building: 'Your building',
    tenant: 'Your home',
    about: 'About',
    contact: 'Contact',
    admin: 'Admin',
    privacy: 'Privacy',
  },
  // plain addresses, so a page can be sent to someone
  PLAIN = {
    '/landlord': 'building',
    '/tenant': 'tenant',
    '/about': 'about',
    '/contact': 'contact',
    '/admin': 'admin',
  };
if (PLAIN[location.pathname])
  history.replaceState(null, '', '/' + location.search + (location.hash || '#' + PLAIN[location.pathname]));
function privacy(v) {
  v.innerHTML = `<div class="narrow"><h1>Privacy</h1><div class="fields"><p>Everything you type stays in this browser, on this device. We cannot see your tenants or your money.</p><p>That also means we cannot get it back for you. If you clear this browser or lose the phone, it is gone. Back up from your building page.</p><p>A message leaves your phone only when you press send in WhatsApp.</p><button class="btn m" id="wipe" style="justify-self:start">Delete my data</button><p class="mute">A full policy comes with accounts and online saving.</p></div></div>`;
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
  pos = {};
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
  if (isOpen()) openMenu(false, false);
  view.onclick = view.onchange = null;
  F.leave();
  home.hidden = h !== 'home';
  if (h === 'home') {
    view.innerHTML = '';
    document.title = 'Halisi Rent | Know who has paid';
    F.home();
  } else {
    if (ROUTES[h]) ROUTES[h](view);
    else
      view.innerHTML = `<div class="empty"><h1>That page is not here</h1><p>The link may be old or mistyped.</p><a class="btn" href="#home">Go to the start</a></div>`;
    document.title = (NAMES[h] || 'Not found') + ' | Halisi Rent';
    if (cur) view.focus({ preventScroll: true });
  }
  document.body.dataset.at = h;
  if (!same) scrollTo(0, back ? pos[h] || 0 : 0);
  $$('#menu nav a, #bar nav a').forEach((x) =>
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
let ly = 0;
function onScroll() {
  const y = scrollY;
  bar.classList.toggle('solid', y > 20);
  bar.classList.toggle('away', y > ly && y > 220 && !isOpen());
  ly = y;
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
