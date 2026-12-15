# CoWish

CoWish helps couples and groups of friends make joint decisions by collecting, comparing, and
discussing their favorite options in shared lists. A list can cover any topic—from choosing a rug
or a toy to comparing accommodation on Booking.com and Airbnb.

The repository contains a React frontend and a TypeScript HTTP API. The product scope and open
questions are documented in
[`docs/product/product-context.md`](docs/product/product-context.md).

## Quick start

Prerequisites: Node.js 24 and Yarn Classic (the repository uses Yarn workspaces). If you use
`nvm`, run `nvm use` from the repository root to select the pinned runtime.

```sh
yarn install
yarn dev:front
yarn dev:back
```

The frontend runs on `http://localhost:5173` and the API listens on `http://localhost:3000` by
default. Run them in separate terminals. To check the API:

```sh
curl http://localhost:3000/api/health
```

The expected response is `{"status":"ok"}`. Use the `PORT` environment variable to change the
port.

## Run the backend with Docker

Supabase CLI starts the local Supabase stack, and Docker Compose starts the backend connected to
that stack with source watching enabled. First copy the local environment template and fill it with the
keys shown by `yarn supabase status`:

```sh
cp docker/.env.local.example docker/.env.local
# edit docker/.env.local with the local Supabase keys
yarn supabase start
docker compose --env-file docker/.env.local up --build
curl http://localhost:3000/api/health
```

To start Supabase and the Docker backend with one command:

```sh
yarn dev:local
```

The local demo data is not loaded automatically. To apply `supabase/seed.sql` explicitly:

```sh
yarn seed:local
```

Run the frontend separately with `yarn dev:front`. To stop the backend and Supabase stack:

```sh
yarn stop:local
```

The backend source is mounted into the container and runs with Node's watch mode, so changes under
`apps/backend/src`, `apps/backend/prisma`, or `packages/shared` are picked up automatically. Changes
to dependencies or Docker configuration still require a rebuild. Stop the services with `Ctrl-C`, or run `docker compose down`. To remove the local database volume
managed by Supabase, use `yarn supabase stop`.

Prisma connects to Supabase's local PostgreSQL on port `54322`, while Supabase Auth and its API are
available on port `54321`. The Supabase CLI owns those services; they are intentionally not
duplicated in the backend Dockerfile or Compose file.

If port 3000 is already in use, publish the API on another host port, for example
`BACKEND_PORT=3001 docker compose up --build`.

## Commands

```sh
yarn dev:front     # run the React app in development mode
yarn dev:back      # run the API in watch mode
yarn dev:local     # start Supabase and the Docker backend
yarn seed:local    # apply the local demo seed explicitly
yarn stop:local    # stop the Docker backend and Supabase
yarn build         # build all workspaces
yarn test          # generate Prisma Client and test all workspaces
yarn lint          # run static analysis
yarn format:check  # check formatting
yarn format        # apply automatic formatting
```

## Documentation

- [Product context](docs/product/product-context.md)
- [Technical architecture](docs/technical/architecture.md)
- [Development guide](docs/technical/development.md)
- [Decision log](docs/decisions/README.md)
- [Agent instructions](AGENTS.md)

## Current state

- Express 5 API using ES modules;
- responsive React 19 introductory page built with Vite;
- strict TypeScript;
- `GET /api/health` route;
- file-backed import and refresh of product metadata from HTTPS source URLs;
- selected-variant price observations and price-change detection;
- JSON responses for 404 and 500 errors;
- graceful shutdown on `SIGINT` and `SIGTERM`;
- tests using the native Node.js test runner.
