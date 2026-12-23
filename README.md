# slotuj

Appointment booking for barbers, salons and other service businesses. Clients pick a lit window in a building facade, pay a deposit and get a confirmation. The owner sees the whole day and drags visits between people and hours.

Work in progress. Bookings are saved in PostgreSQL: a chosen slot is held for 10 minutes, and a paid visit shows up in the owner's calendar. Calendar changes and finished visits are saved too. Changes to services, shifts and opening hours still live in the browser and reset on reload. Payment and email sending are not there yet.

![Booking page with free slots shown as lit windows](docs/booking.png)

![Owner's calendar with visits and free gaps](docs/calendar.png)

## Screens

| Path | Screen |
|---|---|
| `/` | Demo entry with three roles |
| `/rezerwacja` | Booking: service, person, slot, deposit, confirmation |
| `/rezerwacja/zajety-termin` | The same booking, but someone else takes the slot first |
| `/moj-dzien` | An employee's day, made for a phone |
| `/panel/kalendarz` | Calendar with drag and drop, conflict checks and undo |
| `/panel/uslugi` | Services: prices, deposits, who performs them |
| `/panel/grafik` | Weekly shifts, leave requests, opening hours |
| `/panel/statystyki` | Revenue by day and service, idle hours |
| `/mail` | Preview of the confirmation email |

The interface is in Polish. The salon, the people and the numbers are made up, and the clock is set to 13 January 2027, 12:20.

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

`npm run db:seed` replaces all visits with the demo ones, so run it again whenever you want a clean start.

## Accounts

There are two roles. The owner gets the panel, an employee gets only their own day. Pages and server actions check the role on the server, and nobody can sign up on their own.

The seed creates two demo accounts, `olga@example.com` (owner) and `kuba@example.com` (employee), with the password from `DEMO_PASSWORD`. The demo buttons on the first page sign in to them. Anyone can use those buttons, so leave `DEMO_PASSWORD` empty and skip the seed when the data is real.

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
├── data/        demo salon: services, staff, shifts
├── emails/      confirmation email
├── features/    booking, calendar, services, schedule, stats, my-day
├── lib/         dates, time ranges, free start times, Polish plurals
└── server/      database access

prisma/          schema, migrations, demo data
```

Slot rules live in plain functions without React, so the tests call them directly: `lib/free-starts.ts` lists the start times that fit a shift, `features/calendar/planner.ts` finds conflicts and free gaps, and `features/booking/booking-state.ts` moves a booking from choice to payment. `server/visits.ts` holds, confirms and releases slots. `features/calendar/changes.ts` holds the calendar rules, which run in the browser for a quick answer and again on the server before saving.

## Next

- A database constraint that stops two people from booking the same slot at the same moment. Today the check and the save are two separate steps, so a tie is still possible
- Saving services, shifts and opening hours
- Google sign-in, password reset and accounts for clients
- Stripe in test mode and real confirmation emails

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, PostgreSQL 16, Prisma 7, Better Auth, Vitest.
