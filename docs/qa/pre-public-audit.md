# Pre-public audit (W1-34)

Run 2026-12-25 on `main` at `853f6e1`. The repo was already public when this ran, so it audits what is tracked and the full history (33 commits on `main`, 64 counting local branches).

Method: a script walked `git ls-files` and every added line in `git log --all -p`, and checked the owner's own env values (hashed in memory, never printed) against both. `scripts/check-rebrand.sh` covers old names. Gitleaks now runs in CI on the full history (job `secret scan` in `.github/workflows/ci.yml`).

## Results

| Check | Tracked files | History |
|---|---|---|
| `.env*` other than `.env.example` | none | none |
| `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.jks`, credential files | none | none |
| Private key blocks, AWS, GitHub, Google, Slack, OpenAI-style keys, JWTs | none | none |
| Quoted `key`, `secret`, `token`, `password` assignments | none | none |
| URLs with a password in them | none | none |
| The owner's real env values (OpenAQ, AirNow, data.gov.sg, Met Office, Upstash) | none | none |
| Local paths (`C:\Users\...`, `/Users/...`, `/home/...`) | none | none |
| Old brand names outside the allowlist | 0 (172 hits, all allowlisted) | not scanned |
| Personal emails | 1 address, see finding 1 | 1 address in commit text, 2 in commit metadata, see findings 1 and 2 |

Size: 1,342 tracked files, 42.5 MB (data 18.7 MB, brand 15.9 MB, web 4.4 MB, design 2.1 MB). The packed `.git` is about 1.5 MB. Largest files: `data/slumClusters.geojson` 3.4 MB, `data/cache/ne_10m_land.zip` 3.3 MB, two hero SVGs 1.3 MB each. Nothing is near GitHub's 50 MB warning.

`.gitignore` covers `.env*`, `*.pem`, `*.key`, `secrets/`, `_drafts/`, `_to_delete/`, `_kit_new/`, `_shots/`, `.claude/`, logs and build output. No scratch folder at the repo root is untracked and unignored.

## Findings

Nothing was rewritten. History is untouched.

1. **Owner email in `CODE_OF_CONDUCT.md`** (`dhawansanay@gmail.com`, added in the first commit). Put there on purpose as the conduct contact, so it is public by choice.
2. **Git commit metadata carries two personal emails.**
   - 30 commits (the merged Yash pull request) have the owner's address as committer: GitHub's "rebase and merge" used the account's primary email instead of the private `...@users.noreply.github.com` one.
   - The same 30 commits have `yashkewlani2020@gmail.com` as author. That is Yash's own commit identity, as it is in any repository he contributes to.
   - Removing either needs a history rewrite, which this audit does not do. Decision for the owner.
   - Prevent more: GitHub settings, Emails, tick "Keep my email addresses private" and "Block command line pushes that expose my email"; merge with squash instead of rebase when the committer email matters.
3. **`cli@0.14.0`** in `.github/workflows/lighthouse.yml.disabled` is the Lighthouse CI package version, not an email.

## Gitleaks licence note

`gitleaks/gitleaks-action` is free for repositories owned by a personal account, which this one is (`AnayDhawan/WeatherWarden`). If the repo moves to an organisation, the job needs a `GITLEAKS_LICENSE` secret, or the step should run the MIT-licensed gitleaks binary instead.

## Not covered

- Third-party licences of the data files (see `THIRD_PARTY.md`, rows marked "confirm before reuse").
- Secrets that do not match a pattern. Gitleaks in CI is the second net.
- Anything pushed from a branch other than `main`: none exist on the remote.
