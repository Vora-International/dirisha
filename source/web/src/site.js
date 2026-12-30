// Dirisha website. No libraries, no tracking.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const kes = n => 'KSh ' + Math.round(n).toLocaleString('en-KE');
// Small phones, data saving and slow networks get the flat phone
{ const n = navigator, k = n.connection || {}; document.documentElement.classList.toggle('lite', !!k.saveData || /2g/.test(k.effectiveType || '') || n.deviceMemory <= 2 || n.hardwareConcurrency <= 2); }
document.documentElement.classList.toggle('enter', !('CSSViewTransitionRule' in window));

// Top bar
{
  const nav = $('.nav'), menu = $('.menu'), pill = $('.links i'), links = $$('.links a');
  const here = links.find(a => a.hasAttribute('aria-current'));
  const to = a => { pill.style.width = a ? a.offsetWidth + 'px' : 0; if (a) pill.style.transform = `translateX(${a.offsetLeft}px)`; };
  const rest = () => to(here);
  const place = () => { pill.style.transition = 'none'; rest(); pill.offsetWidth; pill.style.transition = ''; };
  place(); document.fonts?.ready.then(place); addEventListener('resize', place);
  links.forEach(a => a.addEventListener('pointerenter', () => { if (!here && !pill.offsetWidth) { pill.style.transition = 'none'; pill.style.transform = `translateX(${a.offsetLeft}px)`; pill.offsetWidth; pill.style.transition = ''; } to(a); }));
  $('.links').addEventListener('pointerleave', rest);
  const roll = () => nav.classList.toggle('small', scrollY > 40);
  roll(); addEventListener('scroll', roll, { passive: true });
  const open = on => { nav.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); menu.firstChild.textContent = on ? 'Close' : 'Menu'; };
  menu.addEventListener('click', () => open(!nav.classList.contains('open')));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { open(false); menu.focus(); } });
  document.addEventListener('pointerdown', e => { if (!nav.contains(e.target)) open(false); });
  addEventListener('pagehide', () => open(false));
  matchMedia('(min-width: 941px)').addEventListener('change', () => open(false));
}

// Front picture: the name sinks a little behind the roof as you scroll
if ($('.word') && !calm) {
  const w = $('.word'); let t = 0;
  addEventListener('scroll', () => { t ||= requestAnimationFrame(() => { t = 0; w.style.transform = `translateY(${Math.min(scrollY, innerHeight) * .16}px)`; }); }, { passive: true });
}

// The building at night
const seen = (el, fn, at = .35) => { if (!('IntersectionObserver' in window)) return fn(); const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { o.disconnect(); fn(); } }, { threshold: at }); o.observe(el); };
const R = [[9.018, 24.746, 11.016, 17.951], [26.598, 24.746, 10.959, 17.951], [44.064, 24.746, 11.073, 17.951], [61.53, 24.746, 10.959, 17.951], [78.938, 24.746, 11.016, 17.951]];
const box = i => { const c = R[i % 5], r = i / 5 | 0; return [c[0], [24.746, 49.189, 73.732][r], c[2], [17.951, 17.951, 17.14][r]]; };
function window_(i, tag) {
  const [x, y, w, h] = box(i), b = document.createElement(tag), W = w * 1.4, H = h * 1.4, X = x - w * .2, Y = y - h * .2;
  b.className = 'win'; b.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
  b.style.setProperty('--bs', `${1e4 / W}% ${1e4 / H}%`); b.style.setProperty('--bp', `${X / (100 - W) * 100}% ${Y / (100 - H) * 100}%`);
  return b;
}
if ($('#house')) {
  const names = ['Grace Wanjiku', 'Brian Otieno', 'Halima Noor', 'James Kariuki', 'Peter Mutua', 'Faith Chebet', 'Mercy Achieng', 'Daniel Kiprop', 'Amina Yusuf', 'John Mwangi', 'Lucy Njeri', 'Kevin Ouma', 'Ruth Wambui', 'Ali Hassan', 'Esther Moraa'];
  const day = [2, 1, 4, 0, 5, 2, 3, 0, 1, 5, 3, 0, 2, 4, 1];
  const H = names.map((who, i) => ({ id: 'ABC'[i / 5 | 0] + (i % 5 + 1), who, rent: i % 5 === 4 ? 21000 : 18500, day: day[i], paid: !!day[i] }));
  const wins = H.map((h, i) => { const b = window_(i, 'button'); b.type = 'button'; b.addEventListener('click', () => pick(i)); $('#house').append(b); return b; });
  let now = 6, lights = false;
  const draw = () => {
    H.forEach((h, i) => { const b = wins[i]; if (lights) b.classList.toggle('on', h.paid); b.classList.toggle('sel', i === now); b.setAttribute('aria-pressed', i === now); b.setAttribute('aria-label', `Home ${h.id}, ${h.paid ? 'paid' : 'due'}`); });
    const h = H[now], p = H.filter(x => x.paid), s = $('#slip');
    s.classList.toggle('is', h.paid);
    $('#s-home').textContent = 'Home ' + h.id; $('#s-sum').textContent = kes(h.rent); $('#s-who').textContent = h.who;
    const [x, y, w, k] = box(now), W = w * 1.5, K = k * .74, pic = $('#s-pic').style; pic.setProperty('--bs', `${1e4 / W}% ${1e4 / K}%`); pic.setProperty('--bp', `${(x - w * .25) / (100 - W) * 100}% ${(y + k * .16) / (100 - K) * 100}%`);
    const st = $('#s-state'); st.className = h.paid ? 'paid' : ''; st.lastChild.textContent = h.paid ? (h.day ? `Paid ${h.day} January` : 'Paid today') : 'Due 5 January';
    $('#s-go').textContent = h.paid ? 'Undo' : 'Mark as paid';
    $('#n').textContent = `${p.length} of ${H.length}`; $('#sum').textContent = `homes paid, ${kes(p.reduce((a, x) => a + x.rent, 0))}`;
  };
  const pick = i => { now = i; draw(); };
  $('#s-go').addEventListener('click', () => { const h = H[now]; h.paid = !h.paid; if (h.paid && !day[now]) h.day = 0; draw(); });
  draw();
  seen($('.pic'), () => {
    $('.pic').classList.add('dusk');
    const q = H.map((h, i) => [h.day, i]).filter(x => H[x[1]].paid).sort((a, b) => a[0] - b[0]);
    if (calm) { lights = true; return draw(); }
    q.forEach(([, i], k) => setTimeout(() => { if (H[i].paid) wins[i].classList.add('on'); if (k === q.length - 1) { lights = true; draw(); } }, 1500 + k * 130));
  });
}
// Page not found: light all fifteen homes and the morning comes
if ($('#lost')) {
  const n = $('#lost-n'), on = new Set([2]), W = []; let all = [];
  // Only the windows a person can see and tap count. A narrow phone shows nine, a computer ten or more.
  const look = () => {
    const f = $('.lost').getBoundingClientRect();
    all = W.map((b, i) => i).filter(i => { const r = W[i].getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return x > f.left + 12 && x < f.right - 12 && y > f.top && y < f.bottom - 12; });
    W.forEach((b, i) => { b.disabled = !all.includes(i); }); say();
  };
  const say = () => {
    const k = all.filter(i => on.has(i)).length, up = all.length > 0 && k === all.length;
    n.textContent = up ? 'Good morning. Everyone is home.' : `${k} of ${all.length} lit`;
    $('.lost').classList.toggle('dawn', up); document.body.classList.toggle('dark', !up);
    W.forEach((b, i) => { b.classList.toggle('on', on.has(i)); b.setAttribute('aria-pressed', on.has(i)); });
  };
  for (let i = 0; i < 15; i++) {
    const b = window_(i, 'button'); b.type = 'button'; b.setAttribute('aria-label', 'Window ' + 'ABC'[i / 5 | 0] + (i % 5 + 1));
    b.addEventListener('click', () => { on.has(i) ? on.delete(i) : on.add(i); say(); }); W.push(b); $('#lost').append(b);
  }
  look(); addEventListener('resize', look);
}

// One bill: the phone moves on as you scroll. Without room or with motion off, tap a line instead
if ($('.run')) {
  const run = $('.run'), ph = $('.phone'), B = $$('.beat'), n = $('#run-n'); let now = 0, pin = false, raf = 0;
  const count = () => {
    cancelAnimationFrame(raf); if (calm) { n.textContent = '20,576'; return; }
    const t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / 900), e = 1 - (1 - k) ** 3; n.textContent = Math.round(18500 + 2076 * e).toLocaleString('en-KE'); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f);
  };
  const to = i => { if (i === now) return; now = i; ph.dataset.s = i; $('#clock').textContent = ['08:10', '08:11', '08:20', '08:24'][i]; B.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); if (i === 1) count(); };
  const go = () => { if (!pin) return; const r = run.getBoundingClientRect(), k = -r.top / (r.height - innerHeight); to(Math.max(0, Math.min(3, Math.floor(k * 4)))); };
  const fit = () => { pin = !calm && innerHeight >= 600; run.classList.toggle('pin', pin); go(); };
  B.forEach((b, i) => b.addEventListener('click', () => { if (pin) scrollTo({ top: run.offsetTop + (i + .5) / 4 * (run.offsetHeight - innerHeight), behavior: 'smooth' }); else to(i); }));
  fit(); addEventListener('resize', fit); addEventListener('scroll', go, { passive: true });
}

// Rental tax
if ($('#tax')) {
  const f = $('#tax'), r = $('#rent'), t = $('#amt'), res = $('.res', f), lo = +r.min, hi = +r.max;
  const group = n => n ? n.toLocaleString('en-KE') : '';
  const run = m => {
    const y = m * 12; r.style.setProperty('--p', (r.value - lo) / (hi - lo) * 100 + '%'); r.setAttribute('aria-valuetext', kes(+r.value) + ' a month');
    const out = !m ? 'Type the rent you collect in a month.' : y <= 288000 ? 'Up to KSh 288,000 a year, this monthly tax does not apply.' : y > 15e6 ? 'Above KSh 15 million a year, rent goes into your yearly tax return.' : '';
    res.toggleAttribute('data-out', !!out);
    $('#t1').firstChild.textContent = out ? '' : 'KRA, 7.5%'; $('#t1 b').textContent = out || kes(m * .075); $('#t2 b').textContent = kes(m * .925);
  };
  r.addEventListener('input', () => { t.value = group(+r.value); run(+r.value); });
  t.addEventListener('input', () => {
    // Keep the typing place while the commas move
    const right = t.value.slice(t.selectionEnd).replace(/\D/g, '').length, m = +t.value.replace(/\D/g, '').slice(0, 9);
    t.value = group(m); let p = t.value.length, k = right; while (p > 0 && k > 0) if (/\d/.test(t.value[--p])) k--;
    t.setSelectionRange(p, p); r.value = Math.min(hi, Math.max(lo, m)); run(m);
  });
  let fresh = false;
  t.addEventListener('focus', () => { fresh = true; t.select(); });
  t.addEventListener('mouseup', e => { if (fresh) { e.preventDefault(); t.select(); } fresh = false; });
  t.addEventListener('keydown', e => { const d = { ArrowUp: 500, ArrowDown: -500 }[e.key]; if (e.key === 'Enter') t.blur(); if (d) { e.preventDefault(); const m = Math.max(0, +t.value.replace(/\D/g, '') + d); t.value = group(m); r.value = Math.min(hi, Math.max(lo, m)); run(m); } });
  f.addEventListener('submit', e => e.preventDefault()); r.value = 153000; t.value = group(153000); run(153000);
}

// Contact: says what is missing under the box itself, then sends. If sending fails, nothing typed is lost and WhatsApp is one tap away
if ($('#talk')) {
  const f = $('#talk'), E = f.elements, K = ['name', 'phone', 'where', 'homes', 'yes'], b = $('[type=submit]', f), w = $('span', b), bad = $('#failed'); let busy = false;
  const why = k => {
    const v = E[k].value.trim(), d = v.replace(/\D/g, '').length;
    if (k === 'yes') return E.yes.checked ? '' : 'Please tick this so that we can answer you.';
    if (k === 'name') return v ? '' : 'Please add your name.';
    if (k === 'phone') return !v ? 'Please add your number so that we can answer.' : /^\+?[\d\s().-]+$/.test(v) && d >= 9 && d <= 15 ? '' : 'Please check the number, such as 0712 345 678.';
    if (k === 'where') return v ? '' : 'Please add the area your building is in.';
    return +v > 0 && +v <= 5000 && Number.isInteger(+v) ? '' : v || E.homes.validity.badInput ? 'Please write a whole number, such as 15.' : 'Please add how many homes it has.';
  };
  const tell = k => { const t = why(k); $('#e-' + k).textContent = t; E[k].setAttribute('aria-invalid', !!t); return t; };
  K.forEach(k => {
    E[k].addEventListener(k === 'yes' ? 'change' : 'blur', () => { if (k === 'yes' || E[k].value.trim() || E[k].validity.badInput) tell(k); });
    E[k].addEventListener('input', () => { if (E[k].getAttribute('aria-invalid') === 'true') tell(k); });
  });
  const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : Math.max(0, ms)));
  // The pictures for the thank you page are fetched while the person types
  f.addEventListener('input', () => { for (const p of ['night', 'lit']) new Image().src = `/img/${p}.webp`; }, { once: true });
  const thank = d => {
    const ok = $('#done'), W = R.concat(R, R).map((_, i) => window_(i, 'i'));
    $('h2', ok).textContent = `Thank you, ${d.name.split(/\s+/)[0].slice(0, 18)}.`;
    $('p', ok).textContent = `We have your message about ${+d.homes === 1 ? 'your home' : d.homes + ' homes'} in ${d.where}. We will write to you on ${d.phone}.`;
    const show = () => { $('.talk').hidden = true; ok.hidden = false; $('#lit').append(...W); document.body.classList.add('dark'); document.title = 'Sent | Dirisha'; scrollTo({ top: 0, behavior: 'instant' }); ok.focus({ preventScroll: true }); };
    if (document.startViewTransition && !calm) document.startViewTransition(show); else show();
    // One home after another, from the middle outwards
    [7, 6, 8, 2, 12, 1, 3, 11, 13, 5, 9, 0, 4, 10, 14].forEach((i, k) => setTimeout(() => W[i].classList.add('on'), calm ? 0 : 900 + k * 140));
  };
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return;
    const miss = K.filter(tell)[0]; if (miss) return E[miss].focus();
    const d = Object.fromEntries(['name', 'phone', 'where', 'homes', 'website'].map(k => [k, E[k].value.trim()]));
    busy = true; bad.hidden = true; b.setAttribute('aria-busy', 'true'); b.classList.add('go2'); w.textContent = 'Sending'; const from = performance.now();
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000); let sent = false, off = false;
    try { const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d), signal: stop.signal }); off = r.status === 503; sent = r.ok && (await r.json()).sent === true; } catch {}
    clearTimeout(t); await wait(900 - (performance.now() - from));
    if (sent) { b.classList.add('ok'); w.textContent = 'Sent'; await wait(800); }
    busy = false; b.removeAttribute('aria-busy'); b.classList.remove('go2', 'ok'); w.textContent = 'Send';
    if (sent) return thank(d);
    $('span', bad).textContent = navigator.onLine === false ? 'You are offline. What you typed is still here, so press Send when you are back, or use WhatsApp:' : off ? 'Your message is written. One tap sends it:' : 'It did not go through from here. Your message is written and ready:';
    $('#send').href = 'https://wa.me/254789979124?text=' + encodeURIComponent(`Hello, my name is ${d.name}. I would like early access to Dirisha. My building is in ${d.where} and has ${d.homes} home${+d.homes === 1 ? '' : 's'}. My number is ${d.phone}.`); bad.hidden = false; $('#send').focus({ preventScroll: true }); bad.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  });
}

// A link in an advert or a post can open the front page with the words it promised: /?for=receipts, /?for=caretakers
if ($('[data-lead]')) {
  const t = { receipts: ['A receipt for every rent paid.', 'Mark the rent as paid and send the receipt on WhatsApp. You keep the copy.'], caretakers: ['Know which homes have paid.', 'Every home in one list on your phone. You and the landlord see the same month.'] }[new URLSearchParams(location.search).get('for')];
  if (Array.isArray(t)) { $('[data-lead] h1').textContent = t[0]; $('[data-lead] p').textContent = t[1]; }
}

// The next page starts loading when a finger or a mouse reaches its link
if (!navigator.connection?.saveData) {
  const got = new Set([location.pathname]);
  const get = e => { const a = e.target.closest?.('a[href]'); if (!a || a.origin !== location.origin || a.target || got.has(a.pathname)) return; got.add(a.pathname); const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href.split('#')[0]; document.head.append(l); };
  document.addEventListener('pointerover', get, { passive: true }); document.addEventListener('touchstart', get, { passive: true }); document.addEventListener('focusin', get);
}

// Cookie choice, kept only on this device
{
  const box = $('.ck'), K = 'dirisha-cookies'; let v = null; try { v = localStorage.getItem(K); } catch {}
  const show = () => { box.hidden = false; box.offsetWidth; box.classList.remove('away'); };
  const say = () => $$('[data-ck-now]').forEach(e => { e.textContent = v === 'all' ? 'You allowed visit counts.' : v === 'need' ? 'You chose only what is needed.' : 'You have not chosen yet.'; });
  say(); if (!v) setTimeout(show, calm ? 0 : 1800);
  $$('button', box).forEach(b => b.addEventListener('click', () => { v = b.value; try { localStorage.setItem(K, v); } catch {} box.classList.add('away'); setTimeout(() => { box.hidden = true; }, calm ? 0 : 600); say(); }));
  $$('[data-ck]').forEach(b => b.addEventListener('click', () => { show(); $('button', box).focus(); }));
}

// Contents list on the legal pages
if ($('.toc') && 'IntersectionObserver' in window) {
  const a = $$('.toc a'), h = a.map(x => $(x.getAttribute('href')));
  const mark = () => { let k = 0; h.forEach((e, i) => { if (e.getBoundingClientRect().top < 180) k = i; }); a.forEach((x, i) => x.classList.toggle('now', i === k)); };
  mark(); addEventListener('scroll', mark, { passive: true });
}

// Sections come up softly once
if (!calm) $$('.show').forEach(e => { if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('wait'); seen(e, () => e.classList.remove('wait'), .12); } });

// Without internet, the visitor sees our own page instead of the browser's. It comes back by itself
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1')) addEventListener('load', () => setTimeout(() => { if (!(navigator.connection || {}).saveData) navigator.serviceWorker.register('/sw.js').catch(() => {}); }, 4000));
if ($('.quiet')) { const again = () => location.reload(); addEventListener('online', again); $('.quiet .btn').addEventListener('click', e => { if (location.pathname !== '/offline' && location.pathname !== '/500') { e.preventDefault(); again(); } }); }
