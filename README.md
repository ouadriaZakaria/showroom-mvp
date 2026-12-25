# Showroom MVP

Car showroom management MVP: vehicle inventory, clients and deals.

## Pages

- `/`
- `/auth`
- `/clients`
- `/clients/:id`
- `/deals`
- `/deals/:id`
- `/inventory`
- `/inventory/:id`
- `/inventory/edit/:id`
- `/inventory/new`

## Tech stack

- React
- TypeScript
- Vite
- Tailwind CSS
- TanStack Start
- TanStack Router
- TanStack Query
- Supabase
- Recharts
- Zod
- React Hook Form
- shadcn/ui (Radix UI)

## Data model

Supabase (Postgres) tables:

- `profiles`
- `user_roles`
- `vehicles`
- `clients`
- `deals`
- `deposits`
- `documents`

## Getting started

```bash
git clone https://github.com/ouadriaZakaria/showroom-mvp.git
cd showroom-mvp
npm install
cp .env.example .env   # then fill in the values
npm run dev
```

Environment variables:

- `SUPABASE_PROJECT_ID`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_URL`
- `VITE_SUPABASE_PROJECT_ID`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_URL`

## Scripts

- `npm run dev`
- `npm run build`
- `npm run build:dev`
- `npm run preview`
- `npm run lint`
- `npm run format`

## License

Released under the [MIT License](LICENSE).
