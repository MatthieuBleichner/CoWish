# 0007 — Deploy the backend to Vercel Functions

- Status: accepted
- Date: 2026-12-06
- Decision-makers: project owner

## Context

The backend is an Express application with a separate local server entry point. The project needs
to run on Vercel without opening a long-lived listener, with durable persistence in Supabase
PostgreSQL.

## Considered options

- keep the backend as a long-running Node.js server on a server host;
- expose the existing Express application through a Vercel Node.js Function;
- migrate persistence and the backend to a different hosting platform first.

## Decision

Deploy `apps/backend` as a Vercel project. `index.ts` exports the existing Express app as the
Function entry point, and `src/server.ts` remains the local development entry point. Vercel does
not write application data to its local filesystem; Prisma connects to Supabase PostgreSQL.

## Consequences

The API can be deployed without changing its HTTP routes or local development workflow. Prisma
migrations must be deployed to Supabase before the Function receives traffic, with pooled and direct
database connection strings configured separately for runtime and migrations.
