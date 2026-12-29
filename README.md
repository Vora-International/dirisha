# Halisi Rent

Rent, without the chasing. One list of homes shows who has paid and who has not.

The rule here is as little design as possible: one column, the phone's own font, one green, no pictures.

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
| `public/index.html` | The landing page, as plain HTML. It reads without JavaScript. |
| `public/js/config.js` | Links |
| `public/js/store.js` | All data, backup and restore, and the sample building (`seed`) |
| `public/js/landlord.js` | The app: Rent, Repairs, More |
| `public/js/tenant.js`, `setup.js`, `admin.js` | Tenant page, adding a building, the admin page (`/admin`) |
| `public/js/agree.js`, `paper.js`, `desk.js` | Agreements, receipts, their PDFs, sheets and signing |
| `public/js/terms.js` | The tenancy terms. **A draft: an advocate must set the words.** |
| `public/js/front.js`, `app.js` | The landing list, the about page, page switching |
| `public/css/rent.css` | All styles |
| `tests/` | The customer test and the device test |

## Before real customers

- [ ] Add a database and logins. Today data stays in the landlord's browser, with a backup file they can save and restore.
- [ ] Close `/admin` behind a login. Today anyone with the address can open it. It holds only samples.
- [ ] Have an advocate set the words in `terms.js`
- [ ] Read M-Pesa payments automatically (Daraja)
- [ ] Send SMS. Today messages open in WhatsApp.
- [ ] Give each tenant a private link to their page
- [ ] Privacy policy, and registration with the Data Commissioner

The Halisi name, logo and code belong to Vora. All rights reserved.
