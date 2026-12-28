// What the portals share: icons, sheets that slide up, reading and signing a paper.
import { $, $$, esc, toast } from './ui.js';
import { state, change, iso } from './store.js';
import { page, pdf, codeOf, give, nice, receipt, receiptPdf } from './paper.js';
export const I = (d) =>
  `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const A = {
  home: 'M4 11.5 12 5l8 6.500V20h-5.500v-5h-5v5H4z',
  units: 'M7 20V4h10v16M4 20h16M14 12.500v.01',
  money: 'M4 7h16v11H4zM12 15a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  repairs:
    'M14.500 6.500a4 4 0 0 1 5-3l-2.500 2.500.8 2.200 2.200.8 2.500-2.500M14.500 6.500 5 16a2.100 2.100 0 0 0 3 3l9.500-9.500',
  papers: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
  messages: 'M4 5h16v11H9l-5 4z',
  people:
    'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.500 2.500-6 6-6s6 2.500 6 6M16 11a3 3 0 1 0-1-5.800M17 14.200c2.400.5 4 2.700 4 5.800',
  settings:
    'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  rent: 'M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z',
  chat: 'M4 5h16v11H9l-5 4z',
  back: 'm15 5-7 7 7 7',
  go: 'm9 5 7 7-7 7',
  x: 'M6 6l12 12M18 6 6 18',
  up: 'M12 16V5M7.500 9.500 12 5l4.500 4.500M5 19h14',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  copy: 'M9 9h11v11H9zM15 9V4H4v11h5',
};
// the frame of every portal: tabs at the side, or under the thumb on a phone
export const shell = ({ name, title, note, tabs, tab, body, tools = '' }) =>
  `<nav class="tabs" aria-label="${esc(name)}">${tabs.map(([k, n, d, dot]) => `<button type="button" data-t="${k}" ${k === tab ? 'aria-current="page"' : ''}>${I(d)}<span>${n}</span>${dot ? '<em aria-label="Something new"></em>' : ''}</button>`).join('')}</nav><div class="page"><header class="top"><div><h1>${title}</h1>${note ? `<p class="mute">${note}</p>` : ''}</div>${tools}</header>${body}</div>`;
// a sheet: slides up on a phone, sits in the middle on a computer
export function sheet(html, acts = {}, cls = '') {
  const from = document.activeElement,
    d = document.createElement('dialog');
  d.className = 'deal ' + cls;
  d.setAttribute('aria-labelledby', 'dh');
  d.innerHTML = `<button type="button" class="close" data-x aria-label="Close">${I(A.x)}</button>${html}`;
  document.body.append(d);
  d.showModal();
  d.onclick = (e) => {
    const b = e.target.closest('button'),
      x = b?.dataset;
    if (e.target === d || (x && 'x' in x)) return d.close();
    if (x?.act && acts[x.act](b, d) !== false && !('stay' in x)) d.close();
  };
  d.onclose = () => {
    d.remove();
    if (from?.isConnected) from.focus({ preventScroll: true });
  };
  return d;
}
export const showReceipt = (p) =>
  sheet(
    `<h2 id="dh" class="vh">Receipt ${esc(p.id || '')}</h2>${receipt(p)}<div class="acts"><button type="button" class="btn m" data-act="pdf" data-stay>Download the PDF</button><button type="button" class="btn q" data-act="say" data-stay>Send on WhatsApp</button></div>`,
    {
      pdf: () => give(receiptPdf(p), `Receipt ${p.id} ${p.unit}.pdf`),
      say() {
        const u = state().units.find((x) => x.id === p.unit);
        open(
          `https://wa.me/${phone(u?.phone)}?text=${encodeURIComponent(`Received KSh ${p.amt.toLocaleString('en-KE')} for ${p.unit}, ${state().building}, on ${nice(p.at)}. Receipt ${p.id}. Thank you.`)}`,
          '_blank',
          'noopener',
        );
      },
    },
    'thin',
  );
// 0712 345 678 becomes 254712345678. Anything else is left out, and WhatsApp asks who to send it to.
export const phone = (v) => {
  const d = String(v || '').replace(/\D/g, '');
  return /^0[17]\d{8}$/.test(d) ? '254' + d.slice(1) : /^254[17]\d{8}$/.test(d) ? d : '';
};
// ---- the box to sign in: draw with a finger, or upload a picture
export const signBox = (name, label, ok) =>
  `<h4>Sign here</h4><div><label for="s-name">Full name</label><input id="s-name" autocomplete="name" maxlength="80" value="${esc(name)}"></div><div class="dt"><span>Date</span><b>${nice(iso())}</b></div><div><div class="how2" role="tablist" aria-label="How to sign"><button type="button" role="tab" aria-selected="true" data-act="draw" data-stay>Draw</button><button type="button" role="tab" aria-selected="false" data-act="load" data-stay>Upload</button></div><div class="pad"><canvas aria-label="Sign in this box" tabindex="0"></canvas><span class="ph3">Sign here with your finger or mouse</span><label class="up" hidden>${I(A.up)}<b>Choose a picture of your signature</b><span>PNG or JPG, on white paper</span><input type="file" accept="image/png,image/jpeg" id="s-up"></label><button type="button" class="link" data-act="clear" data-stay hidden>Clear</button></div></div><label class="check" for="s-ok"><input type="checkbox" id="s-ok">${ok}</label><p id="s-err" role="alert" hidden></p><button class="btn m">${label}</button>`;
export function signer(d) {
  const c = $('canvas', d);
  let drawn = 0,
    last = null,
    up = 0;
  const k = Math.min(devicePixelRatio, 2),
    g = c.getContext('2d');
  c.width = c.clientWidth * k;
  c.height = c.clientHeight * k;
  g.scale(k, k);
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#14121a';
  const mark = () => {
      $('.ph3', d).hidden = drawn > 0 || up;
      $('.pad .up', d).hidden = drawn > 0 || !up;
      $('.pad .link', d).hidden = !drawn;
      $('.pad', d).classList.toggle('ok', drawn > 40);
    },
    clear = () => {
      g.clearRect(0, 0, c.clientWidth, c.clientHeight);
      drawn = 0;
      mark();
    },
    mode = (n) => {
      up = n;
      $$('.how2 button', d).forEach((b, i) => b.setAttribute('aria-selected', i === n));
      clear();
    };
  c.onpointerdown = (e) => {
    if (up) return;
    c.setPointerCapture(e.pointerId);
    last = [e.offsetX, e.offsetY];
  };
  c.onpointermove = (e) => {
    if (!last) return;
    const q = [e.offsetX, e.offsetY],
      l = Math.hypot(q[0] - last[0], q[1] - last[1]);
    g.lineWidth = Math.max(1.4, 3.4 - l * 0.08);
    g.beginPath();
    g.moveTo(...last);
    g.lineTo(...q);
    g.stroke();
    drawn += l;
    if (drawn < 60) mark();
    last = q;
  };
  c.onpointerup = c.onpointercancel = () => (last = null);
  $('#s-up', d).onchange = (e) => {
    const i = new Image(),
      f = e.target.files[0];
    if (!f) return;
    i.onload = () => {
      const w = c.clientWidth,
        h = c.clientHeight,
        z = Math.min((w * 0.8) / i.width, (h * 0.8) / i.height);
      g.clearRect(0, 0, w, h);
      g.drawImage(i, (w - i.width * z) / 2, (h - i.height * z) / 2, i.width * z, i.height * z);
      drawn = 999;
      mark();
      URL.revokeObjectURL(i.src);
    };
    i.onerror = () => toast('That is not a photo we can open.');
    i.src = URL.createObjectURL(f);
  };
  return {
    acts: { clear, draw: () => mode(0), load: () => mode(1) },
    // gives back the name and the picture, or shows what is missing
    done() {
      const name = $('#s-name', d).value.trim(),
        er = $('#s-err', d),
        t =
          name.length < 2
            ? 'Please write your full name.'
            : drawn < 40
              ? 'Please sign in the box.'
              : !$('#s-ok', d).checked
                ? 'Please tick that you have read it.'
                : '';
      er.textContent = t;
      er.hidden = !t;
      return t ? null : { name, img: c.toDataURL('image/png') };
    },
  };
}
// read a paper. as: 'tenant' can sign it, 'landlord' can take it back
export function read(id, as, after) {
  const a = state().papers.find((x) => x.id === id);
  if (!a) return;
  let s;
  const foot = a.sign
      ? `<div class="acts foot"><button type="button" class="btn m" data-act="pdf" data-stay>Download the PDF</button><button type="button" class="btn q" data-act="print" data-stay>Print</button></div>`
      : as === 'tenant'
        ? `<form class="fields sg" novalidate>${signBox(a.body.tenant, 'Sign', 'I have read it all and I agree')}<button type="button" class="btn q" data-act="pdf" data-stay>Download to read first</button></form><button type="button" class="jump" data-act="jump" data-stay>Go to the signature</button>`
        : `<div class="acts foot"><p class="lead">Waiting for ${esc(a.body.tenant)} to sign on the tenant page.</p><button type="button" class="btn m" data-act="pdf" data-stay>Download the PDF</button><button type="button" class="btn q" data-act="drop">Take it back</button></div>`,
    d = sheet(
      `<h2 id="dh" class="vh">${esc(a.name)}</h2><i class="rp" aria-hidden="true"></i>${page(a)}${foot}`,
      {
        print: () => print(),
        async pdf() {
          give(await pdf(a), `${a.name} ${a.unit}${a.sign ? ' signed' : ''}.pdf`);
        },
        clear: () => s.acts.clear(),
        draw: () => s.acts.draw(),
        load: () => s.acts.load(),
        jump: () => $('.sg', d).scrollIntoView({ behavior: 'smooth', block: 'start' }),
        drop() {
          change((x) => (x.papers = x.papers.filter((y) => y.id !== id)));
          toast('Taken back.');
          after?.();
        },
      },
      'long',
    );
  const jump = $('.jump', d);
  d.addEventListener(
    'scroll',
    () => {
      $('.rp', d).style.scale =
        `${Math.min(1, d.scrollTop / Math.max(1, d.scrollHeight - d.clientHeight))} 1`;
      jump?.classList.toggle('off', $('.sg', d).getBoundingClientRect().top < innerHeight * 0.8);
    },
    { passive: true },
  );
  const f = $('form', d);
  if (!f) return;
  s = signer(d);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const m = s.done();
    if (!m) return;
    const code = await codeOf(a);
    change((x) => {
      const y = x.papers.find((z) => z.id === id),
        u = x.units.find((z) => z.id === y.unit);
      y.sign = { ...m, at: iso(), code };
      // what was agreed counts from the moment it is signed
      if (u && y.set) Object.assign(u, y.set);
    });
    d.close();
    toast('Signed. Both sides can open it in Papers.');
    after?.();
  };
}
