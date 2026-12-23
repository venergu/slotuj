# slotuj

One place to book a barber, a hairdresser, a beautician, nails or a massage. Clients search the salons, pick a lit window in a building facade, pay a deposit and get a confirmation. The owner of a salon sees the whole day and drags visits between people and hours.

Work in progress. Bookings are saved in PostgreSQL: a chosen slot is held for 10 minutes, and a paid visit shows up in the owner's calendar. When two people pick the same slot at the same moment, a PostgreSQL exclusion constraint lets only one of them in. Services, shifts, opening hours and leave are saved too, and they decide which slots clients see. The deposit is paid by card through Stripe in test mode. The statistics are counted from the saved visits. Emails are not sent yet.

![Catalogue of salons, where lit windows are free slots](docs/catalogue.png)

![Booking page with free slots shown as lit windows](docs/booking.png)

![Owner's calendar with visits and free gaps](docs/calendar.png)

## Screens

| Path | Screen |
|---|---|
| `/` | Catalogue: search by service, salon or street, filter by kind and city |
| `/salon/[salon]` | Booking in one salon: service, person, slot, deposit, confirmation |
| `/salon/[salon]/zajety-termin` | The same booking, but someone else takes the slot first |
| `/demo` | Demo entry with three roles |
| `/rejestracja`, `/logowanie` | Creating a client account and signing in |
| `/konto` | A client's visits, cancelling them, and the password |
| `/konto/przeloz/[visit]` | Moving a visit to another slot or person |
| `/moj-dzien` | An employee's day, made for a phone |
| `/moj-dzien/grafik` | Their shifts for this week and the next |
| `/moj-dzien/urlop` | Asking for leave and following the answer |
| `/panel/kalendarz` | Calendar with drag and drop, conflict checks and undo |
| `/panel/uslugi` | Services: prices, deposits, who performs them |
| `/panel/grafik` | Weekly shifts, leave requests, opening hours |
| `/panel/statystyki` | Revenue by day and service and idle hours, for any past month |
| `/mail` | Preview of the confirmation email |

The interface is in Polish. The ten salons, the people and the numbers are made up, and the clock is set to 13 January 2027, 12:20.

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

`npm run db:seed` replaces all salons, visits, services, shifts, opening hours and leave with the demo ones, so run it again whenever you want a clean start.

## Salons

Every salon has its own team, price list, opening hours and visits. The catalogue sorts salons by the nearest free slot, and when you search for a service, it counts only slots for that service. A click opens the salon with that service and slot already chosen.

An owner or an employee belongs to one salon, and that link is kept on the account in the database, never sent from the browser. Every query and every change in the panel is limited to that salon. `src/server/salons.db.test.ts` checks that one salon cannot read or change anything in another.

## Accounts

There are three roles. The owner gets the panel of their salon, an employee gets only their own day, shifts and leave, and a client gets their own visits. Anyone can sign up, always as a client: the role cannot be sent from the browser. Clients can still book without an account.

Signing in sets two `httpOnly` cookies:

- a session token kept in PostgreSQL, so signing out or changing the password ends it at once
- a signed JWT that lives for five minutes and is renewed from that session

`src/proxy.ts` uses the JWT to turn visitors away before a page renders, without asking the database. Pages and server actions then check the session and the role in the database, so a copied JWT gives no data after signing out.

A client sees visits booked while signed in. Visits with the same email but no account are not added, because emails are not verified yet.

The seed creates two demo accounts, `olga@example.com` (owner) and `kuba@example.com` (employee), with the password from `DEMO_PASSWORD`. Both work at Zakład Brzytwa. The demo buttons at `/demo` sign in to them. Anyone can use those buttons, so leave `DEMO_PASSWORD` empty and skip the seed when the data is real.

## Payments

Without Stripe keys the payment step is a mock-up: the card is a sample and nothing leaves the app. To pay through Stripe, copy the two test keys from the [Stripe dashboard](https://dashboard.stripe.com/test/apikeys) into `.env` as `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY`, restart the app and use the card `4242 4242 4242 4242`. The app refuses live keys.

- The amount comes from the saved visit, never from the browser.
- A visit is booked only after the server hears from Stripe that the money arrived. The browser asks for that right after paying, and a webhook does the same when the client closes the page.
- When the hold runs out or the client changes the slot, the payment is cancelled. If the money still arrives too late, it is refunded.

## Cancelling and moving

A signed-in client can cancel a visit until it starts, and move it until 24 hours before. The price and the paid deposit stay with a moved visit.

- Cancelling at least 24 hours before gives the whole deposit back to the card. Later the deposit stays with the salon, and the app says so before the client confirms.
- When the owner cancels, the deposit always goes back.
- The refund goes first. If Stripe refuses it, the visit stays, so a client never loses both the visit and the money. Trying again never refunds twice.
- Cancelled visits stay in the database, but they no longer block the slot: the exclusion constraint skips them.

## Stripe webhook

The webhook lives at `/api/stripe/webhook` and needs `STRIPE_WEBHOOK_SECRET`. To try it on your computer, use the Stripe CLI, which prints that secret:

```bash
stripe listen --events payment_intent.succeeded --forward-to localhost:3000/api/stripe/webhook
```

## Checks

```bash
npm test
npm run test:db
npm run typecheck
npm run lint
```

`npm run test:db` runs against a separate database, `slotuj_test`.

## Where things are

```text
src/
├── app/         routes
├── components/  shared interface parts
├── data/        demo salons: services, teams, shifts
├── emails/      confirmation email
├── features/    catalogue, booking, calendar, salon, services, schedule, stats, my-day
├── lib/         dates, time ranges, free start times, Polish plurals
└── server/      database access

prisma/          schema, migrations, demo data
```

Slot rules live in plain functions without React, so the tests call them directly: `lib/free-starts.ts` lists the start times that fit a shift, `features/calendar/planner.ts` finds conflicts and free gaps, and `features/booking/booking-state.ts` moves a booking from choice to payment. `features/catalogue/catalogue.ts` searches and sorts salons. `server/visits.ts` holds, confirms and releases slots, and `server/payments.ts` decides what happens to a visit and the money. `features/calendar/changes.ts` holds the calendar rules, which run in the browser for a quick answer and again on the server before saving. `features/stats/revenue.ts` counts revenue and compares visits with the hours people really worked. `features/salon/plan.ts` works out who works when from shifts, opening hours and leave, and `features/schedule/schedule.ts` finds visits that a change would leave outside working hours.

A visit keeps the name, price and deposit from the moment it was booked, so later changes to the price list do not touch it. Removed services stay in the database for the same reason.

One known gap: checking visits and saving a shift are two steps, so a client who books in that same instant can end up outside the new shift.

## Next

- Closing the gap between changing a shift and booking at the same moment
- Opening your own salon and managing its team
- Email verification, password reset and Google sign-in
- Real confirmation emails

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, PostgreSQL 16, Prisma 7, Better Auth, Stripe, Vitest.
