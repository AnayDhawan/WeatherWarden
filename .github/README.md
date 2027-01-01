# .github

- `ISSUE_TEMPLATE/`: bug report, data correction, new city and feature request forms, written for WeatherWarden.
- `PULL_REQUEST_TEMPLATE.md`: the checklist every pull request fills in.
- `CODEOWNERS`: `@AnayDhawan` on every line, plus the area owner: Yash (accounts, API, scheduler, adapters, MCP, clients, workflows), Satvik (eval, pipeline, config, data, air quality and heat, research), Ayan (e2e and QA docs). The owner alone holds the shared contracts and the plan. The other handles only take effect once they have write access.
- `workflows/ci.yml`: runs the `web` job (type check, lint, build, test, sync check, size, old names) and the `secret scan` job on pushes to `main` and pull requests.
- `workflows/lighthouse.yml`: Lighthouse CI on the home, cities and dashboard pages plus a city and a ward, mobile preset; gates accessibility, bytes and layout shift (see `docs/qa/lighthouse.md`). Not a required check.
- Other `workflows/*.disabled`, `dependabot.yml.disabled`, `CODEOWNERS.disabled`: copied from the earlier Mumbai heat project and switched off. They still point at that project's folders and services, so they stay disabled until they are rewritten for `web/`.
