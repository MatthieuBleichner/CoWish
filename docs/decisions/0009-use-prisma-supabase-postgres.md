# 0009 — Use Prisma with Supabase PostgreSQL for persistence

- Status: accepted
- Date: 2026-12-08
- Decision-makers: project owner

## Context

The product prototype stored products, price observations, votes, and comments in local JSON files.
That storage is single-process, unavailable across Vercel instances, and cannot enforce relational
constraints. Supabase already provides PostgreSQL alongside the application's identity service.

## Decision

Use Prisma as the backend ORM and Supabase PostgreSQL as the durable database. Keep Supabase Auth as
the identity provider and store verified Supabase user IDs as application-level user keys. Normalize
wishlists, items, price observations, likes, and comments into separate tables. Application tables
store the verified Supabase Auth UUID directly rather than duplicating an application user table.
Use Supabase's pooled `DATABASE_URL` for runtime queries and its direct `DIRECT_URL` for migrations.

## Consequences

The API gains durable relational persistence and can run across serverless instances. Deployments
must configure both database connection variables and apply migrations. List membership, invitations,
and richer wishlist ownership still require additional schema and use cases; this migration preserves
the current prototype's single configured wishlist boundary.
