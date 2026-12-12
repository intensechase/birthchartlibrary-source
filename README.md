# Birth Chart Library: source code

This is the source code for [birthchartlibrary.com](https://birthchartlibrary.com), a free natal chart calculator and celebrity chart archive.

It's published here because the site uses the [Swiss Ephemeris](https://www.astro.com/swisseph/) (through `sweph-wasm`), which is licensed under the GNU Affero General Public License v3. The AGPL asks that anyone who uses the site over a network can get its source, so this repository holds the code running on the site.

## What's here

- A Next.js (Pages Router) app in TypeScript, with Tailwind CSS
- Chart calculation: `lib/swisseph/`
- Database migrations (PostgreSQL): `migrations/`
- `data/`: the couples list and the two sitemap lists the site reads

The database contents (written content, celebrity records, user accounts) are not included.

## License

Everything in this repository is under the GNU AGPL v3, with no exceptions. See [LICENSE](LICENSE) and [NOTICE](NOTICE).

The site's written content (readings, articles, bios and other prose) lives in its database, not in this repository.

## Running it

You need Node.js 20+, PostgreSQL, and the environment variables listed in `.env.example`.

```
npm install
npm run dev
```

## Contact

librarian@birthchartlibrary.com
