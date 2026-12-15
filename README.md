# Birth Chart Library: source code

This is the source code for [birthchartlibrary.com](https://birthchartlibrary.com), a free natal chart calculator and celebrity chart archive.

It's published here because the site uses the [Swiss Ephemeris](https://www.astro.com/swisseph/) (through `sweph-wasm`), which is licensed under the GNU Affero General Public License v3. The AGPL asks that anyone who uses the site over a network can get its source, so this repository holds the code running on the site.

## What's here

- A Next.js (Pages Router) app in TypeScript, with Tailwind CSS
- Chart calculation: `lib/swisseph/` and `scripts/` (see below)
- Database migrations (PostgreSQL): `migrations/`
- `data/`: the couples list and the two sitemap lists the site reads

The database contents (written content, celebrity records, user accounts) are not included.

## Chart calculation (Swiss Ephemeris)

Every chart on the site is calculated with the Swiss Ephemeris. All the code that does it is here:

- `lib/swisseph/calculate.ts`: the calculation itself (planets, houses, angles, nodes, Lilith, Chiron). It calls the Swiss Ephemeris through `sweph-wasm`.
- `lib/swisseph/wasm-data.ts`: the Swiss Ephemeris compiled to WebAssembly. It is the file `dist/wasm/swisseph.wasm` from the `sweph-wasm` npm package, version 2.6.9 (AGPL-3.0), byte for byte, encoded so it can be bundled. Source of that package:
  https://github.com/ptprashanttripathi/sweph-wasm
  It is built from the Swiss Ephemeris by Astrodienst:
  https://github.com/aloistr/swisseph
- `lib/swisseph/ephe-data.ts`, `ephe-data-00.ts`: the Swiss Ephemeris data files `seas_18.se1`, `seas_12.se1` and `seas_00.se1` from the same package (`dist/ephe/`), encoded for bundling.
- `lib/swisseph/buildChart.ts`, `compare.ts`, `synastry*.ts`, `transits.ts`, `daily-sky.ts`, `weekly-sky.ts`, `overlays.ts`: charts for a reader, chart comparisons, and the sky pages, all built on `calculate.ts`.
- `scripts/`: the scripts that calculate and store the celebrity charts (`recompute-charts.ts`, `calculate-missing-charts.ts`, `import-wikidata.ts`, `discover-by-date.ts`, `import-discovered-celebrities.ts`, `adb-import.ts`, `adb-apply.ts`, `seed-pg.ts`, `fix-lilith-mean.ts`), plus `sky-events.ts`, `synastry-calibrate.ts`, and `site-check/day-signs.ts`.

The copy is updated automatically every time the site is deployed, and the deploy fails if a script that uses the Swiss Ephemeris is missing from it.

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
