# 0007 — Deploy the backend to Vercel Functions

- Status: accepted
- Date: 2026-12-06
- Decision-makers: project owner

## Context

The backend is an Express application with a separate local server entry point. The project needs
to run on Vercel without opening a long-lived listener, while the product prototype still uses
local JSON persistence.

## Considered options

- keep the backend as a long-running Node.js server on a server host;
- expose the existing Express application through a Vercel Node.js Function;
- migrate persistence and the backend to a different hosting platform first.

## Decision

Deploy `apps/backend` as a Vercel project. `api/index.ts` exports the existing Express app as the
Function entry point, and `src/server.ts` remains the local development entry point. Until durable
persistence is implemented, Vercel deployments use `/tmp/cowish` for the prototype's JSON files.

## Consequences

The API can be deployed without changing its HTTP routes or local development workflow. Vercel
Function instances are isolated and their writable `/tmp` storage is temporary, so the JSON store
is not suitable for production data and may not be shared across requests handled by different
instances. A durable persistence decision remains required before real user data is stored.
