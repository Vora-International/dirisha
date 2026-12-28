// The word at the foot of the page. A small crane sets it down, letter by letter.
// Each letter hangs on two ropes and swings the way a real weight does.
import { G } from './logo.js';
import { calm } from './ui.js';
const NS = 'http://www.w3.org/2000/svg';
export function letters(host) {
  const W = G.wordW + 24,
    TOP = -178,
    svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `-12 ${TOP - 14} ${W} ${-TOP + 20}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Halisi');
  svg.innerHTML = `<defs><pattern id="cc" width="120" height="120" patternUnits="userSpaceOnUse"><rect width="120" height="120" fill="#efe9e2"/><image href="img/tex/concrete.webp" width="120" height="120" opacity=".8"/></pattern></defs><g class="jib"><path d="M-12 ${TOP}H${W - 12}M-12 ${TOP - 9}H${W - 12}"/><path class="lat" d="${Array.from({ length: Math.ceil(W / 9) }, (_, i) => `M${-12 + i * 9} ${i % 2 ? TOP : TOP - 9}l9 ${i % 2 ? -9 : 9}`).join('')}"/></g><g class="set"></g><g class="hang" hidden><path class="tr"/><path class="rp"/><g class="load"></g></g><path class="gr" d="M-12 2H${W - 12}"/>`;
  host.append(svg);
  // one shape for each letter: a dot or a hole belongs to the letter it stands over
  const parts = G.word.match(/M[^M]*/g),
    probe = document.createElementNS(NS, 'path');
  svg.append(probe);
  const L = [];
  for (const d of parts) {
    probe.setAttribute('d', d);
    const b = probe.getBBox(),
      m = b.x + b.width / 2,
      k = L.find(
        (l) => (m > l.x0 && m < l.x1) || (l.x0 + l.x1 > 2 * b.x && l.x0 + l.x1 < 2 * (b.x + b.width)),
      );
    if (k) {
      k.d += d;
      k.x0 = Math.min(k.x0, b.x);
      k.x1 = Math.max(k.x1, b.x + b.width);
      k.y0 = Math.min(k.y0, b.y);
    } else L.push({ d, x0: b.x, x1: b.x + b.width, y0: b.y });
  }
  probe.remove();
  L.sort((a, b) => a.x0 - b.x0);
  const set = svg.querySelector('.set'),
    hang = svg.querySelector('.hang'),
    load = svg.querySelector('.load'),
    rp = svg.querySelector('.rp'),
    tr = svg.querySelector('.tr'),
    lay = (l, to) => {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', l.d);
      p.setAttribute('fill', 'url(#cc)');
      to.append(p);
      return p;
    };
  if (calm()) {
    L.forEach((l) => lay(l, set));
    return;
  }
  // shape of the finished word stays on the page from the start, faint, so nothing jumps
  const ghost = document.createElementNS(NS, 'g');
  ghost.setAttribute('class', 'gh');
  L.forEach((l) => lay(l, ghost));
  set.before(ghost);
  let i = 0,
    raf = 0,
    last = 0,
    vis = false,
    st = 'go',
    x = W + 30,
    vx = 0,
    len = 40,
    a = 0,
    w = 0,
    l = null;
  const next = () => {
    l = L[i];
    if (!l) {
      hang.setAttribute('hidden', '');
      return;
    }
    l.m = (l.x0 + l.x1) / 2;
    load.replaceChildren();
    lay(l, load);
    x = W + 40;
    vx = 0;
    len = 34;
    a = w = 0;
    st = 'go';
    hang.removeAttribute('hidden');
  };
  const frame = (now) => {
    if (!vis || !l) return;
    if (!host.isConnected) return;
    const dt = Math.min(0.25, last ? (now - last) / 1000 : 0.016),
      // small steps, however slow the screen is
      n = Math.ceil(dt / 0.006);
    last = now;
    for (let k = 0; k < n; k++) {
      const h = dt / n,
        d = l.m - x,
        want = st === 'go' ? Math.sign(d) * Math.min(620, Math.sqrt(2 * 900 * Math.abs(d))) : 0,
        ax = Math.max(-1500, Math.min(1500, (want - vx) / 0.03));
      vx += ax * h;
      x += vx * h;
      // a pendulum on a moving trolley
      w += (-(1500 / len) * Math.sin(a) - (ax / len) * Math.cos(a) * 0.2 - 2.6 * w) * h;
      a += w * h;
      if (st === 'go' && Math.abs(d) < 0.6 && Math.abs(vx) < 14) {
        vx = 0;
        st = 'down';
      }
      if (st === 'down') {
        const goal = -TOP + l.y0;
        len += Math.min(330, Math.max(26, (goal - len) * 5)) * h;
        a *= 1 - 3.4 * h;
        if (len >= goal - 0.4) {
          const p = lay(l, set);
          p.animate(
            [
              { transform: 'scaleY(1)' },
              { transform: 'scaleY(.965)', offset: 0.3 },
              { transform: 'scaleY(1.008)', offset: 0.65 },
              { transform: 'scaleY(1)' },
            ],
            { duration: 260 },
          );
          ghost.children[i].style.opacity = 0;
          i++;
          next();
          break;
        }
      }
    }
    if (l) {
      const hx = x + Math.sin(a) * len,
        hy = TOP + Math.cos(a) * len,
        q = (l.x1 - l.x0) / 2 - 3,
        c = Math.cos(a),
        s = Math.sin(a),
        P = (u, v) => `${(hx + u * c + v * s).toFixed(2)} ${(hy - u * s + v * c).toFixed(2)}`;
      tr.setAttribute('d', `M${x - 9} ${TOP - 1}h18v5h-18z`);
      rp.setAttribute(
        'd',
        `M${x.toFixed(2)} ${TOP + 3}L${P(0, -16)}M${P(0, -16)}L${P(-q, 1)}M${P(0, -16)}L${P(q, 1)}`,
      );
      load.setAttribute(
        'transform',
        `translate(${hx} ${hy}) rotate(${(-a * 180) / Math.PI}) translate(${-l.m} ${-l.y0})`,
      );
    }
    raf = requestAnimationFrame(frame);
  };
  next();
  new IntersectionObserver(
    (e) => {
      vis = e[0].isIntersecting;
      cancelAnimationFrame(raf);
      last = 0;
      if (vis) raf = requestAnimationFrame(frame);
    },
    { threshold: 0.35 },
  ).observe(svg);
}
