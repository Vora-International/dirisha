// Early access requests. Checks them, then sends them to us by email and, once set up, by WhatsApp.
// Nothing is stored and no personal details are written to the logs.
//
// Settings (Vercel, project dirisha, Settings, Environment Variables):
//   SMTP_PASS                          app password of dirisha@vorainternational.com. Turns email on.
//   SMTP_USER, MAIL_TO, SMTP_HOST      optional, only when they differ from the defaults below
//   WHATSAPP_TOKEN, WHATSAPP_FROM_ID   from Meta's WhatsApp Cloud API. Turns automatic WhatsApp on.
//   WHATSAPP_TO, WHATSAPP_TEMPLATE     optional; the approved template takes name, number, place, homes
const nodemailer = require('nodemailer');

const HOSTS = ['smtp.zoho.com', 'smtppro.zoho.com', 'smtp.zoho.eu', 'smtppro.zoho.eu'];
const PER_VISITOR = 5, PER_HOUR = 60, WINDOW = 10 * 60e3;
const seen = new Map(); let hour = { at: 0, n: 0 }, host = '';

function tooMany(ip, now = Date.now()) {
  for (const [k, v] of seen) if (now - v.at > WINDOW) seen.delete(k);
  if (now - hour.at > 3600e3) hour = { at: now, n: 0 };
  const v = seen.get(ip) || { at: now, n: 0 }; v.n++; seen.set(ip, v); hour.n++;
  return v.n > PER_VISITOR || hour.n > PER_HOUR;
}

const line = (v, max) => typeof v === 'string' ? v.replace(/[\p{Cc}\p{Cf}\u2028\u2029]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max + 1) : '';

function read(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
  const d = { name: line(b.name, 80), phone: line(b.phone, 24), where: line(b.where, 120), homes: Number(b.homes) };
  const n = d.phone.replace(/\D/g, '');
  if (!d.name || d.name.length > 80 || !d.where || d.where.length > 120) return null;
  if (d.phone.length > 24 || !/^\+?[\d\s().-]+$/.test(d.phone) || n.length < 9 || n.length > 15) return null;
  if (!Number.isInteger(d.homes) || d.homes < 1 || d.homes > 5000) return null;
  d.wa = d.phone.startsWith('+') ? n : n.startsWith('00') ? n.slice(2) : n.startsWith('0') ? '254' + n.slice(1) : /^[17]\d{8}$/.test(n) ? '254' + n : n;
  return d;
}

async function mail(d) {
  const user = process.env.SMTP_USER || 'dirisha@vorainternational.com', pass = process.env.SMTP_PASS;
  const text = `Name: ${d.name}\nNumber: ${d.phone}\nBuilding: ${d.where}\nHomes: ${d.homes}\n\nAnswer on WhatsApp: https://wa.me/${d.wa}\n`;
  let last;
  for (const h of process.env.SMTP_HOST ? [process.env.SMTP_HOST] : host ? [host] : HOSTS) {
    try {
      await nodemailer.createTransport({ host: h, port: Number(process.env.SMTP_PORT) || 465, secure: true, auth: { user, pass }, connectionTimeout: 4000, greetingTimeout: 4000, socketTimeout: 6000, disableFileAccess: true, disableUrlAccess: true })
        .sendMail({ from: { name: 'Dirisha website', address: user }, to: process.env.MAIL_TO || user, subject: `Early access: ${d.name}, ${d.homes} home${d.homes === 1 ? '' : 's'}, ${d.where}`, text });
      host = h; return;
    } catch (e) { last = e; if (!['EAUTH', 'ETIMEDOUT', 'ECONNECTION', 'EDNS', 'ESOCKET'].includes(e.code)) break; }
  }
  host = ''; throw last;
}

async function whatsapp(d) {
  const r = await fetch(`${process.env.WHATSAPP_API || 'https://graph.facebook.com/v23.0'}/${process.env.WHATSAPP_FROM_ID}/messages`, {
    method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: process.env.WHATSAPP_TO || '254789979124', type: 'template', template: { name: process.env.WHATSAPP_TEMPLATE || 'early_access', language: { code: 'en' }, components: [{ type: 'body', parameters: [d.name, d.phone, d.where, String(d.homes)].map(text => ({ type: 'text', text })) }] } }),
  });
  if (!r.ok) throw Object.assign(new Error('whatsapp'), { code: 'WA' + r.status });
}

module.exports = async (req, res) => {
  const out = (code, sent) => { res.setHeader('Cache-Control', 'no-store'); res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ sent })); };
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return out(405, false); }
  let from = ''; try { from = new URL(req.headers.origin).host; } catch {}
  if (!from || from !== (req.headers['x-forwarded-host'] || req.headers.host)) return out(403, false);
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return out(415, false);
  if (Number(req.headers['content-length'] || 0) > 4000) return out(413, false);
  let body; try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { return out(400, false); }
  if (body && body.website) return out(200, true);          // a hidden box only robots fill in
  const d = read(body); if (!d) return out(400, false);
  const ways = []; if (process.env.SMTP_PASS) ways.push(mail); if (process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_FROM_ID) ways.push(whatsapp);
  if (!ways.length) return out(503, false);
  if (tooMany(req.headers['x-real-ip'] || 'one')) return out(429, false);
  const got = await Promise.allSettled(ways.map(f => f(d)));
  got.forEach((g, i) => { if (g.status === 'rejected') console.error('ask', ways[i].name, g.reason && g.reason.code || 'error'); });
  const sent = got.some(g => g.status === 'fulfilled'); return out(sent ? 200 : 502, sent);
};
module.exports.read = read;
