# 0008 — Use Supabase Auth for application identity

- Status: accepted
- Date: 2026-12-08
- Decision-makers: product owner

## Context

CoWish needs authenticated identity for list membership and attribution while distinguishing an
unauthenticated visitor from a temporary anonymous user. Authentication must not introduce custom
JWT issuance, password storage, or a second identity system.

## Decision

Use Supabase Auth exclusively. The backend validates Supabase access tokens through Supabase Auth
and uses the Supabase client for anonymous sign-in. A Supabase anonymous user is authenticated and
identified by its Supabase user ID; an absent or invalid bearer token is an unauthenticated visitor.
Product routes require authentication, while the health check and anonymous-session bootstrap
endpoint remain public. The auth provider is isolated behind an `AuthProvider` interface so Google
or another Supabase provider can be added later without changing business modules. Google is not
implemented by this decision.

Authorization is enforced centrally by the Node.js backend. It uses the verified Supabase user ID,
the user's anonymous status, and each resource's ownership or sharing configuration. Frontend
visibility restrictions are never treated as authorization. Nested resources must authorize access
through their parent resource, with `403` for forbidden operations and `404` where hiding a private
resource is appropriate.

## Consequences

- Supabase project configuration is required for authenticated API use.
- Product authors are derived from the verified Supabase user ID, never from request input.
- The frontend may later use the returned Supabase session directly; it is not coupled to a custom
  CoWish token format.
- `SUPABASE_SECRET_KEY` is not used for end-user authentication and remains server-only.
