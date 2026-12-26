# Sinema Arşivi

A digital archive of more than 3,000 cult films, in Turkish and English: [sinemaarsivi.com](https://sinemaarsivi.com).

![Home page: Hong Kong New Wave on a full-screen hero, with one of its films, its summary and a counter](.github/readme/home.webp)

## Features

- Film pages with credits, trailers, tags and similar films.
- Film movements with their histories, and themed collections.
- Pages for directors and recurring cast members.
- An archive you can filter by genre, theme, country, decade and language. Filters are kept in the URL, so you can share any view.
- Search by film title or director (press `/`), or open a random film.
- A poster exhibition for the movement on the home page.
- Nostalgia mode, which shows the site in grayscale with film grain.

![Film page for Stalker (1979): title, tags, summary and credits over the blurred poster](.github/readme/film.webp)

## Tech stack

| Category     | Technology                                                                  |
| ------------ | --------------------------------------------------------------------------- |
| Framework    | [Next.js 16](https://nextjs.org) (static export) and React 19               |
| Language     | [TypeScript](https://www.typescriptlang.org)                                |
| Styling      | [Tailwind CSS 4](https://tailwindcss.com)                                   |
| Search       | [Fuse.js](https://www.fusejs.io)                                            |
| Data sources | [TMDB](https://www.themoviedb.org) and [Wikidata](https://www.wikidata.org) |
| Tests        | [Vitest](https://vitest.dev) and [Playwright](https://playwright.dev)       |
| Hosting      | [Vercel](https://vercel.com)                                                |

## Getting started

Requires Node.js 24 and pnpm 12 (`corepack enable` picks up the pinned version).

```sh
cp .env.example .env.local
pnpm install
pnpm dev
```

The film data is in the repository, so the site runs without a TMDB token.

## Tests and build

```sh
pnpm lint       # ESLint and Prettier
pnpm typecheck  # TypeScript
pnpm test       # unit tests
pnpm build      # static site in out/
pnpm e2e        # Playwright tests against out/, run pnpm build first
```

## Updating the data

Both commands need a `TMDB_ACCESS_TOKEN` in `.env.local`.

```sh
pnpm data:refresh  # update the films already in the archive
pnpm data:import   # re-read the source lists, can add films
```

## Deployment

Vercel deploys every push to `main` and creates a preview for each pull request.

## Data sources

Films are selected from published lists, such as Wikipedia's "List of cult films". Film data comes from TMDB and Wikidata.

This product uses the TMDB API but is not endorsed or certified by TMDB.

## License

The code is under the [MIT license](LICENSE). Film data in `data/` is subject to the terms of TMDB and Wikidata.
