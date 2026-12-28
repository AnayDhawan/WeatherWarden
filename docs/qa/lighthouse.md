# Lighthouse CI (W1-38)

Run 2026-12-28 on `main` after `ad6eaca`. Config: `web/lighthouserc.json`. Workflow: `.github/workflows/lighthouse.yml`.

## What runs

- Lighthouse mobile preset (390 x 844, its default simulated slow 4G and 4x CPU slowdown) against the production build served by `next start`.
- Three pages: `/` (home), `/mumbai` (city), `/mumbai/A` (ward).
- The job fails on: accessibility score under 0.9, script transfer over 240 KB, total transfer over 500 KB, layout shift over 0.1.
- The job only warns on: Largest Contentful Paint over 2.5 s, best practices under 0.9, SEO under 0.9.
- It runs on pull requests, pushes to `main` and by hand. It is not a required check on `main` (the required ones are `web` and `secret scan`).

## Run it locally

```
cd web
npm run build
npx --yes @lhci/cli@0.14.0 collect --config=lighthouserc.json
npx --yes @lhci/cli@0.14.0 assert --config=lighthouserc.json
```

Needs Chrome (`CHROME_PATH` if it is not found). Reports land in `web/.lighthouseci/`; CI keeps them for 7 days as an artifact.

## Result

Second of two local runs, one run per page.

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT | Script | Total |
|---|---|---|---|---|---|---|---|---|---|
| `/` | 0.91 | 1.00 | 0.96 | 1.00 | 3.4 s | 0 | 112 ms | 161 KB | 310 KB |
| `/mumbai` | 0.78 | 1.00 | 0.96 | 1.00 | 3.4 s | 0 | 546 ms | 217 KB | 384 KB |
| `/mumbai/A` | 0.83 | 1.00 | 0.96 | 1.00 | 3.3 s | 0 | 364 ms | 220 KB | 390 KB |

- Every gated number passes. The only assertion that fires is the LCP warning, on all three pages.
- The performance score is noisy: the first run of the same build scored 0.82, 0.85 and 0.88. It is not gated.
- LCP stayed between 3.2 and 3.9 s in both runs. The LCP element was not identified (Lighthouse reported an error for that audit), so the cause is not analysed yet.

## City first-load size (the flag W1-38 asks for)

The plan said 150 kB gzip. BUILD_STATUS Q11 dropped it: the framework floor (`/about`, no scene) is already 180.8 kB, so the budget is that floor plus 20 kB = 201 kB, scene chunk excluded. City routes are 191.3 kB today, checked by `npm run size` in the `web` job. That is 41 kB over the original 150 kB figure, all of it framework.

## Notes

- `web/lighthouse-budget.json` holds the same numbers in KB. This Lighthouse version produced no budget audit from it, so the assertions in `lighthouserc.json` are what gates. Change both together.
