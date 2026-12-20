# Contributing to WeatherWarden

Thanks for wanting to help. Small, focused pull requests are easiest to review.

## Good first places to help

- **A local look at a city scene.** If you know one of the 16 cities, tell us whether its scene looks right: what is drawn wrongly, what is missing, what would look odd to someone who lives there. Open an issue with the city's name in the title. No code needed.
- **A data correction.** If a number on a city page looks wrong, use the "Data correction" issue form and include a source link.
- **A new city.** Use the "New city" issue form first, so we can check that sources exist before any code is written.
- Issues labelled `good first issue` or `help wanted`.

## Set up

Needs Node 24 (see `.nvmrc`). Everything runs from `web/`:

```bash
cd web
npm ci
npm run dev
```

`docs/DEV_SETUP.md` has the full command list and the optional environment variables. No API key is needed to run the site: pages read a recorded sample of the data.

## Before you open a pull request

Run these from `web/` and make sure each one passes:

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
npm run sync:check
npm run size
bash ../scripts/check-rebrand.sh
```

For a change you can see, add screenshots of the page in both themes (night and day) at a desktop width and at 390 px.

## Rules the project keeps

- **No invented data.** Every number on a page comes from a source or a test fixture, carries its source and its data date, and says whether it was measured or modelled. If a value is unknown, the page says so.
- **Ward pages never show ward-level numbers we do not have.** They show city-level values and say so.
- **Copy is not written yet.** Text blocks that are not labels or numbers show "Placeholder: final copy not written yet." Do not fill them in a code pull request.
- **Scenes never show people, flags, text or signs.** Vehicles stay on roads and boats on water; the tests in `web/src/scenes/motion/paths.test.ts` check this.
- **Brand files and city config are edited at the source.** Change `brand/` or `config/`, then run `npm run sync`. Never edit the copies in `web/public/`, `web/generated/` or `web/tokens.css` by hand.
- **`web/` never reads files outside itself.** It is the deploy root.
- **No secrets in the repo.** Keys stay in environment variables on the server. `.env.example` lists the names only.

## Commit messages and pull requests

Write what changed and why in plain words. Link the issue the pull request closes, one `Closes #n` per issue. Fill in the pull request checklist.

## Licence of your contribution

By opening a pull request you agree that your contribution is licensed under the same terms as the files it changes: Apache-2.0 for code, CC BY 4.0 for files in `design/` and `brand/`.

## Conduct

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
