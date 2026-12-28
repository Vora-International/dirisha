// The front page, about and contact.
// The front page is the product: a month of rent. Drag the days and the doors fill.
import { $, $$, calm, toast, wa } from './ui.js';
import { units, ksh, monthNow, monthName, owed, status, iso } from './store.js';
import { tile, legend, count, full, WORD } from './tiles.js';
import { receipt } from './paper.js';
import { signer } from './desk.js';
import { WHATSAPP, VORA } from './config.js';
const DUE = 5,
  // the day each door pays. The order is spread over the building, like a real month
  DAYS = {
    A1: 1,
    C2: 1,
    B7: 2,
    A4: 2,
    C8: 2,
    B1: 3,
    A7: 3,
    C5: 3,
    B4: 4,
    A2: 4,
    C1: 4,
    B8: 5,
    A5: 5,
    C3: 5,
    B2: 6,
    A8: 8,
    C6: 9,
    B6: 12,
    A3: 15,
    B5: 6,
  };
let stop = null;
export const leave = () => {
  stop?.();
  stop = null;
};
const plain = (n) => Math.round(n).toLocaleString('en-KE');
export function home() {
  const m = monthNow(),
    end = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(),
    base = units(3, 8),
    billed = base.reduce((a, u) => a + (u.tenant ? u.rent : 0), 0),
    mine = {}, // doors the visitor pressed
    box = $('#month'),
    day = $('#day'),
    say = $('#dayname'),
    got = $('#sofar');
  let raf = 0,
    now = 1;
  const at = (u, d) => {
    if (!u.tenant) return { ...u };
    const full_ = u.id === 'B5' ? 8000 : u.rent;
    return { ...u, paid: mine[u.id] ?? (DAYS[u.id] && d >= DAYS[u.id] ? full_ : 0) };
  };
  $('#grid').innerHTML = `<div class="grid" style="--per:8">${[2, 1, 0]
    .map(
      (f) =>
        `<div class="fl">${base.map((u, i) => (Math.floor(i / 8) === f ? tile(at(u, 1), i, u.tenant ? 'wait' : 'empty', 0) : '')).join('')}</div>`,
    )
    .join('')}</div>`;
  $('#legend').innerHTML = legend();
  day.max = end;
  const els = $$('#grid .t').sort((a, b) => a.dataset.u - b.dataset.u);
  const show = (d) => {
    now = d;
    let sum = 0;
    base.forEach((u, i) => {
      const x = at(u, d),
        s = x.tenant && owed(x) && !x.paid && d <= DUE ? 'wait' : status(x);
      sum += x.paid;
      els[i].className = 't ' + s;
      els[i].style.setProperty('--f', full(x));
      els[i].setAttribute('aria-label', `${x.id}, ${x.tenant || 'empty'}${x.tenant ? ', ' + WORD[s] : ''}`);
    });
    day.value = d;
    day.style.setProperty('--p', (d - 1) / (end - 1));
    say.textContent = `${d} ${monthName(m)}`;
    day.setAttribute('aria-valuetext', `${say.textContent}, ${ksh(sum)} collected`);
    count(got, sum, plain, calm());
  };
  $('#ofall').textContent = `of ${ksh(billed)}`;
  const halt = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  day.oninput = () => {
    halt();
    show(+day.value);
  };
  // press a door: it pays, press again and it does not
  $('#grid').onclick = (e) => {
    const b = e.target.closest('.t');
    if (!b) return;
    const u = base[b.dataset.u];
    if (!u.tenant) return toast(`${u.id} is empty. In your building, a tap adds a tenant.`);
    if (raf) {
      halt();
      show(end);
    }
    const x = at(u, now);
    mine[u.id] = owed(x) ? u.rent : 0;
    show(now);
  };
  if (calm()) show(end);
  else {
    show(1);
    // the month plays once, when it can be seen
    const io = new IntersectionObserver(
      (e) => {
        if (!e[0].isIntersecting) return;
        io.disconnect();
        const t0 = performance.now() + 500;
        const go = (t) => {
          const p = Math.max(0, Math.min(1, (t - t0) / 4200)),
            d = 1 + Math.round((end - 1) * (1 - (1 - p) ** 1.7));
          if (d !== now) show(d);
          raf = p < 1 ? requestAnimationFrame(go) : 0;
        };
        raf = requestAnimationFrame(go);
      },
      { threshold: 0.2 },
    );
    io.observe(box);
    stop = () => {
      halt();
      io.disconnect();
    };
  }
  // write it down, get the receipt
  let n = 22;
  $('#try').onsubmit = (e) => {
    e.preventDefault();
    const a = Number($('#ta').value.replace(/[^\d]/g, '')) || 0,
      er = $('#t-err');
    er.hidden = a > 0 && a <= 18000;
    er.textContent = a > 18000 ? 'This rent is 18,000. Try that or less.' : 'Please type an amount.';
    if (!er.hidden) return $('#ta').focus();
    const o = $('#out');
    o.innerHTML = receipt({
      id: 'R' + String(n++).padStart(4, '0'),
      unit: 'A6',
      who: 'D.M.',
      amt: a,
      at: iso(),
      how: $('#try [name=th]:checked').value,
      ref: '',
      left: 18000 - a,
    });
    o.classList.remove('in');
    void o.offsetWidth;
    o.classList.add('in');
  };
  // sign on the line
  const pad = signer($('#signit'));
  $('#signit .link').onclick = () => pad.acts.clear();
  // a repair moves on
  const W = ['Reported by the tenant', 'Being fixed', 'Fixed. The tenant sees it too.'];
  let k = 0;
  $('#fixit').onclick = () => {
    k = (k + 1) % 3;
    $('#fixit').dataset.k = k;
    $('#fixit .now').textContent = W[k];
  };
}
export function about(v) {
  const list = [
    ['Every door on one page', 'Black has paid. Orange still owes. You know in one look.'],
    ['Payments and receipts', 'Record it once. The receipt and the balance do themselves.'],
    ['Reminders', 'WhatsApp opens with the name, the amount and the door filled in.'],
    ['Agreements', 'Written, signed on the phone and kept for both of you.'],
    ['Repairs', 'From the tenant’s message to fixed, in plain sight.'],
    ['Your records', 'Every payment opens in Excel. Back up your building any time.'],
  ];
  v.innerHTML = `<div class="about"><h1>Halisi means genuine.</h1><p class="lead">Halisi Rent is the app that runs your building. Your tenants keep paying to your own paybill, till or bank. You stop chasing, and start knowing.</p><section class="ab-p"><h2>What it does</h2><ul>${list.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul></section><p class="ab-go"><a class="btn m" href="#building">Try the sample</a><a class="btn q" href="#contact">Talk to us</a></p></div>`;
}
export function contact(v) {
  v.innerHTML = `<div class="contact"><div><h1>Talk to us.</h1><p class="lead">Ask anything. A person in Nairobi answers.</p><p class="tel"><a href="tel:+${WHATSAPP}">0789 979 124</a></p><p><a class="link" href="${wa('Hello, I have a question about Halisi Rent.')}" target="_blank" rel="noopener">WhatsApp</a></p><p class="mute">Nairobi, Kenya. <a href="${VORA}" target="_blank" rel="noopener">Made by Vora</a></p></div><form id="cf" class="fields" novalidate><div><label for="c-n">Your name</label><input id="c-n" autocomplete="name" maxlength="60"></div><div><label for="c-d">How many doors, if you know</label><input id="c-d" inputmode="numeric" maxlength="4"></div><div><label for="c-m">Message</label><textarea id="c-m" rows="5" maxlength="500"></textarea></div><p id="c-err" role="alert" hidden></p><button class="btn m">Open in WhatsApp</button></form></div>`;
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
}
