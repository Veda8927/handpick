# Handpick

Handpick is a commission-free local marketplace for individual service
professionals. Customers browse and book by verified portfolio, trust badge,
and transparent pricing. Professionals list free and keep 100% of every payment.

The initial pilot focuses on hair stylists in Fort Collins, Colorado. The data
model and access layer are designed to extend to other skilled personal
service categories.

This is a personal side project for portfolio purposes. It is not affiliated
with any company.

## Status

Pre-launch. Local development only. No production deployment, no public users.

## Tech stack

- Next.js 15 (App Router) with React 19 and TypeScript (strict)
- Tailwind CSS 4 and shadcn/ui (Radix primitives)
- Framer Motion, GSAP, Lenis for motion and scroll
- Supabase (PostgreSQL, Auth, Storage) with row-level security
- Upstash Redis for rate limiting
- Resend for transactional email
- Vitest for unit tests, Playwright for end-to-end tests

## Getting started

### Prerequisites

- Node.js 20+
- npm (or pnpm / yarn — lockfile is npm)
- A Supabase project (free tier is fine)
- A Resend account (optional, for email testing)
- An Upstash Redis instance (optional, for rate limit testing)

### Install

```bash
git clone https://github.com/Veda8927/handpick.git
cd handpick
npm install
```

### Configure environment

Copy the example env file and fill in your own values.

```bash
cp .env.example .env.local
```

See [`.env.example`](.env.example) for the full list of required variables.

### Apply the database schema

Run the SQL migrations under `supabase/migrations/` in order against your
Supabase project (via the SQL editor or the Supabase CLI).

### Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Tests

```bash
npm run test:run     # Vitest unit tests
npm run test:e2e     # Playwright end-to-end tests
npm run lint         # ESLint
```

### Optional: seed demo data

The seed scripts read Supabase credentials from `.env.local` and will refuse
to run without them.

```bash
npx tsx scripts/seed-demo.ts
```

## Project structure

```
src/
  app/
    (public)/      Public pages: home, browse, provider profile, booking
    (customer)/    Customer account area
    (provider)/    Provider dashboard
    (admin)/       Admin portal
    api/           Route handlers
  components/      Shared and surface-specific UI components
  lib/             Domain logic, types, helpers
  utils/supabase/  Server, client, and middleware Supabase clients
  config/          App configuration (single source of truth)
supabase/
  migrations/      Ordered SQL migrations
scripts/           One-off scripts (seed data, etc.)
e2e/               Playwright specs
docs/              Design notes
```

## Documentation

- [`docs/UIUX.md`](docs/UIUX.md) — design standards and component guidelines
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — development workflow and coding standards
- [`SECURITY.md`](SECURITY.md) — security disclosure policy
- [`CHANGELOG.md`](CHANGELOG.md) — release notes

## License

Apache License 2.0. See [`LICENSE`](LICENSE).
