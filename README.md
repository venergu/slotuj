# slotuj

[![Checks](https://github.com/venergu/slotuj/actions/workflows/checks.yml/badge.svg)](https://github.com/venergu/slotuj/actions/workflows/checks.yml)

One place to book a barber, a hairdresser, a beautician, nails or a massage. Clients search the salons, pick a lit window in a building facade, pay a deposit and get a confirmation. The owner of a salon sees the whole day and drags visits between people and hours.

**[Try it at slotuj.onrender.com](https://slotuj.onrender.com)**, as a client or, through [the demo](https://slotuj.onrender.com/demo), as a salon owner, an employee or a client with past visits. Nothing there costs money, and the demo salons start fresh every night. The free server falls asleep when nobody visits, so the first page can take about a minute.

Work in progress. Bookings are saved in PostgreSQL: a chosen slot is held for 10 minutes, and a paid visit shows up in the owner's calendar. When two people pick the same slot at the same moment, a PostgreSQL exclusion constraint lets only one of them in. Services, shifts, opening hours and leave are saved too, and they decide which slots clients see. The deposit is a trial payment through Stripe in test mode, and the site never asks for a card. The statistics are counted from the saved visits. Emails go out through Resend, or land in a local folder when there is no key.

![Catalogue of salons, where lit windows are free slots](docs/catalogue.png)

![Booking page with free slots shown as lit windows](docs/booking.png)

![Owner's calendar with visits and free gaps](docs/calendar.png)

## Screens

| Path | Screen |
|---|---|
| `/` | Catalogue: search by service, salon or street, filter by kind and city |
| `/salon/[salon]` | Booking in one salon, one question per screen: service, person, hour, then name and deposit. The Back button returns to the previous question |
| `/salon/[salon]/zajety-termin` | The same booking, but someone else takes the slot first |
| `/demo` | Demo entry with three roles, or as a guest |
| `/rejestracja`, `/logowanie` | Creating a client account and signing in |
| `/zaloz-salon` | Opening your own salon |
| `/zaproszenie/[token]` | Joining a salon as an employee |
| `/konto` | A client's visits, cancelling them, slots they wait for, reviews, and the password |
| `/konto/przeloz/[visit]` | Moving a visit to another slot or person |
| `/moj-dzien` | An employee's day, made for a phone |
| `/moj-dzien/grafik` | Their shifts for this week and the next |
| `/moj-dzien/urlop` | Asking for leave and following the answer |
| `/panel/kalendarz` | Calendar with drag and drop, conflict checks and undo |
| `/panel/uslugi` | Services: prices, deposits, who performs them |
| `/panel/grafik` | Weekly shifts, leave requests, opening hours |
| `/panel/statystyki` | Revenue by day and service and idle hours, for any past month |
| `/panel/opinie` | Reviews from clients and replies to them |
| `/panel/salon` | Salon details, team, publishing in the catalogue |
| `/haslo` | Asking for a link to set a new password |
| `/haslo/nowe` | Setting the new password from that link |
| `/mail` | Preview of the confirmation email |

The interface is in Polish. The ten salons, the people and the numbers are made up. "Today" is the real day in Poland.

## Run it

You need Node.js 22.18 or newer and Docker.

```bash
npm install
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

Before the last step, paste the printed value into `.env` as `BETTER_AUTH_SECRET`.

`npm run db:seed` puts the demo salons back to their first state, with visits for this week, the next one and the past weeks. Run it again when the demo calendars get empty. Salons that people opened themselves stay untouched.

## Put it online

`render.yaml` holds the setup for [Render](https://render.com) with a PostgreSQL database such as Neon, and both have free plans.

1. Create a Neon database in Frankfurt and copy its pooled address.
2. On Render choose New, then Blueprint, and pick the repository. Paste the address as `DATABASE_URL`, your own random value as `CRON_SECRET` and the Stripe test key as `STRIPE_SECRET_KEY`. Render makes up `BETTER_AUTH_SECRET` and `DEMO_PASSWORD` itself.
3. After the build, `npm run db:online` applies the migrations and saves the demo salons. Every deployment does the same.

The address of the site comes from Render. Set `BETTER_AUTH_URL` only when it should be a different one. Leave `EMAIL_FOLDER` empty, because files saved there disappear.

A free server falls asleep after 15 minutes without visitors, and the next one waits about a minute for it to wake up.

Render has no free scheduler, so a small Cloudflare Worker from `cloudflare/` calls the app. Every night it opens `/api/demo`, which puts the demo salons back to their first state, so the calendars never run empty. Visits booked there disappear, while accounts and salons opened by people stay. Without `DEMO_PASSWORD` nothing is reset and there are no demo accounts. A second daily call goes to `/api/reminders`. To use it, put the address of the site into `cloudflare/wrangler.jsonc`, run `npx wrangler deploy` in that folder and save the same `CRON_SECRET` there as a secret.

A sleeping server can lose its connection to the database. Queries that only read are then repeated up to two times. Writes are never repeated, so nothing is saved twice.

## Salons

Every salon has its own team, price list, opening hours and visits. The catalogue sorts salons by the nearest free slot, and when you search for a service, it counts only slots for that service. A click opens the salon with that service and slot already chosen.

Anyone can open a salon at `/zaloz-salon`. That turns their account into an owner account, so it has to be one without visits booked as a client. A new salon starts hidden: nobody can see or book it until the owner publishes it, and that needs at least one person with working hours and one service switched on online. The owner can hide the salon again at any time, and booked visits stay.

People who leave the team stay in the calendar and the statistics of the days they worked, but clients can no longer pick them. Someone with visits ahead cannot leave until those visits are moved, and the same goes for changing their hours or break. Changing usual hours also changes the idle hours counted for past months.

Deposits of every salon land in the one Stripe account from `.env`. Paying them out to salons would need Stripe Connect, which is not there yet.

An owner or an employee belongs to one salon, and that link is kept on the account in the database, never sent from the browser. Every query and every change in the panel is limited to that salon. `src/server/salons.db.test.ts` checks that one salon cannot read or change anything in another.

## Accounts

There are three roles. The owner gets the panel of their salon, an employee gets only their own day, shifts and leave, and a client gets their own visits. Anyone can sign up, always as a client, becomes an owner only by opening a salon, and an employee only through an invitation: the role cannot be sent from the browser. Clients can still book without an account.

The owner invites people from the "Salon" tab. The app shows a link to pass on, so this works without sending emails. The link works once, for 7 days, and only its hash is stored. A new link replaces the old one. The invited person signs up or signs in and joins with one click, unless the account already has visits as a client or belongs to a salon. Taking the access away signs the person out everywhere and turns the account back into a client account. The demo salon has no invitations, because anyone can enter it.

Signing in sets two `httpOnly` cookies:

- a session token kept in PostgreSQL, so signing out or changing the password ends it at once
- a signed JWT that lives for five minutes and is renewed from that session

`src/proxy.ts` uses the JWT to turn visitors away before a page renders, without asking the database. Pages and server actions then check the session and the role in the database, so a copied JWT gives no data after signing out.

A client sees visits booked while signed in. After confirming the email address, the account also takes over visits booked with that address without signing in. Until then they stay hidden, so nobody can see them by signing up with someone else's email.

A forgotten password is changed with a link that works once, for an hour, and signs out every device. The form answers the same whether the address has an account or not. Shared staff accounts never get such a link.

The seed creates three demo accounts, `olga@example.com` (owner), `kuba@example.com` (employee) and `wiktor@example.com` (client), with the password from `DEMO_PASSWORD`. Olga and Kuba work at Zakład Brzytwa, and Wiktor has past visits to rate, one ahead to move or cancel, and two slots he waits for. The demo buttons at `/demo` sign in to them. Anyone can use those buttons, so their passwords and the public details of their salon cannot be changed. Leave `DEMO_PASSWORD` empty and skip the seed when the data is real.

### Google

To turn on Google sign-in, create an OAuth client of the type "Web application" in the [Google Cloud console](https://console.cloud.google.com/auth/clients) and put its ID and secret into `.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Add this redirect address there, and the same path on your own domain later:

```text
http://localhost:3000/api/auth/callback/google
```

Without the keys the button says that Google is not connected. A Google account joins an existing one with the same email only when that email was confirmed before, so nobody can sign up with someone else's address and wait for them. Otherwise the person signs in with the password first and confirms the address. Google tokens are stored encrypted.

## Limits

Guests book without an account, so one person could hold every window of a salon. One visitor can hold 5 slots at a time and make 20 bookings in an hour.

- A visitor is recognized by the network address, saved only as a keyed hash (HMAC) next to the visit and removed after a day.
- Requests of one visitor are counted under an advisory lock, so sending many at once does not get around the limit.
- The address comes from `cf-connecting-ip` on Render, because visitors cannot set it themselves. Elsewhere it comes from `x-forwarded-for`, which the host has to overwrite.
- Every page is sent with headers that forbid putting it in a frame on another site.

## Payments

This is a showcase, so nobody can pay with a real card here. No page has a card field, and no payment script runs in the browser.

Without a Stripe key the deposit is only marked as paid. To send trial payments through Stripe, copy the secret test key from the [Stripe dashboard](https://dashboard.stripe.com/test/apikeys) into `.env` as `STRIPE_SECRET_KEY` and restart the app. The server then pays every deposit with Stripe's own test card. A live key is refused, and it also stops a deployment.


- The amount comes from the saved visit, never from the browser.
- A visit is booked only after the server hears from Stripe that the money arrived. The server asks right after paying, and a webhook does the same if that answer gets lost.
- When the hold runs out or the client changes the slot, the payment is cancelled. If the money still arrives too late, it is refunded.

## Emails

The app sends a confirmation, a note about a moved or cancelled visit, a reminder the day before, news about a freed slot, a link to confirm the address and a link to set a new password.

- With `RESEND_API_KEY` empty, emails are saved as HTML files in `EMAIL_FOLDER` and the path is printed in the terminal. Open the file to click its links. With both empty, nothing is sent and the screens do not promise any email.
- To send for real, put a key from [Resend](https://resend.com/api-keys) into `.env` as `RESEND_API_KEY`. Without your own domain, Resend delivers only to the address of your Resend account.
- To write to anyone, [verify a domain](https://resend.com/domains) and set `EMAIL_FROM`, for example `Okienko <wizyty@your-domain.pl>`.

Emails leave after the response, so a slow mail server does not hold up a booking. A failed attempt is repeated twice with the same idempotency key, so the client does not get two copies. If all three fail, the error goes to the log and the email is lost: there is no queue yet.

When the owner moves a visit in the calendar, the client is told only after the owner presses "Wyślij klientowi ten termin", so trying out a few hours does not send a few emails.

### Reminders

`npm run reminders` writes to everyone who has a visit the next day. Each visit is reminded about once, even when two runs overlap, and an email that could not be sent is tried again on the next run. Moving a visit to another day brings a new reminder.

On Render the Worker from `cloudflare/` starts this every day. Elsewhere nothing starts it by itself, so run it once a day. A scheduler that can only open an address can call `/api/reminders` with the header `Authorization: Bearer <CRON_SECRET>`. Without `CRON_SECRET` in `.env` that address stays off.

## Cancelling and moving

A signed-in client can cancel a visit until it starts, and move it until 24 hours before. The price and the paid deposit stay with a moved visit.

- Cancelling at least 24 hours before gives the whole deposit back to the card. Later the deposit stays with the salon, and the app says so before the client confirms.
- When the owner cancels, the deposit always goes back.
- The refund goes first. If Stripe refuses it, the visit stays, so a client never loses both the visit and the money. Trying again never refunds twice.
- Cancelled visits stay in the database, but they no longer block the slot: the exclusion constraint skips them.

## Waiting for a slot

When no hour fits, a signed-in client picks a day and a part of it on the salon's page and waits. Freed slots show up in "Moje wizyty" with a button that opens the salon with that person and hour already chosen.

- Waiting is possible only when that part of the day is really full. When something is free, the page says which hours, and when nobody works then, it says that too.
- What is free is counted from the current visits each time the page opens, not stored. A slot that somebody else has just taken never shows as free.
- Nothing is held for the people who wait: the first one to book gets the slot.
- With emails on, a cancelled or moved visit sends a message to everyone waiting for that time, as long as they confirmed their address. A slot is announced once, even when two runs overlap, and again only after it was taken in between. Slots freed in other ways, such as longer working hours, are found by the daily `/api/reminders` call.
- Booking that service on that day ends the waiting.
- The owner's calendar shows how many people wait for a day and for what, but not who they are.

## Reviews

A signed-in client can rate a visit with one to five stars and a few words once it ends, or earlier when the salon marks it as finished. There is one review for one visit, and only its author can change or remove it.

- Only a booked visit can be rated, so every rating comes from someone who had a visit there. The visit's id is the primary key of the review, so a double click cannot add a second one.
- The page shows the first name and an initial, never the surname or the email.
- A salon cannot get rid of a bad rating by cancelling the visit afterwards.
- The shared demo accounts cannot publish their own text: the client leaves only stars, and the owner picks one of the ready replies.

The owner replies in the "Opinie" tab, and the reply shows under the review. When the client changes the review, the reply disappears, so it never stands under different words. The reply is saved only if the review is still the one the owner was reading.

## Stripe webhook

The webhook lives at `/api/stripe/webhook` and needs `STRIPE_WEBHOOK_SECRET`. To try it on your computer, use the Stripe CLI, which prints that secret:

```bash
stripe listen --events payment_intent.succeeded --forward-to localhost:3000/api/stripe/webhook
```

## Checks

```bash
npm test
npm run test:db
npm run test:e2e
npm run typecheck
npm run lint
```

`npm run test:db` runs against a separate database, `slotuj_test`.

`npm run test:e2e` builds the app, starts it on port 3100 with its own database, `slotuj_test_e2e`, and clicks through it in Chrome, which has to be installed. It books as a guest on a computer and on a phone, lets two people fight for one slot, cancels a visit with a refund, and takes a new salon from opening to its first employee, rates a past visit, answers a review, and waits for a slot. Payments are the mock-up there and no email is sent.

GitHub runs all of this after every push to `main`.

## Where things are

```text
src/
├── app/         routes
├── components/  shared interface parts
├── data/        demo salons: services, teams, shifts
├── emails/      email templates
├── features/    catalogue, booking, waiting list, reviews, calendar, salon, services, schedule, stats, my-day
├── lib/         dates, time ranges, free start times, Polish plurals
└── server/      database access

prisma/          schema, migrations, demo data
e2e/             browser tests
```

Slot rules live in plain functions without React, so the tests call them directly: `lib/free-starts.ts` lists the start times that fit a shift, `features/booking/availability.ts` lights the windows: each one stands for a stretch of the day and shows the first quarter in it when the visit really fits, `features/calendar/planner.ts` finds conflicts and free gaps, and `features/booking/booking-state.ts` moves a booking from choice to payment. `features/catalogue/catalogue.ts` searches and sorts salons. `features/waitlist/wait.ts` tells whether a part of a day is free, full or closed, for the page and for the server. `server/visits.ts` holds, confirms and releases slots, and `server/payments.ts` decides what happens to a visit and the money. `server/email.ts` sends an email or saves it to a folder, and `server/visit-emails.tsx` decides what it says. `features/calendar/changes.ts` holds the calendar rules, which run in the browser for a quick answer and again on the server before saving. `features/stats/revenue.ts` counts revenue and compares visits with the hours people really worked. `features/salon/plan.ts` works out who works when from shifts, opening hours and leave, and `features/schedule/schedule.ts` finds visits that a change would leave outside working hours.

A visit keeps the name, price and deposit from the moment it was booked, so later changes to the price list do not touch it. Removed services stay in the database for the same reason.

Checking visits and saving a shift are two steps, so `server/salon-lock.ts` keeps bookings out between them. Changing working hours, approving leave or removing someone from the team locks the salon's row for itself, and every booking or move takes a shared lock on the same row. Clients can book side by side, but a booking and a change of hours wait for each other, and whoever comes second checks against what the first one saved. `src/server/salon-lock.db.test.ts` runs both at once, in both orders.

## Next

- Paying deposits out to salons

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, PostgreSQL 16, Prisma 7, Better Auth, Stripe, Resend, Vitest, Playwright.
