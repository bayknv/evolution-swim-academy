# Evolution Swim Academy

A swim-training schedule, registration flow, and coach dashboard built for Ilya's academy.

**Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS, and Supabase.

## Run locally

Use Node.js 24 and npm. Create a Supabase project, then run `db/supabase.sql` in its SQL editor. Set `ESA_OWNER`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_KEY` in a local `.env.local` file and keep that file out of Git. Then run:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. The app needs its Supabase settings to sign in and save data. This repository contains source only: customer setup notes, customer data, and deployment configuration are not included. Do not use real participant data until access controls, privacy, and retention are configured for the academy.
