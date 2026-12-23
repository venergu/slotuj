# slotuj

Appointment booking for barbers, salons and other service businesses. Clients pick a lit window in a building facade, pay a deposit and get a confirmation. The owner sees the whole day and drags visits between people and hours.

Work in progress. The interface runs on demo data in the browser. There is no database, login, payment or email sending yet, and a page reload resets every change.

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

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Checks:

```bash
npm test
npm run typecheck
npm run lint
```

## Where things are

```text
src/
├── app/         routes
├── components/  shared interface parts
├── data/        demo salon: services, staff, shifts
├── emails/      confirmation email
├── features/    booking, calendar, services, schedule, stats, my-day
└── lib/         dates, time ranges, free start times, Polish plurals
```

Slot rules live in plain functions without React, so the tests call them directly: `lib/free-starts.ts` lists the start times that fit a shift, `features/calendar/planner.ts` finds conflicts and free gaps, and `features/booking/booking-state.ts` moves a booking from choice to payment.

## Next

- PostgreSQL, with a constraint that stops two people from booking the same slot at the same moment
- Accounts for the owner, employees and clients
- Stripe in test mode and real confirmation emails

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Vitest.
