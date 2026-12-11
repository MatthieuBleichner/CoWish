#!/usr/bin/env bash
set -euo pipefail

if [[ ! -f docker/.env.local ]]; then
  echo 'Missing docker/.env.local. Copy docker/.env.local.example and add the keys from `yarn supabase status`.' >&2
  exit 1
fi

yarn supabase start
exec docker compose --env-file docker/.env.local run --build --rm backend yarn db:seed
