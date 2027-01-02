# Manual forward verification (#65)

Use a private persistent local directory outside this checkout, rather than GitHub Actions or Vercel ephemeral disk. The CLI accepts prepared JSON and does not fetch weather data, invent timestamps, run a scheduler, or activate accuracy metrics in the website. The user of the CLI must verify issuance, source identity/rights, observation availability and QC before providing inputs. The local machine clock must be correct. No clock override is exposed. Keep the directory private and backed up.

1. Create an empty directory outside the repository, for example `mkdir -p "$HOME/ww-forward-private"`.
2. Capture a live forecast JSON containing city, stationId, method, issuedAt, validAt, valueC, source and kind ("live"). Times must be canonical UTC ISO strings with milliseconds. Capture BEFORE validAt.

       node eval/forward-cli.mjs capture --journal "$HOME/ww-forward-private" --input forecast.json

3. Retain the returned forecast id. Once a matching actual station reading has become available, prepare observation JSON with city, stationId, validAt, valueC, source, availableAt, kind ("station-observation") and qcPassed (boolean true). Attach once; conflicting values cannot replace earlier records.

       node eval/forward-cli.mjs attach --journal "$HOME/ww-forward-private" --id <forecast-id> --input observation.json

4. Print a private summary. Without independent station qualification it stays unvalidated. An independently reviewed JSON map of city to qualified station IDs may be supplied with `--qualification`. Even then metrics need 200 distinct observed valid hours per city/method/exact decision lead.

       node eval/forward-cli.mjs summary --journal "$HOME/ww-forward-private" --from 2027-01-02T00:00:00.000Z --to 2027-02-01T00:00:00.000Z

Do not treat the synthetic tests or the example dates as real forecast evidence. No live journal has been populated by this PR. Actual scheduled capture, independently acquired observation matching, persistent production storage and maintainer approval remain open. The local filesystem journal is not a tamper-proof audit log. Do not publish local output.
