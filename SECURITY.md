# Security Policy

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Use GitHub's private reporting instead:
**Security tab → "Report a vulnerability"** in this repository
(<https://github.com/UA-5382-Ruby/come2kids/security/advisories/new>).

If that button is not available, open a public issue titled **"Security contact request"** that
contains *no technical details*, and a maintainer will arrange a private channel.

Include what you found, the endpoint or file involved, and steps to reproduce.
We aim to acknowledge a report within 5 working days.

## Supported versions

Only the `main` branch is supported. The project has no versioned releases yet.

## What is checked automatically

Every pull request runs Brakeman (static analysis) and bundler-audit (vulnerable gems) —
see `.github/workflows/ci.yml`. Dependabot proposes dependency updates weekly.

## Secrets

Never commit real secrets. Only the `*.example` env files are tracked; copy them to
`.env` / `.env.production` and replace every placeholder. If a secret leaks, rotate it
immediately — removing it from git history is not enough.
