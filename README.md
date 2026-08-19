# Class Pack Tracker

Track prepaid class packs — how many sessions are left, how much of the money
is spent, and which weeks you actually showed up.

Built from the `Class Pack Tracker v2.dc.html` Claude Design canvas: warm paper
ground, one conic ring per pack, and a single button big enough to hit without
looking.

## Stack

- **Next.js 16** (App Router, Server Actions, Turbopack)
- **Prisma 7** with the `@prisma/adapter-pg` driver adapter
- **Prisma Postgres**, deployed on **Prisma Compute**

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

## Deploying

```bash
bunx @prisma/cli@latest app deploy --project <project-id> --branch main
```

The build runs `prisma generate` first, because the generated client is not
committed.
