# Power Hub Admin Desk

A protected Vercel endpoint and an Admin UI for **draft-only** catalogue changes,
model photo quick actions, private post drafts, and aggregate enquiry counts.
It does not publish content, change prices of existing items, modify public
inventory, grant additional authorizations, send any messages, or permanently
delete stored media. Existing Analytics and Inventory continue to work without it.

## Owner setup

1. In the existing Power Hub Supabase project, apply the additive migration
   [add_power_hub_admin_desk.sql](../supabase/migrations/add_power_hub_admin_desk.sql)
   once, after the existing private catalogue migration. This creates only new
   private objects. It neither clears nor publishes the current catalogue.
2. Use **Admin → Site → Admin Desk** with your existing allowed login. The API
   uses the existing public Supabase URL/key from deployment environment variables
   (server-only aliases `SUPABASE_URL` / `SUPABASE_ANON_KEY` are accepted).
   It never uses a Supabase service-role key, no new secret is needed, and you
   must not share a session token in chat. If the deployment environment does
   not expose the two existing variables to functions, configure the same URL
   and publishable key for server functions.
3. To go live, review inventory through its existing publish review. Copy out
   approved post drafts and publish using the destination's own existing controls.
   Archiving a draft is reversible. Removing a photo here detaches only the
   draft reference; the stored original is not deleted.

## HTTPS API

`GET /api/power-hub-desk` returns the saved catalogue draft and revision, up to
20 active post drafts and 25 recent activity entries. Other post pages are available with the filtered listing action. `POST` accepts JSON.
Use a valid Supabase **user access token** as the Bearer token; each call verifies
the user and checks the existing admin allowlist. Database RLS independently
checks access. There is no cross-origin browser access or public tool endpoint.

| Operation | JSON fields (all in addition to operation) |
| --- | --- |
| catalog.stock | revision, kind (model/battery), id (stable slug), stockStatus (in_stock/low_stock/out_of_stock) |
| catalog.add | revision, kind, id (new slug), name, price (whole rupees); item starts out of stock |
| catalog.edit | revision, kind, id, name; existing price and ID cannot be changed through this action |
| photo.add | revision, id (model slug), base64 (no data-URL prefix; JPEG/PNG/WebP, ≤2 MiB/20 megapixels, not animated) |
| photo.detach | revision, id (model slug), position (one-based; confirm which photo to detach) |
| catalog.undo | revision; restores the snapshot before the last Desk edit if no other draft edit intervened |
| post.list | offset (number of rows to skip), archived (boolean); returns up to 20 rows and paging metadata |
| post.get | id; retrieve one private draft, including to check a create after a lost response |
| post.create | id (caller-generated UUID, stable across retries), title, body, channel (website/google-business/social) |
| post.edit | same fields plus revision from the latest private post |
| post.archive / post.restore | id, revision |
| report.enquiries | days (whole number 1–90); counts by enquiry category, not deduplicated people |

Use the current revision for updates; a conflict returns 409. After an uncertain
outcome, fetch the latest draft before retrying. The API validates and converts
images to WebP without cropping; storage uses the site's existing **public-read**
photo bucket. Uploaded files are usable by link even while the catalogue entry
is private; upload only customer-safe product media, not IDs or private photos.
The existing Inventory uploader accepts larger originals. When an older model's
single legacy image has not been migrated, use Inventory to decide how to keep it
rather than implicitly replacing it through a quick action. Draft edits through
this Desk are logged atomically. Normal Inventory changes are outside that log.
Undo applies only to the latest Desk catalogue revision. It never rolls back a
published catalogue or deletes an image file.

## ChatGPT connection

A verified browser session can use the Admin Desk without extra keys. A native
ChatGPT tool integration would be separate: connect an authenticated tool adapter
on an eligible account/workspace, use short-lived user authorization, allow only
the actions above, and test each permission before enabling it. This release
does not install a ChatGPT plugin or give a personal chat direct tool access.
