# Halisi Rent

Know who has paid. A landlord sees the building as it stands today: who has paid, who owes and which door is empty.

**Live:** https://halisi-rent.vercel.app · Made by [Vora](https://vorainternational.com)

## Run it

```
npm start            # http://localhost:3000, with the same security headers as the live site
npm test             # a real browser clicks through everything (needs Python and Playwright)
npm run test:devices  # every page on 15 screen sizes, from a small phone to a wide screen
npm run format       # tidy the code
```

There is no build step. What is in `public/` is what goes live. Every push to `main` deploys.

## Where things are

| File | What it does |
| --- | --- |
| `public/js/config.js` | Links. Start here. |
| `public/js/store.js` | All data, backup and restore, and the sample building (`seed`) |
| `public/js/front.js` | Front page (one screen, one sentence, two choices), about, contact |
| `public/js/site.js` | The 3D building site: cranes, load, scaffolding, people |
| `public/js/pages.js` | Setup, the landlord's six tabs, tenant page |
| `public/js/admin.js` | The admin portal (`/admin`), with sample landlords |
| `public/js/desk.js`, `paper.js` | Sheets, signing, agreements, receipts and their PDFs |
| `public/js/terms.js` | The tenancy terms. **A draft: an advocate must set the words.** |
| `public/js/block.js` | The landlord's own 3D building. Every door is also a plain button. |
| `public/js/app.js` | Menu, footer, page switching |
| `public/css/` | `base` (shared), `rent` and `site` (pages) |
| `tests/customer_test.py` | The customer test |

## Before real customers

- [ ] Add a database and logins. Today data stays in the landlord's browser, with a backup file they can save and restore.
- [ ] Close `/admin` behind a login. Today anyone with the address can open it. It holds only samples.
- [ ] Have an advocate set the words in `terms.js`
- [ ] Read M-Pesa payments automatically (Daraja)
- [ ] Send SMS. Today messages open in WhatsApp.
- [ ] Give each tenant a private link to their page
- [ ] Privacy policy, and registration with the Data Commissioner

## Credits

Schibsted Grotesk and Geist Mono (SIL Open Font License), three.js (MIT).
The Halisi name, logo and code belong to Vora. All rights reserved.
