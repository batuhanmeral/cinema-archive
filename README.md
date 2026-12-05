# Sinema Arşivi

A bilingual (Turkish/English) digital archive of cult films, built as a static website: [sinemaarsivi.com](https://sinemaarsivi.com).

Film membership comes from published lists (Wikipedia's "List of cult films" and film-movement sources); film data comes from TMDB and Wikidata.

This product uses the TMDB API but is not endorsed or certified by TMDB.

## Features

- Film pages with credits, trailers, tags and similar films.
- Movement histories, collection descriptions and a weekly rotating home page.
- Enter the weekly poster exhibition, browse the featured movement with arrow keys or a swipe, and inspect each poster for film notes.
- Person pages for directors and recurring cast members, with film credits and related people. Directors with at least three archive films have biographies in both languages.
- A directors index ordered by number of archive films.
- An archive of every film, filtered by genre, theme, country, decade and language, sorted by year, title or popularity; the filters live in the URL, so any view can be shared.
- Site search in the navbar (press "/"). Find films by Turkish, English or original title or by director, and open people, movements and collections directly.
- A "Random film" button that opens a film page at random.
- Nostalgia mode shows the archive in grayscale with a vignette and film grain. Your browser remembers the setting.
- Cinema cuts between views: pages fade through black, films on the home page change with a wipe, and "Random film" opens with an iris. With reduced motion turned on, everything changes instantly.
- A sitemap of every page in both languages, with language alternates, and a `robots.txt` that points search engines to it.

## Development

Requires Node.js 24 and pnpm 12 (`corepack enable` picks up the pinned version). Copy `.env.example` to `.env.local` and fill it in.

```sh
pnpm install
pnpm dev        # local development server
pnpm test       # unit tests
pnpm lint       # ESLint and Prettier
pnpm typecheck  # TypeScript
pnpm build      # static export into out/
pnpm e2e        # Playwright end-to-end tests against out/ (run pnpm build first)
```

After a deployment, `SMOKE_URL=https://sinemaarsivi.com pnpm exec playwright test e2e/smoke.spec.ts --project=desktop` checks the live site: status codes, security headers, the `www` redirect, analytics, the redirects from old collection addresses, `robots.txt` and the sitemap.

## Data

The site is built only from the JSON files in `data/`. Two commands write them; both need `TMDB_ACCESS_TOKEN` in `.env.local`.

- `pnpm data:import` is the list update. It re-reads the cult list, the movement sources and the collection rules, so it can add films and change movements and collections. Its HTTP responses are cached in `.cache/http`; `pnpm data:import --fresh` bypasses the cache.
- `pnpm data:refresh` is the monthly refresh. It updates the TMDB and Wikidata data of the films already on the site and never changes which films, movements or collections exist. It never uses the HTTP cache.

## Deployment

Every merge to `main` deploys to Vercel at [sinemaarsivi.com](https://sinemaarsivi.com); pull requests get preview deployments. On the 1st of each month a GitHub Actions workflow runs the data refresh and opens a pull request that merges itself once the required checks pass. It needs two GitHub environments limited to `main`: `data-refresh` with the secret `TMDB_ACCESS_TOKEN`, and `data-publish` with the secret `REFRESH_APP_PRIVATE_KEY` and the variable `REFRESH_APP_CLIENT_ID` of the GitHub App that opens the pull request.

## Screenshots

![Home page: the movement of the week on a full-screen hero, with one of its films, its summary and a counter](.github/readme/home.webp)

The home page shows the movement of the week, one film at a time.

![Film page for Stalker (1979): title, tags, summary and credits over the blurred poster](.github/readme/film.webp)

A film page with its tags, summary and credits.

## License

MIT, see [`LICENSE`](LICENSE). Film data in `data/` comes from TMDB and Wikidata and is subject to their terms.
