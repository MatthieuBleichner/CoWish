#!/usr/bin/env bash
set -euo pipefail

docker compose --env-file docker/.env.local down
yarn supabase stop
