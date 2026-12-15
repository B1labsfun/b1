# Contributing to B1

Thank you for helping improve B1.

## Before you start

* Search existing issues before opening a new one.
* Keep each change focused on one problem.
* Never commit secrets, private keys, session tokens, or personal data.
* Use `.env.example` for variable names only and keep real values local.

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Checks

Run these before opening a pull request:

```bash
npm run lint
npm run test:api
npm run build
```

## Pull requests

* Explain the problem and the change in plain language.
* Include screenshots for visible interface changes.
* State how you verified the change.
* Mention any database, environment, or deployment impact.

## Product honesty

Do not add invented partners, users, metrics, token details, contract addresses, or payment claims. If a feature is partial, say so clearly in the interface and documentation.
