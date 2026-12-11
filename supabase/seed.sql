-- Local development seed only. It is applied by `supabase db reset`.
-- Credentials: demo@cowish.local / demo-password

create extension if not exists pgcrypto;

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  is_anonymous
)
values (
  '00000000-0000-0000-0000-000000000000',
  '58fbd505-7393-45e1-9f73-219a01727688',
  'authenticated',
  'authenticated',
  'demo@cowish.local',
  crypt('demo-password', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"first_name":"Demo"}'::jsonb,
  now(),
  now(),
  false
)
on conflict (id) do update set
  email = excluded.email,
  encrypted_password = excluded.encrypted_password,
  email_confirmed_at = excluded.email_confirmed_at,
  raw_user_meta_data = excluded.raw_user_meta_data,
  updated_at = excluded.updated_at,
  is_anonymous = false;

insert into auth.identities (
  provider_id,
  user_id,
  identity_data,
  provider,
  created_at,
  updated_at
)
values (
  '58fbd505-7393-45e1-9f73-219a01727688',
  '58fbd505-7393-45e1-9f73-219a01727688',
  '{"sub":"58fbd505-7393-45e1-9f73-219a01727688","email":"demo@cowish.local"}'::jsonb,
  'email',
  now(),
  now()
)
on conflict (provider_id, provider) do update set
  user_id = excluded.user_id,
  identity_data = excluded.identity_data,
  updated_at = excluded.updated_at;

insert into public."Wishlist" ("id", "ownerId", "shareToken", "isPublic", "name", "createdAt", "updatedAt")
values (
  'd684a3a9-fdfb-4f67-8c53-7f82401657aa',
  '58fbd505-7393-45e1-9f73-219a01727688',
  'f0c4e7a1-2d72-4b6a-9b1f-3c8a9e5d7b21',
  true,
  'Demo wishlist',
  now(),
  now()
)
on conflict ("id") do update set
  "ownerId" = excluded."ownerId",
  "shareToken" = excluded."shareToken",
  "isPublic" = excluded."isPublic",
  "name" = excluded."name",
  "updatedAt" = excluded."updatedAt";

insert into public."WishlistUser" ("wishlistId", "userId", "role")
values (
  'd684a3a9-fdfb-4f67-8c53-7f82401657aa',
  '58fbd505-7393-45e1-9f73-219a01727688',
  'OWNER'
)
on conflict ("wishlistId", "userId") do update set
  "role" = excluded."role";

insert into public."Item" (
  "id",
  "wishlistId",
  "sourceUrl",
  "name",
  "imageUrl",
  "price",
  "currency",
  "availability",
  "createdAt",
  "lastCheckedAt"
)
values (
  'c7d4d8c2-f5c1-4ad0-9a7f-7d7e5d89d100',
  'd684a3a9-fdfb-4f67-8c53-7f82401657aa',
  'https://teppana.fr/products/tapis-tilda-rouge-bordeaux?variant=56656117465468',
  'Demo rug',
  'https://teppana.fr/cdn/shop/files/0725_TildaBordeauxrot_Shopify_200x300_939d4ebd-ee58-4f5a-a4c9-09e6c41a91d7_1800x1800.jpg?v=1776679682',
  28425,
  'EUR',
  'IN_STOCK',
  now(),
  now()
)
on conflict ("id") do update set
  "wishlistId" = excluded."wishlistId",
  "sourceUrl" = excluded."sourceUrl",
  "name" = excluded."name",
  "imageUrl" = excluded."imageUrl",
  "price" = excluded."price",
  "currency" = excluded."currency",
  "availability" = excluded."availability",
  "lastCheckedAt" = excluded."lastCheckedAt";

insert into public."PriceObservation" (
  "id",
  "itemId",
  "price",
  "currency",
  "checkedAt"
)
values (
  '0c5d07d5-c5ee-4bdb-97cf-7bf4cc1ca100',
  'c7d4d8c2-f5c1-4ad0-9a7f-7d7e5d89d100',
  28425,
  'EUR',
  now()
)
on conflict ("id") do update set
  "itemId" = excluded."itemId",
  "price" = excluded."price",
  "currency" = excluded."currency",
  "checkedAt" = excluded."checkedAt";
