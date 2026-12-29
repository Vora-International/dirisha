// Pages, the header and the footer.
import { reset } from './store.js';
import { $, toast } from './ui.js';
import * as F from './front.js';
import { app } from './landlord.js';
import { tenant } from './tenant.js';
import { setup } from './setup.js';
const home = $('#home'),
  view = $('#view'),
  bar = $('#bar');
const menu = bar.innerHTML;
bar.onclick = (e) => e.target.closest('.tabs') && view.onclick?.(e);
// routes
const ROUTES = {
    setup,
    building: app,
    tenant,
    about: F.about,
    admin: (v) => import('./admin.js').then((m) => location.hash === '#admin' && m.admin(v)),
    privacy,
  },
  NAMES = {
    setup: 'New building',
    building: 'Your building',
    tenant: 'Your home',
    about: 'About',
    admin: 'Admin',
    privacy: 'Privacy',
  },
  // plain addresses, so a page can be sent to someone
  PLAIN = {
    '/landlord': 'building',
    '/tenant': 'tenant',
    '/about': 'about',
    '/contact': 'about',
    '/admin': 'admin',
  };
if (PLAIN[location.pathname])
  history.replaceState(null, '', '/' + location.search + (location.hash || '#' + PLAIN[location.pathname]));
function privacy(v) {
  v.innerHTML = `<div class="col"><h1>Your data stays with you.</h1><p>Everything you type is kept in this browser, on this device. We cannot see your tenants or your money.</p><p>We also cannot get it back for you. If you clear this browser or lose the phone, it is gone, so keep a backup. You will find it in the app, under More.</p><p>A message leaves your phone only when you press send in WhatsApp.</p><div class="talk"><button type="button" class="text" id="wipe">Delete my data</button></div></div>`;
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
function route() {
  const h = location.hash.slice(1) || 'home',
    back = route.pop,
    same = cur === h;
  if (cur) pos[cur] = scrollY;
  route.pop = false;
  view.onclick = view.onchange = null;
  bar.innerHTML = menu;
  home.hidden = h !== 'home';
  if (h === 'home') {
    view.innerHTML = '';
    document.title = 'Halisi Rent | Rent, without the chasing';
  } else {
    if (ROUTES[h]) ROUTES[h](view);
    else
      view.innerHTML = `<div class="col"><h1>That page is not here.</h1><p>The link may be old or mistyped.</p><a class="btn" href="#home">Go to the start</a></div>`;
    document.title = (NAMES[h] || 'Not found') + ' | Halisi Rent';
    if (cur) view.focus({ preventScroll: true });
  }
  document.body.dataset.at = h;
  if (!same) scrollTo(0, back ? pos[h] || 0 : 0);
  cur = h;
}
addEventListener('popstate', () => {
  route.pop = true;
});
addEventListener('hashchange', route);
document.addEventListener('click', (e) => {
  const l = e.target.closest('a[href^="#"]');
  if (!l) return;
  if (l.hash === location.hash) {
    e.preventDefault();
    route();
    scrollTo(0, 0);
  } else setTimeout(() => (route.pop = false));
});
F.home();
route();
// works offline after the first visit
if ('serviceWorker' in navigator && self === top) navigator.serviceWorker.register('sw.js').catch(() => {});
