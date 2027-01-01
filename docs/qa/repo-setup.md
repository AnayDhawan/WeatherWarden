# GitHub repo setup (W1-35)

Checked 2026-12-31 against `AnayDhawan/WeatherWarden` (public), after the owner's `gh auth refresh -s project` and the project board setup on 2026-12-30. Read-only checks use this seat's token; items that need admin are marked as having been set by the owner.

## 1. What exists

| Item | State |
|---|---|
| Labels | `accessibility`, `area-api`, `area-data`, `area-docs`, `area-qa`, `area-ui`, `do-last`, `documentation`, `enhancement`, `human-task`, `owner-anay`, `owner-ayan`, `owner-satvik`, `owner-yash`, `performance`, `phase-1`, `phase-2`, `public-launch`, `usability`, plus GitHub's defaults |
| Milestones | Three, one per phase: `phase-1-launch` (8 open, 59 closed), `phase-2-depth` (30 open, 12 closed), `phase-3-desktop` (0 open, 0 closed) |
| Issue forms | `bug_report`, `data_correction`, `feature_request`, `new_city`. `config.yml` has `blank_issues_enabled: true` and two contact links: security advisories and the FAQ |
| Pull request template, `CONTRIBUTING.md`, `SECURITY.md` | Present |
| CI | `ci.yml` enabled on push and pull requests to `main`: jobs `web`, `mcp server`, `client libraries`, `secret scan`, `workflow lint` |
| Branch protection on `main` | Set by the owner (issue #35 closing comment, 2026-12-30): requires `web` and `secret scan`. Not readable with this seat's token (needs admin) |
| Private vulnerability reporting | Enabled (checked 2026-12-31) |
| Project board | Up (owner comment on #35, 2026-12-30): https://github.com/users/AnayDhawan/projects/1, private, 67 open issues, fields `Owner` and `Status`, `Milestone` shows the phase. Not readable with this seat's token (no `project` scope) |
| Secret scanning and push protection | Enabled (checked 2026-12-25, not re-read) |
| Merge methods | Not re-read (needs admin). Last checked 2026-12-25: merge commit, squash and rebase all allowed |
| Dependabot alerts and security updates | Not checked (needs admin). `dependabot.yml.disabled` stays disabled |
| `CODEOWNERS` | Enabled and split per area (2027-01-01): `.github/CODEOWNERS` keeps `@AnayDhawan` on every line and adds Yash, Satvik or Ayan by folder. The three handles are not collaborators yet, so GitHub asks only the owner for review until they get write access. The earlier `.disabled` copy is still beside it |

## 2. Optional owner steps left

Bash syntax. Run from any folder. These are the only items from the earlier list that have not been confirmed as done.

### 2.1 Merge methods (stops the email problem in the audit)

```bash
gh api -X PATCH repos/AnayDhawan/WeatherWarden \
  -F allow_rebase_merge=false -F allow_merge_commit=false -F allow_squash_merge=true
```

A rebase merge copies the merger's primary email into every commit as committer (see `docs/qa/pre-public-audit.md`, finding 2). A squash merge does not. Also in the owner's GitHub account settings, Emails: tick "Keep my email addresses private" and "Block command line pushes that expose my email" (web page only, no command).

### 2.2 Dependabot alerts and security updates

```bash
gh api -X PUT repos/AnayDhawan/WeatherWarden/vulnerability-alerts
gh api -X PUT repos/AnayDhawan/WeatherWarden/automated-security-fixes
```

## 3. Outside this seat's folders

- CODEOWNERS: split per owner on 2027-01-01. To make the other owners count, the repo owner adds Yash, Satvik and Ayan as collaborators with write access (repo Settings, Collaborators).
