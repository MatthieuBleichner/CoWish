# Technical Architecture

## Overview

CoWish is organized as a Yarn monorepo, with applications under `apps/*` and a reserved location
for shared libraries under `packages/*`.

```text
apps/frontend (React + Vite)
    │ HTTP / JSON
    ▼
apps/backend
    ├── src/server.ts  server startup and lifecycle
    ├── src/app.ts     Express configuration and router mounting
    └── src/modules/products
        ├── product.routes.ts          endpoint declaration and router export
        ├── product.controller.ts      HTTP handling and controller export
        ├── product.service.ts         use cases and service dependency wiring
        ├── product-extractor.ts       retailer metadata extraction
        └── prisma-product-repository.ts relational persistence

packages/shared
    └── Cross-application API contract types
```

The frontend is a client-rendered React application built with Vite. It provides a responsive
introductory page, a `/lists` page for the current user's participating lists, and a
`/lists/:wishlistId/products` page that consumes the list-scoped product API. The first external integration is a generic product metadata importer based on public
structured data. Backend authentication is provided exclusively by Supabase Auth. The frontend
will send Supabase access tokens with protected API requests. Authorization is centralized in the
backend and is evaluated against verified user identity plus resource ownership or sharing rules.

## Current frontend

- Location: `apps/frontend`.
- Language: strict TypeScript with React JSX.
- UI framework: React 19.
- Component library: Material UI, with a shared CoWish theme; bespoke compositions may continue to
  use plain CSS when that better preserves the product's visual identity.
- Development and production bundler: Vite 7.
- Localization: i18next and react-i18next, with English and French resources and English fallback.
- Routing: React Router with browser-history routing and explicit page routes.
- Server state: TanStack Query, with feature-owned query options and a shared application query
  client.
- Current scope: responsive introductory page explaining the three-step CoWish journey and a
  product library showing imported product metadata, availability, and price history.

The product library uses TanStack Query over a small runtime-validated API client. Its URL form
imports a product through `POST /api/wishlists/:wishlistId/products/import` and refreshes the product query after a
successful import. A refresh control displays the latest product check time and calls
`POST /api/wishlists/:wishlistId/products/refresh`; the product query is reloaded after every attempt so partial bulk
refresh successes remain visible. `BrowserRouter` provides client-side navigation between the introductory page
and `/lists/:wishlistId/products`. Vite proxies `/api` requests to the backend on port `3000` during local
development. API requests are prefixed with the optional `VITE_API_URL` environment variable; when
it is empty, requests remain relative and use the local proxy or a same-origin production
deployment. For a separately deployed backend, set `VITE_API_URL` to its origin, such as
`https://api.example.com`. Loading, empty, and failure states are presented directly in the page.
When a product import fails because the source site blocks automated access or does not expose
the expected metadata, the import form opens a localized dialog explaining that limitation; invalid
HTTPS URLs receive a separate validation message.
Products reported as
out of stock are visually subdued while their details and linked product image remain available. When the
two latest observations use the same currency and the price changed, the product image shows a
badge indicating whether the price increased or decreased. The product collection uses a compact responsive grid: one column on
mobile, two on tablet-sized screens, and three on large screens. Tiles omit technical identifiers,
the latest check date, and detailed price history to keep comparisons focused on useful product
information. Product names stay on one truncated line, and selecting a product image opens its
original source in a new tab.

Frontend code is organized by feature. Shared HTTP mechanics live in `src/api`, application
composition lives in `src/app`, and product-specific API functions, components, pages, and types
stay together under `src/features/products`:

```text
src/
├── api/client.ts
├── App.tsx
└── features/
    ├── landing/pages/LandingPage.tsx
    └── products/
        ├── api/products.api.ts
        ├── components/ProductCollection.tsx
        ├── components/ProductTile.tsx
        └── pages/ProductsPage.tsx
```

Only UI reused across multiple features should be promoted to a root-level `components` folder.

The `/lists` page calls the authenticated `GET /api/wishlists` endpoint and displays the current
user's participating lists. Anonymous Supabase users and permanent users are both valid
authenticated users; unauthenticated visitors cannot read the collection.

The introductory page remains a public entry point. Protected data-fetching and browser-level
authentication behavior should be introduced with the corresponding MVP resource use case.

## Current backend

- Target runtime: Node.js, using Node 24 types.
- Language: TypeScript 6, targeting ECMAScript 2022.
- Modules: ESM with `NodeNext` resolution.
- HTTP server: Express 5.
- Exchange format: JSON.
- Port: `PORT`, defaulting to `3000`.

`src/app.ts` builds and exports the application without opening a port. This separation makes the
API testable in memory. `src/server.ts` is the operational entry point: it listens on the port and
manages server shutdown.

For Vercel, the backend project root is `apps/backend`. `index.ts` exports the same Express
application as a serverless function, while `src/server.ts` remains the local long-running server
entry point. Vercel's deployment filesystem is read-only, so the API does not use local filesystem
persistence; all product data is stored in Supabase PostgreSQL through Prisma.

The API responds with CORS headers so a frontend deployed as a separate Vercel project can call it.
`CORS_ORIGINS` accepts a comma-separated list of exact frontend origins. It defaults to `*` for the
prototype; production deployments should set it to the frontend's Vercel or custom-domain origin.
`OPTIONS` preflight requests are handled by the API before JSON parsing.

## Existing HTTP contract

### `GET /api/health`

- success: HTTP `200`, body `{"status":"ok"}`;
- purpose: verify that the HTTP process responds;
- current limitation: this check does not verify any dependency because none exist yet.

### Generic errors

- unknown route: HTTP `404`, `{"error":"Route not found"}`;
- unhandled error: HTTP `500`, `{"error":"Internal server error"}`.

Public responses must not expose stack traces or secrets.

### Product import prototype

### Wishlist collection

- `POST /api/wishlists` creates a list for the authenticated user as `{ id, name, itemCount,
updatedAt }`. The frontend creates or reuses an anonymous Supabase session automatically before
  this request, so creating a list does not require a visible sign-in or name prompt.
- `GET /api/wishlists` lists the authenticated user's participating lists as `{ id, name, itemCount,
updatedAt }`, ordered by most recently updated. It returns `401` without a valid Supabase bearer
  token. The `WishlistUser` pivot controls access and stores the user's role on each list.

- `POST /api/wishlists/:wishlistId/products/import` with `{"url":"https://..."}` imports a supported URL. Importing an
  already-known normalized URL refreshes it instead of creating a duplicate.
- `GET /api/wishlists/:wishlistId/products` lists imported products, their availability (`in_stock`, `out_of_stock`, or
  `unknown` when the source does not expose it), and their price observations. This read is public
  for accessible shared content.
- `POST /api/wishlists/:wishlistId/products/refresh` refreshes every imported product and returns each refresh result.
- `POST /api/wishlists/:wishlistId/products/:id/refresh` fetches a product again and reports `priceChanged` and
  `previousPrice`.
- `POST /api/wishlists/:wishlistId/products/:id/votes` with `up` or `down` creates, changes, or removes the authenticated
  user's vote when the same value is submitted again.
- `POST /api/wishlists/:wishlistId/products/:id/comments` appends an attributed, timestamped comment for the authenticated
  user.

Product URLs may use any host but must use HTTPS. Known selection parameters (`size` and `variant`)
are retained; tracking parameters are discarded. The extractor prefers schema.org JSON-LD and
falls back to Open Graph metadata. Amazon product URLs are recognized from a trusted Amazon host
and an ASIN in the path; when generic metadata is insufficient, the extractor reads Amazon's
product-title, primary-image, and primary-price markup. An Amazon import may be retained without a
price when its title and image are available. Its price and currency are then `null`, and the UI
labels the price as unavailable. A refresh records a new price observation when a price and
currency are available, even when the price is unchanged. A partial refresh never erases a
previously known price.
The selected variant's availability is imported from schema.org or Open Graph metadata and is
updated on refresh. Bulk refreshes run concurrently with `Promise.allSettled`, so one source's
failure does not prevent other products from being refreshed. Each result reports `fulfilled` with
its refresh value or `rejected` with the product identifier and a safe error message. An empty
product store returns an empty results array.

Each product stores its votes and comments alongside the imported metadata. Legacy records without
these collections are read as having empty collections. Product import, vote, and comment routes
require a valid Supabase bearer token. Bulk and single-product metadata refresh routes are public
because they only refresh existing product data and do not change list membership or user content.
Votes and comments use the verified Supabase user ID as author; client-
supplied authors are ignored. `POST /api/auth/anonymous` creates a real Supabase anonymous user.
Its first name is optional; when omitted, the backend generates a short alias such as
`Guest-AB12` and stores it as Supabase user metadata. It returns the valid Supabase session.
`POST /api/auth/refresh` refreshes an existing Supabase
session using its refresh token. `GET /api/auth/session` reports the verified user. A
request without a valid bearer token is an unauthenticated visitor, not an anonymous user. Like
and comment interactions prompt unauthenticated visitors for a first name, then create the
anonymous session and retry the requested action. Anonymous accounts are not created on page
visits. Like and comment writes are rate-limited by the backend.
Permanent users use Supabase's configured sign-in flows; Google is reserved for a future provider
configuration and is not implemented here.

Product persistence uses Prisma against Supabase PostgreSQL. The schema lives in
`apps/backend/prisma/schema.prisma` and its migrations in `apps/backend/prisma/migrations`.
Supabase Auth remains the identity provider and the backend uses the verified Supabase user ID
directly in application ownership and interaction columns. The public `UserProfile` table stores
only display data needed by the application, currently the optional first name. PostgreSQL triggers
on `auth.users` create and update that profile; it is not an independent identity store. The SQL
migration links comments to their profile while keeping the user identity in Supabase Auth.
Missing first names are returned as `Unknown`.
`DATABASE_URL` should use Supabase's pooled
connection for application traffic and `DIRECT_URL` should use the direct connection for Prisma
migrations. The repository maps the relational `Wishlist`, `Item`, `PriceObservation`, `Like`,
`Comment`, and `UserProfile` tables to the existing product API contract. Product prices remain in major currency
units in the extractor, domain model, API, and frontend (for example, `284.25` EUR), but are
stored as integer cents in PostgreSQL (for example, `28425`). The Prisma repository converts
values at the persistence boundary. No currency conversion is performed.

Vote changes use a dedicated transactional repository operation that upserts or removes only the
authenticated user's `Like` row and refreshes the returned item. They do not rewrite the item's
price history, comments, or other votes.

Comment additions use a dedicated transactional repository operation that inserts only the new
`Comment` row and refreshes the returned item. They do not rewrite existing comments, votes, or
price history.

Failed import attempts are no longer persisted by the prototype. The service keeps the failure
repository seam so a durable import-attempts table can be added when operational reporting is
needed; invalid URLs rejected before normalization and background refresh failures are not recorded.

## Quality and compilation

The `tsconfig.base.json` file enforces, among other settings:

- `strict`;
- `noUncheckedIndexedAccess`;
- `exactOptionalPropertyTypes`;
- `isolatedModules`.

The backend build compiles `src` to `apps/backend/dist` with source maps. Tests use `node:test` and
run TypeScript directly through `tsx`. ESLint analyzes the repository, and Prettier handles
formatting. GitHub Actions runs the repository-level formatting, linting, test, build, and
production dependency audit commands for pull requests and pushes to `main`.

## Architectural direction

Keep the structure simple while the domain remains small. Introduce layers or packages only when
a genuine boundary emerges. A likely backend evolution is:

```text
src/
├── app.ts
├── server.ts
├── modules/<business-capability>/
│   ├── <capability>.routes.ts
│   ├── <capability>.controller.ts
│   └── <capability>.service.ts
└── shared/                 only for genuinely cross-cutting code
```

Within a module, each layer directly exports its configured instance. The service file wires its
concrete repository and external adapters, the controller imports the configured service, and the
routes file imports the configured controller and exports the router. `app.ts` only imports and
mounts that router. Controllers own the HTTP boundary: they validate request input, call the
service, and map known outcomes to HTTP responses. Service and controller classes remain exported
so their behavior can be tested with controlled dependencies. Add supporting files such as
repositories, external adapters, schemas, or types only when the module has that concrete need;
they are not mandatory layers.

Principles to preserve:

- separate server startup from application construction;
- validate all data at HTTP boundaries;
- keep business rules out of Express handlers;
- inject external dependencies to make behavior testable;
- keep retailer page fetching out of HTTP handlers;
- version incompatible API contract changes;
- do not create a shared package for a single use case.

## Undecided topics

These choices require an explicit decision when the need arises:

- production backup and retention strategy;
- concrete list schema, persistence, ownership, and sharing representation;
- schema validation and OpenAPI documentation;
- observability (structured logs, metrics, and traces);
- hosting, deployment, and environments;
- integration and end-to-end testing strategy.

Record structural choices in [`docs/decisions`](../decisions/README.md).
