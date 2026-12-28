# Halisi Rent

Know who has paid. A landlord sees the building as it stands today: who has paid, who owes and which door is empty.

**Live:** https://halisi-rent.vercel.app · Made by [Vora](https://vorainternational.com)

## Run it

```
npm start            # http://localhost:3000, with the same security headers as the live site
npm test             # a real browser clicks through everything (needs Python and Playwright)
npm run test:devices  # every page on 16 screen sizes, from a small phone to a wide screen
npm run format       # tidy the code
```

There is no build step. What is in `public/` is what goes live. Every push to `main` deploys.

## Where things are

| File | What it does |
| --- | --- |
| `public/js/config.js` | Links. Start here. |
| `public/js/store.js` | All data, backup and restore, and the sample building (`seed`) |
| `public/js/front.js` | Front page (a month of rent you can drag), about, contact |
| `public/js/tiles.js` | The doors. Black has paid, orange owes, white is not due yet, open is empty |
| `public/js/landlord.js`, `tenant.js`, `setup.js` | The landlord's five tabs, the tenant's page, adding a building |
| `public/js/agree.js` | Writing, signing and changing an agreement |
| `public/js/admin.js` | The admin portal (`/admin`), with sample landlords |
| `public/js/desk.js`, `paper.js` | Sheets, signing, agreements, receipts and their PDFs |
| `public/js/terms.js` | The tenancy terms. **A draft: an advocate must set the words.** |
| `public/js/app.js` | Menu, footer, page switching |
| `public/css/rent.css` | All styles |
| `public/img/door-*.webp` | The four doors. One generated picture, repainted |
| `tests/customer_test.py` | The customer test |

## Before real customers

- [ ] Before `main`: the page says tenants get their own page and both sides keep a copy. That needs the database first.
- [ ] Add a database and logins. Today data stays in the landlord's browser, with a backup file they can save and restore.
- [ ] Close `/admin` behind a login. Today anyone with the address can open it. It holds only samples.
- [ ] Have an advocate set the words in `terms.js`
- [ ] Read M-Pesa payments automatically (Daraja)
- [ ] Send SMS. Today messages open in WhatsApp.
- [ ] Give each tenant a private link to their page
- [ ] Privacy policy, and registration with the Data Commissioner

## Credits

Schibsted Grotesk (SIL Open Font License). The door and the empty room are generated pictures.
The Halisi name, logo and code belong to Vora. All rights reserved.
