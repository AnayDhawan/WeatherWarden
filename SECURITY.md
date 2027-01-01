# Security

## Reporting a problem

Please do not open a public issue for a security problem. Use GitHub's private reporting instead: on the repository page, open the **Security** tab and choose **Report a vulnerability**. Only the maintainers see the report.

Include what you found, how to reproduce it, and what an attacker could do with it. We aim to reply within a week.

## What is in scope

- The website and its API routes under `web/src/app/api/`.
- Anything that could expose a server-side key or a private environment variable.
- Anything that lets one visitor read or change another visitor's data. Accounts are optional. Without one, settings stay in the visitor's own browser and no personal data is stored on the server. With one, the server holds an email address, synced settings and a hash of each API key (see the privacy page).
- The data pipeline and the MCP server in this repository.

## Out of scope

- The accuracy of the weather and air quality numbers. Report those with the "Data correction" issue form.
- Problems in third-party data sources or services. Report those to the provider.

## How keys are kept

API keys for data sources live in server-side environment variables only and are never sent to the browser. `.env.example` lists the variable names without values.
