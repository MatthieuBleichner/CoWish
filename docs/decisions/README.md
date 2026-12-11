# Architecture Decision Log

This directory preserves important technical decisions and their context. Its purpose is to make
it possible to understand later why a choice was made, including when that choice is superseded.

## When to create an ADR

Create an Architecture Decision Record when a choice:

- affects several parts of the system;
- commits the project to a long-lived dependency or infrastructure component;
- involves significant trade-offs;
- is costly to reverse;
- supersedes a previous decision.

Choices already visible in the code but not documented (Yarn workspaces, Express, ESM, and strict
TypeScript) describe the current foundation. A retrospective ADR is useful only if their rationale
needs to be explained or if they are being reconsidered.

## Convention

Name files `NNNN-short-title.md`, for example `0001-choose-persistence.md`.

Template:

```md
# NNNN — Decision title

- Status: proposed | accepted | superseded | rejected
- Date: YYYY-MM-DD
- Decision-makers: names or roles

## Context

What problem requires a decision? Which constraints are known?

## Considered options

Which realistic solutions were compared?

## Decision

Which option was selected, and why?

## Consequences

Which benefits, costs, risks, and follow-up tasks result from this decision?
```

## Index

- [0001 — Use GitHub Actions for continuous integration](0001-use-github-actions-for-ci.md)
- [0002 — Use React and Vite for the frontend](0002-use-react-and-vite-for-the-frontend.md)
- [0003 — Use i18next for frontend localization](0003-use-i18next-for-frontend-localization.md)
- [0004 — Use Material UI for frontend components](0004-use-material-ui-for-frontend-components.md)
- [0005 — Share API contract types between applications](0005-share-api-contract-types.md)
- [0006 — Use TanStack Query for frontend server state](0006-use-tanstack-query-for-frontend-server-state.md)
- [0007 — Deploy the backend to Vercel Functions](0007-deploy-backend-to-vercel.md)
- [0008 — Use Supabase Auth for application identity](0008-use-supabase-auth.md)
- [0009 — Use Prisma with Supabase PostgreSQL for persistence](0009-use-prisma-supabase-postgres.md)
- [0010 — Use opaque share tokens for public MVP wishlists](0010-public-mvp-wishlists.md)
