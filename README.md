# My Wardrobe

A personal-use, mobile-first web app for keeping track of clothes, what gets worn and which
outfits work.

## Features

- **Today** – log what you're wearing from this week's pieces or by searching, rate recent outfits,
  get an AI outfit suggestion based on the weather
- **Items** – photos, categories, brand, price and tags, with one search and filter control;
  wear history, cost per wear, archiving
- **Outfits** – build from your items, rate them, "wear this today"
- **Stats and calendar** – most and least worn, spending, what was worn on which day
- **AI analysis** – new item photos get a description and attributes, which you can correct

## Tech stack

React 19, TypeScript, React Router 7, CSS Modules, Base UI, Vite, Biome and pnpm. Data, photos,
sign-in (email code) and AI processing run on Supabase (Postgres, Storage, Auth, Edge Functions)
with OpenAI. Deployed on Netlify.

## Getting started

You need Node.js 24 (see `.nvmrc`), pnpm and a Supabase project.

```bash
pnpm install
cp .env.example .env   # fill in the Supabase values
pnpm dev               # http://localhost:5173
pnpm dev:mobile        # also reachable from a phone on the same network
```

```bash
pnpm build      # type check and production build
pnpm lint       # check
pnpm lint:fix   # fix
```

Database migrations, Edge Functions, architecture and design notes are in [CLAUDE.md](CLAUDE.md).
