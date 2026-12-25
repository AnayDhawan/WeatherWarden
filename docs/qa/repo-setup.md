# GitHub repo setup (W1-35)

Checked 2026-12-25 against `AnayDhawan/WeatherWarden` (public). Nothing in section 2 has been run: each command waits for the owner's yes.

## 1. What exists

| Item | State |
|---|---|
| Labels | Present: `owner-anay`, `owner-satvik`, `owner-yash`, `owner-ayan`, `area-ui`, `area-data`, `area-api`, `area-qa`, `area-docs`, `phase-1`, `public-launch`, plus GitHub's defaults (`help wanted`, `good first issue`, `bug`, ...) |
| Milestones | `phase-1-launch` only (15 open, 25 closed of 40). The issue text says three phases; the owner asked for Phase 1 only, so no other milestone was made |
| Issue forms | `bug_report`, `data_correction`, `feature_request`, `new_city`. `config.yml` holds only `blank_issues_enabled: true`: no contact links |
| Pull request template, `CONTRIBUTING.md`, `SECURITY.md` | Present |
| CI | `ci.yml` enabled, jobs `web` and `secret scan`, both green on `main` |
| Secret scanning and push protection | Enabled |
| Branch protection on `main` | None |
| Private vulnerability reporting | **Off.** `SECURITY.md` tells people to use "Report a vulnerability" on the Security tab, which does not exist while this is off |
| Merge methods | Merge commit, squash and rebase all allowed |
| Project board | None. This token cannot list or make one (missing `project` scope) |
| `CODEOWNERS` | Left as it was (`.github/CODEOWNERS.disabled`, one line, `* @AnayDhawan`). No handles were given for Ayan, Satvik or Yash |

## 2. Commands to approve

Bash syntax. Run from any folder.

### 2.1 Private vulnerability reporting (fixes the dead instruction in SECURITY.md)

```bash
gh api -X PUT repos/AnayDhawan/WeatherWarden/private-vulnerability-reporting
```

### 2.2 Branch protection on `main`, requiring the CI checks

```bash
gh api -X PUT repos/AnayDhawan/WeatherWarden/branches/main/protection \
  -F "required_status_checks[strict]=false" \
  -f "required_status_checks[contexts][]=web" \
  -f "required_status_checks[contexts][]=secret scan" \
  -F "enforce_admins=false" \
  -F "required_pull_request_reviews=null" \
  -F "restrictions=null" \
  -F "allow_force_pushes=false" \
  -F "allow_deletions=false"
```

- Effect: nobody can force-push or delete `main`; a commit has to pass `web` and `secret scan` before it can land through a pull request.
- `enforce_admins=false` keeps the owner able to push straight to `main`, which this phase's commit-per-issue workflow relies on. Non-admin collaborators go through pull requests.
- Variant with one required review: replace `required_pull_request_reviews=null` with `-F "required_pull_request_reviews[required_approving_review_count]=1"`. With `enforce_admins=false` the owner can still bypass it.

### 2.3 Project board

Needs a one-time login step by the owner (opens a browser):

```bash
gh auth refresh -s project
gh project create --owner AnayDhawan --title "WeatherWarden Phase 1"
# note the number it prints, N
gh project link N --owner AnayDhawan --repo AnayDhawan/WeatherWarden
gh issue list -R AnayDhawan/WeatherWarden --milestone phase-1-launch --state all --limit 100 --json url --jq '.[].url' \
  | xargs -I{} gh project item-add N --owner AnayDhawan --url {}
```

### 2.4 Merge methods (optional, stops the email problem in the audit)

```bash
gh api -X PATCH repos/AnayDhawan/WeatherWarden \
  -F allow_rebase_merge=false -F allow_merge_commit=false -F allow_squash_merge=true
```

A rebase merge copies the merger's primary email into every commit as committer (see `docs/qa/pre-public-audit.md`, finding 2). A squash merge does not. Also in the owner's GitHub account settings, Emails: tick "Keep my email addresses private" and "Block command line pushes that expose my email" (web page only, no command).

### 2.5 Dependabot alerts and security updates (optional)

```bash
gh api -X PUT repos/AnayDhawan/WeatherWarden/vulnerability-alerts
gh api -X PUT repos/AnayDhawan/WeatherWarden/automated-security-fixes
```

`dependabot.yml.disabled` stays disabled.

## 3. Not done, outside this seat's folders

- `.github/ISSUE_TEMPLATE/config.yml`: set `blank_issues_enabled: false` and add a `contact_links` entry pointing at the security advisory page, so reports land in the right place. Needs the owner of `.github/` to approve the edit.
- `.github/README.md` still says the workflows are "switched off"; `ci.yml` is now on.
- CODEOWNERS: send the handles for Ayan, Satvik and Yash and it can be enabled with real owners.
