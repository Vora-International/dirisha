# Dirisha

Website for Dirisha, rent software for landlords in Kenya. Made by Vora.

- `public` is the finished site. Vercel serves this folder as it is.
- `source` holds the words, styles and pictures the site is built from.
- `brand` holds the logo, colours, font, pictures and the brand guide.

## Change something

1. Words and pages: `source/web/gen.py`. Features page and the real app screens: `source/web/features.py`. Look: `source/web/src/site.css`. Behaviour: `source/web/src/site.js`.
2. Build: `cd source/web && python3 gen.py`. The result is in `source/web/site`.
3. Look at it: `python3 serve.py site 4100`, then open http://127.0.0.1:4100.
4. Check it: `python3 test.py`.
5. Copy `source/web/site` into `public`, without its `vercel.json`. The rules Vercel uses are in the `vercel.json` at the top.

## Payment logos

Put the official files from each company in `source/web/src/pay` as `mpesa.svg`, `airtel-money.svg`, `card.svg` and `bank.svg`. The build uses a file when it is there and the plain name when it is not.

The site before this one (Halisi Rent) is on the branch `halisi-rent-old`.

## The early access form

`api/ask.js` checks each request and sends it to dirisha@vorainternational.com. It stores nothing. Settings live in Vercel (project `dirisha`, Settings, Environment Variables):

- `SMTP_PASS`: an app password made in Zoho for dirisha@vorainternational.com. Email starts working after the next deploy. Until then the form offers the written message on WhatsApp.
- `WHATSAPP_TOKEN` and `WHATSAPP_FROM_ID`: from Meta's WhatsApp Cloud API, with an approved template named `early_access` that takes name, number, place and homes. Then each request also arrives on WhatsApp by itself.

Never put these in the code. `source/server/test.js` tests the sender against a local mail server (`npm i --no-save smtp-server mailparser` first).

The website files are shrunk with esbuild: run `npm i esbuild` somewhere and set `ESBUILD` to its path before `gen.py`.
