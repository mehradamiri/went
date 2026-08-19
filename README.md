# Class Pack Tracker

Track prepaid class packs — how many sessions are left, how much of the money
is spent, and which weeks you actually showed up.

Built from the `Class Pack Tracker v2.dc.html` Claude Design canvas: warm paper
ground, one conic ring per pack, and a single button big enough to hit without
looking.

## Stack

- **Next.js 16** (App Router, Server Actions, Turbopack)
- **Prisma 7** with the `@prisma/adapter-pg` driver adapter
- **Prisma Postgres**, deployable to **Prisma Compute** or **Vercel**

## Accounts

Sign-in is email + password. Passwords are hashed with scrypt from node's
standard library — deliberately not bcrypt or argon2, which ship native
binaries that break when a bundle built on macOS runs on Linux.

Session cookies carry an opaque random token; only its SHA-256 hash is stored,
so reading the `Session` table does not let anyone replay a login. Every
mutation re-resolves the caller and scopes its query by `userId`, so a guessed
pack id is never enough to touch another account's data.

## Currency and calendar

Each account picks its own, and both are display-only — no stored amount or
date changes when they are switched.

| Setting | Options |
| --- | --- |
| Currency | US dollar, Euro, **Toman** (تومان, whole units, millions-scale) |
| Calendar | Gregorian, **Jalali** (Solar Hijri, Persian month names) |
| Week starts on | **شنبه / Saturday**, Sunday, Monday, or follow the calendar |

Days are always *stored* as Gregorian ISO date keys. A calendar is a way of
displaying and grouping them, never a storage format, so switching to Jalali
can never rewrite a row. Persian text renders in Vazirmatn, which sits after
Nunito in the font stack so per-glyph fallback picks it up for Arabic-script
characters only.

The Jalali conversion is implemented in `lib/jalali.ts` rather than pulled from
a package, and is covered by `lib/jalali.test.ts` — anchors on known dates plus
a full round trip over every day from 1390 to 1420.

## Screens

| Screen | What it does |
| --- | --- |
| Packs | Every active pack: sessions left, money used, one-tap "I went today" |
| Month | Calendar of attended days, colour-dotted per pack, plus a per-pack rollup |
| Detail | One bubble per session — tap to fill or clear — and the money breakdown |

## Local development

```bash
npm install
cp .env.example .env      # then fill in DATABASE_URL
npx prisma migrate deploy
npm run db:seed           # optional demo packs
npm run dev
```

## Data model

`Pack` holds what was bought (`total` sessions for `price`), plus `prior` for
sessions burned before tracking started. `Session` is one attended class.

The `@@unique([packId, date])` constraint on `Session` is load-bearing: it makes
"I went today" idempotent, so a double-tap or two open tabs cannot spend the
same session twice.

## Testing

```bash
npm test        # calendar and Jalali conversion
npm run typecheck
```

## Deploying

The build runs `prisma generate` first, because the generated client is not
committed.

**Vercel**

```bash
npx vercel deploy --prod
```

**Prisma Compute**

```bash
bunx @prisma/cli@latest app deploy --project <project-id> --branch main --prod
```

Compute builds the bundle locally and uploads it, so a macOS host produces a
bundle that must still run on Linux. `next.config.ts` handles this by tracing
the Linux SWC binary into the output — scoped to the non-Vercel path, since
Vercel builds on Linux already.
