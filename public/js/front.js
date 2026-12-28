// The front page, about and contact. The building goes up while the page is read.
import { $, $$, calm, toast, wa } from './ui.js';
import { WHATSAPP, VORA } from './config.js';
import { site } from './site-load.js';
const STAGE = [2.7, 3.35, 4.3, 5.15, 6],
  // one house of samples: most have paid, a few have not
  MIX = Array.from({ length: 20 }, (_, i) =>
    i === 7 ? 'owing' : i === 12 ? 'part' : i === 3 ? 'empty' : 'paid',
  );
let S = null,
  off = null;
export const leave = () => {
  off?.();
  off = null;
  S?.dispose?.();
  S = null;
};
const still = (n) =>
  `<picture><source media="(max-aspect-ratio: 9/10)" srcset="img/site-${n}-m.webp"><img src="img/site-${n}.webp" alt="" width="1600" height="1000" ${n ? 'loading="lazy"' : 'fetchpriority="high"'}></picture>`;
export function home() {
  const box = $('#site3d'),
    rise = $('#rise'),
    pans = $$('.pan', rise),
    dots = $$('.lift button', rise),
    tally = $('#tally');
  let at = -1,
    dead = false;
  box.innerHTML = still(0);
  const show = () => {
    const r = rise.getBoundingClientRect(),
      p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))),
      q = p * 4,
      i = Math.min(4, Math.round(q));
    if (i !== at) {
      at = i;
      pans.forEach((e, k) => {
        e.classList.toggle('on', k === i);
        e.inert = k !== i;
      });
      dots.forEach((e, k) => e.setAttribute('aria-current', k === i ? 'step' : 'false'));
      if (!S) box.innerHTML = still(i);
    }
    const k = Math.min(3, Math.floor(q));
    S?.build(STAGE[k] + (STAGE[k + 1] - STAGE[k]) * (q - k));
  };
  dots.forEach(
    (b, i) =>
      (b.onclick = () =>
        scrollTo({
          top: rise.offsetTop + ((rise.offsetHeight - innerHeight) * i) / 4,
          behavior: calm() ? 'auto' : 'smooth',
        })),
  );
  addEventListener('scroll', show, { passive: true });
  addEventListener('resize', show);
  off = () => {
    dead = true;
    removeEventListener('scroll', show);
    removeEventListener('resize', show);
    box.replaceChildren();
  };
  show();
  site(box, {
    doors: MIX,
    at: STAGE[0],
    from: 1.25,
    onDoors: (n, all) => (tally.textContent = all ? `${n} of 19 have paid` : 'The rent is coming in'),
  }).then((x) => {
    if (dead) return x?.dispose();
    S = x;
    show();
  });
  // the receipt comes out of the slot, then the stamp lands
  const slip = $('#slip'),
    io = new IntersectionObserver((e) => e[0].isIntersecting && (slip.classList.add('in'), io.disconnect()), {
      threshold: 0.45,
    });
  io.observe(slip.parentElement);
}
// ---- about: what works is built, what is coming is still behind scaffolding
const DONE = [
    ['Every door in one view', 'White has paid. Red still owes.'],
    ['Receipts', 'Written when you record a payment.'],
    ['Repairs', 'From a tenant’s message to fixed.'],
    ['Agreements', 'Read, signed and kept in one place.'],
  ],
  NEXT = [
    ['Sign in from any phone', 'One building, the same on every device.'],
    ['M-Pesa and SMS', 'Payments and reminders that move by themselves.'],
  ];
export function about(v) {
  v.innerHTML = `<div class="ab"><h1>Built while you watch.</h1><p class="lead">Halisi Rent replaces the rent notebook. We are building it in Nairobi, one floor at a time.</p></div>
<figure class="ab-s"><div id="ab3d"></div><div class="dial"><span>Ground</span><label class="vh" for="up">How far the building is</label><input type="range" id="up" min="0" max="100" value="45"><span>Finished</span></div></figure>
<section class="floors" aria-label="What is ready and what is coming"><div class="tower">${NEXT.map(([t, d]) => `<div class="fl2 soon"><div><h3>${t}</h3><p>${d}</p></div><b>Being built</b></div>`).join('')}${DONE.map(([t, d]) => `<div class="fl2"><div><h3>${t}</h3><p>${d}</p></div><b>Ready</b></div>`).join('')}</div>
<div class="say2"><h2>Three things we keep simple.</h2><dl><div><dt>Your money is yours.</dt><dd>Tenants pay your own paybill, till or bank. We never touch it.</dd></div><div><dt>Tenants install nothing.</dt><dd>They open one page.</dd></div><div><dt>Halisi means genuine.</dt><dd>So we show what works today, and say what does not yet.</dd></div></dl><p><a class="btn m" href="#building">Try the sample</a><a class="btn q" href="#contact">Talk to us</a></p></div></section>`;
  const up = $('#up'),
    val = () => 0.02 + (+up.value / 100) * 6;
  const box = $('#ab3d');
  box.innerHTML = still(1);
  up.oninput = () => (S ? S.build(val()) : (box.innerHTML = still(Math.round(up.value / 25))));
  let dead = false;
  off = () => (dead = true);
  site(box, { doors: MIX, at: val(), from: 0.02, small: true }).then((x) => {
    if (dead) return x?.dispose();
    S = x;
  });
}
// ---- contact: a card on a crane hook. Push it, and it swings like a real one
export function contact(v) {
  v.innerHTML = `<div class="ct"><div><h1>Talk to us.</h1><p class="lead">Ask anything. A person in Nairobi answers.</p><form id="cf" class="fields" novalidate><div class="two"><div><label for="c-n">Your name</label><input id="c-n" autocomplete="name" maxlength="60"></div><div><label for="c-d">How many doors</label><input id="c-d" inputmode="numeric" maxlength="4"></div></div><div><label for="c-m">Message</label><textarea id="c-m" rows="4" maxlength="500"></textarea></div><p id="c-err" role="alert" hidden></p><button class="btn m">Open in WhatsApp</button></form></div>
<div class="hook" aria-label="Phone and WhatsApp"><svg id="rope" aria-hidden="true"><path/></svg><div class="card2" id="card2"><h2>0789 979 124</h2><a class="btn m" href="tel:+${WHATSAPP}">Call</a><a class="btn q" href="${wa('Hello, I have a question about Halisi Rent.')}" target="_blank" rel="noopener">WhatsApp</a><p>Nairobi, Kenya<br><a href="${VORA}" target="_blank" rel="noopener">Made by Vora</a></p></div></div></div>`;
  $('#cf').onsubmit = (e) => {
    e.preventDefault();
    const n = $('#c-n').value.trim(),
      m = $('#c-m').value.trim(),
      d = $('#c-d').value.replace(/\D/g, ''),
      er = $('#c-err'),
      bad = n.length < 2 ? 'Please write your name.' : m.length < 3 ? 'Please write a message.' : '';
    er.textContent = bad;
    er.hidden = !bad;
    if (bad) return $(n.length < 2 ? '#c-n' : '#c-m').focus();
    open(wa(`Hello, this is ${n}.${d ? ` I have ${d} doors.` : ''}\n${m}`), '_blank', 'noopener');
    toast('WhatsApp has your message. Press send there.');
  };
  const card = $('#card2'),
    box = card.parentElement,
    line = $('#rope path');
  let a = calm() ? 0 : 0.2,
    w = 0,
    raf = 0,
    last = 0,
    grab = null;
  const L = () => card.offsetTop + 30,
    draw = () => {
      const l = L(),
        cx = box.clientWidth / 2,
        x = cx + Math.sin(a) * l,
        y = Math.cos(a) * l;
      card.style.transform = `translateX(${(Math.sin(a) * l).toFixed(2)}px) translateY(${(y - l).toFixed(2)}px) rotate(${-a.toFixed(4)}rad)`;
      line.setAttribute('d', `M${cx} 0L${x} ${y - 30}`);
    },
    tick = (now) => {
      if (!card.isConnected) return;
      const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016);
      last = now;
      for (let k = 0; k < 4; k++) {
        const h = dt / 4;
        if (grab != null) {
          w += ((grab - a) * 90 - w * 14) * h;
        } else w += (-(1900 / L()) * Math.sin(a) - 0.42 * w) * h;
        a += w * h;
      }
      draw();
      if (grab != null || Math.abs(a) > 0.0006 || Math.abs(w) > 0.002) raf = requestAnimationFrame(tick);
      else raf = last = 0;
    },
    go = () => raf || (raf = requestAnimationFrame(tick));
  draw();
  if (calm()) return;
  go();
  const to = (e) => {
    const r = box.getBoundingClientRect();
    grab = Math.max(-0.5, Math.min(0.5, Math.atan2(e.clientX - r.left - r.width / 2 - grabX, L())));
  };
  let grabX = 0;
  card.onpointerdown = (e) => {
    if (e.target.closest('a')) return;
    const r = box.getBoundingClientRect();
    grabX = e.clientX - r.left - r.width / 2 - Math.sin(a) * L();
    card.setPointerCapture(e.pointerId);
    to(e);
    go();
  };
  card.onpointermove = (e) => grab != null && to(e);
  card.onpointerup = card.onpointercancel = () => (grab = null);
  off = () => cancelAnimationFrame(raf);
}
