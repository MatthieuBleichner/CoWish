# 0010 — Use opaque share tokens for public MVP wishlists

- Status: accepted
- Date: 2026-12-11
- Decision-makers: project owner

## Context

The MVP should let people create a shared wishlist and add items without signing in. The list
must be shareable, but a person must not be able to discover other lists by incrementing an ID in
the URL. Likes and comments still need an authenticated Supabase identity for attribution.

## Decision

Wishlists have an opaque, randomly generated UUID share token, separate from the database primary
key. Public list URLs use this token and no list directory or sequential lookup is exposed. The
wishlist owner is nullable for unauthenticated creation. A `WishlistUser` pivot records each
Supabase user who has contributed to a wishlist and assigns an `OWNER`, `MEMBER`, or `VIEWER`
role; it is not a second user directory and does not replace Supabase Auth. The `isPublic` flag
leaves room for private lists without changing the share-token model.

Creating a public wishlist is a public operation. Adding an item, liking, and commenting require a
valid Supabase session; anonymous Supabase users are supported. The share token grants access to
the list, but it does not bypass authentication for writes.

## Consequences

Share tokens are not secret credentials in the cryptographic sense: anyone who receives one can
access the public list. They do prevent practical enumeration when generated randomly. Token
rotation, private lists, ownership management, and edit/delete permissions remain follow-up work.
