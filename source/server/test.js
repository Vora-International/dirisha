// Runs the real function behind a real web server and lets it send to a real (local) mail server over an encrypted line.
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'; process.removeAllListeners('warning'); process.on('warning', () => {});
const http = require('http'), { SMTPServer } = require('smtp-server'), { simpleParser } = require('mailparser');
const got = [], wa = []; let ok = 0, bad = 0, waCode = 200; const T = (n, c, x) => { if (c) ok++; else { bad++; console.log('FAIL', n, x ?? ''); } };
const fresh = () => { delete require.cache[require.resolve('../../api/ask.js')]; return require('../../api/ask.js'); };
(async () => {
  const S = new SMTPServer({ secure: true, logger: false, onAuth: (a, s, cb) => a.username === 'dirisha@vorainternational.com' && a.password === 'right' ? cb(null, { user: 1 }) : cb(new Error('no')), onData: (st, s, cb) => simpleParser(st).then(m => { got.push({ m, to: s.envelope.rcptTo.map(r => r.address) }); cb(); }) }); S.on('error', () => {});
  await new Promise(r => S.listen(4465, '127.0.0.1', r));
  const M = http.createServer((q, s) => { let b = ''; q.on('data', d => b += d).on('end', () => { wa.push({ u: q.url, a: q.headers.authorization, b: JSON.parse(b) }); s.statusCode = waCode; s.end('{}'); }); }); await new Promise(r => M.listen(4466, r));
  let h = fresh();
  const W = http.createServer((q, s) => { let b = ''; q.on('data', d => b += d).on('end', () => { try { q.body = b ? JSON.parse(b) : undefined; } catch { Object.defineProperty(q, 'body', { get() { throw new Error('bad'); } }); } h(q, s).catch(e => { console.log('CRASH', e); s.statusCode = 500; s.end(); }); }); }); await new Promise(r => W.listen(4467, r));
  const good = { name: 'Grace Wanjiku', phone: '0712 345 678', where: 'Ongata Rongai', homes: '15', website: '' };
  let ip = 0; const ask = async (d, o = {}) => { const r = await fetch('http://127.0.0.1:4467/api/ask', { method: o.method || 'POST', headers: { origin: 'http://127.0.0.1:4467', 'content-type': 'application/json', 'x-real-ip': o.ip || 'v' + ip++, ...o.h }, body: o.method === 'GET' ? undefined : o.raw ?? JSON.stringify(d) }); return [r.status, (await r.json()).sent, r.headers.get('cache-control')]; };
  let r = await ask(good); T('nothing set up: says so honestly', r[0] === 503 && r[1] === false, r);
  process.env.SMTP_HOST = '127.0.0.1'; process.env.SMTP_PORT = '4465'; process.env.SMTP_PASS = 'right';
  r = await ask(good); T('email sent', r[0] === 200 && r[1] === true && r[2] === 'no-store', r); const m = got[0]?.m;
  T('reaches dirisha@', got[0]?.to[0] === 'dirisha@vorainternational.com'); T('subject', m?.subject === 'Early access: Grace Wanjiku, 15 homes, Ongata Rongai', m?.subject); T('all details and answer link', /0712 345 678/.test(m?.text) && /wa\.me\/254712345678/.test(m?.text), m?.text);
  console.log('--- the email that arrived ---\nTo: ' + got[0].to + '\nFrom: ' + m.from.text + '\nSubject: ' + m.subject + '\n\n' + m.text + '------------------------------');
  for (const [p, w] of [['+254 712 345678', '254712345678'], ['0112345678', '254112345678'], ['712345678', '254712345678'], ['00447911123456', '447911123456'], ['+1 (415) 555-0100', '14155550100']]) T('number ' + p, h.read({ ...good, phone: p }).wa === w, h.read({ ...good, phone: p })?.wa);
  const n = got.length;
  for (const [t, d] of Object.entries({ 'no name': { ...good, name: ' ' }, 'long name': { ...good, name: 'x'.repeat(81) }, 'words as number': { ...good, phone: 'call me now' }, 'short number': { ...good, phone: '0712' }, 'half a home': { ...good, homes: 2.5 }, 'no homes': { ...good, homes: 0 }, 'too many homes': { ...good, homes: 5001 }, 'list as name': { ...good, name: ['a'] }, 'object as name': { ...good, name: { a: 1 } }, nothing: null, list: [], number: 5 })) { r = await ask(d); T('refused: ' + t, r[0] === 400, r); }
  r = await ask(0, { raw: '{broken' }); T('refused: broken text', r[0] === 400, r); r = await ask(0, { raw: '' }); T('refused: empty', r[0] === 400, r);
  r = await ask(good, { method: 'GET' }); T('refused: GET', r[0] === 405, r); r = await ask(good, { h: { origin: 'https://evil.example' } }); T('refused: another website', r[0] === 403, r); r = await ask(good, { h: { origin: 'null' } }); T('refused: hidden origin', r[0] === 403, r);
  r = await ask(good, { h: { 'content-type': 'text/plain' } }); T('refused: plain form trick', r[0] === 415, r); r = await ask({ ...good, name: 'x'.repeat(9000) }); T('refused: huge', r[0] === 413, r);
  r = await ask({ ...good, website: 'spam.example' }); T('robot gets silence', r[0] === 200 && got.length === n, got.length);
  T('none of the refused ones were mailed', got.length === n);
  r = await ask({ ...good, name: 'Eve\r\nBcc: victim@example.com', where: '<script>alert(1)</script>' }); const e = got.at(-1); T('cannot add a hidden recipient', e.to.length === 1 && !e.m.bcc && !/\n/.test(e.m.subject), e.to); T('email is plain text only', !e.m.html);
  const s = []; for (let i = 0; i < 7; i++) s.push((await ask(good, { ip: 'same' }))[0]); T('one visitor stops at five', s.join() === '200,200,200,200,200,429,429', s);
  h = fresh(); process.env.SMTP_PASS = 'wrong'; const er = console.error, log = []; console.error = (...a) => log.push(a.join(' ')); r = await ask(good); T('wrong password: honest failure', r[0] === 502 && r[1] === false, r); T('log has no personal details', log.length && !/Grace|0712|Rongai|wrong/.test(log.join()), log);
  process.env.WHATSAPP_API = 'http://127.0.0.1:4466'; process.env.WHATSAPP_TOKEN = 'tok'; process.env.WHATSAPP_FROM_ID = '99';
  r = await ask(good); T('WhatsApp works when email is down', r[0] === 200 && wa.length === 1, r); T('WhatsApp message', wa[0].u === '/99/messages' && wa[0].a === 'Bearer tok' && wa[0].b.to === '254789979124' && wa[0].b.template.components[0].parameters.map(p => p.text).join('|') === 'Grace Wanjiku|0712 345 678|Ongata Rongai|15');
  waCode = 401; r = await ask(good); T('both down: honest failure', r[0] === 502 && r[1] === false, r); process.env.SMTP_PASS = 'right'; r = await ask(good); T('email works when WhatsApp is down', r[0] === 200, r); console.error = er;
  delete process.env.WHATSAPP_TOKEN; S.close(); process.env.SMTP_PORT = '4499'; h = fresh(); console.error = () => {}; const t0 = Date.now(); r = await ask(good); T('mail server gone: answers quickly', r[0] === 502 && Date.now() - t0 < 8000, r);
  console.log('server part', ok, 'passed', bad, 'failed'); process.exit(bad ? 1 : 0);
})();
