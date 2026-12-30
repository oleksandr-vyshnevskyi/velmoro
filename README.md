# Velmoro Clean

Booking website and owner panel for a mobile car interior cleaning business in Warsaw. The client picks cars, sofas or mattresses in any quantity, sees the price build up as a receipt, and books a free hour in three short steps. The owner gets the order in Telegram and runs everything from his phone.

![React 19](https://img.shields.io/badge/React_19-12343A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-12343A?style=flat-square&logo=typescript&logoColor=5AA2EE)
![Vite](https://img.shields.io/badge/Vite-12343A?style=flat-square&logo=vite&logoColor=A259FF)
![Hono](https://img.shields.io/badge/Hono-12343A?style=flat-square&logo=hono&logoColor=E36002)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-12343A?style=flat-square&logo=cloudflareworkers&logoColor=F38020)
![D1 (SQLite)](https://img.shields.io/badge/D1_%28SQLite%29-12343A?style=flat-square&logo=sqlite&logoColor=5FD0CC)
![Telegram bot](https://img.shields.io/badge/Telegram_bot-12343A?style=flat-square&logo=telegram&logoColor=26A5E4)

[Live site](https://velmoroclean.pl)

![Home page](docs/site.webp)

## What it does

**Site, in Polish**

- Order form in three steps: what to clean, where and when, contact. Several cars and pieces of furniture fit in one order, and the receipt with the total stays in view
- Only hours that are really free: working days, Polish public holidays, days off, travel time between jobs and the length of the job are all taken into account
- Before and after photos with a draggable divider that also works with touch and keyboard
- Server-rendered page with structured data, sitemap and social preview

![Price and booking](docs/order.webp)

**Owner panel, in Ukrainian**

- Orders, client list, prices, schedule, photos, reviews and questions, with undo after a change
- Warning when a new job overlaps with another one
- Shows how each ad performs: visits, taps on phone and messengers, orders and income, counted without cookies
- Works on a phone and on a desktop

![Owner panel](docs/panel.webp)

**Telegram bot**

- New orders, the plan for tomorrow, reminders about past clients who agreed to them
- One-time code for signing in to the panel

## Stack

React 19, TypeScript, Vite, Hono, Cloudflare Workers, D1 (SQLite). No UI library and no paid services, the whole project fits in the free Cloudflare plan.

## Decisions worth a look

- **No double bookings.** The free hour is checked inside the same SQL statement that saves the order, so two clients pressing the button at once cannot get the same hour. See `src/worker/index.tsx`.
- **Workers instead of Next.js.** The free plan gives 10 ms of CPU per request, so the page is rendered once, stored in D1, and rendered again only when its content or the date changes. See `src/worker/page.tsx`.
- **Sign-in without a password.** The code is tied to the browser that asked for it, has 5 attempts and expires in 10 minutes.
- **One set of rules.** Prices, free hours and holidays live in `src/shared` and are used by the site, the panel and the server.

## Run locally

Node.js 22.19 or newer.

```
git clone <repository url>
cd <folder>
npm install
cp wrangler.example.jsonc wrangler.jsonc
cp .dev.vars.example .dev.vars
npm run dev
```

- Site: http://localhost:5173
- Panel: http://localhost:5173/panel, the key is `OWNER_KEY` from `.dev.vars`
- Sample photos, reviews and orders: `npm run demo` in a second terminal while the site is running

## Deploy

1. `npx wrangler d1 create velmoro` and put the `database_id` into `wrangler.jsonc`
2. `npm run deploy`
3. `npx wrangler secret put OWNER_KEY` and `npx wrangler secret put TELEGRAM_TOKEN`
4. For your own domain, add it to `routes` with `custom_domain` and set `SITE` in `vars`, both in `wrangler.jsonc`. Other addresses will redirect to it

## Structure

```
src/site      public site
src/panel     owner panel
src/worker    API, sign-in, Telegram, page rendering
src/shared    prices, free hours, holidays, types
migrations    database schema
scripts       sample data for local use
```

Stock photos: Unsplash.

Made by [Oleksandr Vyshnevskyi](https://vyshnevsky.com)
