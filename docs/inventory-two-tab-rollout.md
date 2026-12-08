# Models and Batteries catalog rollout

The new Admin Inventory workspace is separate from the current scooter and battery data. It starts with an empty draft and does not import, edit, or delete legacy rows, settings, or media. Until an Admin explicitly publishes a reviewed catalog, public pages keep reading the existing legacy catalog.

## Apply the additive schema

1. Confirm the target Supabase project is the intended production project and that a current database backup exists.
2. In Supabase **SQL Editor**, open and run `supabase/migrations/add_private_catalog_workspace.sql`.
3. Confirm `catalog_admin_drafts` contains only row `id = 1` with revision `0` and empty `models` and `batteries` arrays. Confirm `catalog_publications` has no active row.
4. Sign in through the existing Admin account and open **Inventory**. The Models and Batteries tabs should both be empty. If the Admin read is denied, stop and resolve the existing Admin allowlist; do not broaden RLS.

The migration is additive. It adds one private draft row, immutable publication snapshots, row-level security, and three Admin-only RPCs. Anonymous visitors can read only the active publication. They cannot read the private draft or publication history. No legacy data is copied.

## Prepare the draft

1. Add each model with its scooter-only whole-rupee price, current availability, and only the compatible battery ids. Prices are required; no legacy prices are inferred. Before creating a model, set its slug to the current canonical product slug when that model's existing public URL must continue to work. Slugs are locked after creation.
2. Add each battery once with its battery-only whole-rupee price and availability.
3. Save Draft and reload to confirm the durable server revision. Resolve any revision conflict by reloading and reviewing the other Admin's saved changes.
4. Compare every model's displayed bundle preview with the intended totals. A public bundle adds a selected compatible battery marked **In stock** or **Low stock** exactly once. **Low stock** remains selectable while any units are available. **Out of stock** and unselected batteries are not offered. A model without an available selected battery has no numeric customer price.
5. Review optional model details, image URLs, stock, compatibility, and every price before publish.

## Explicit cutover

Publishing is a separate Admin action. Save the complete draft, use **Review & publish catalog**, review the counts and checklist, check the acknowledgement, and confirm. The database compares the expected draft revision and currently active publication in one transaction; stale sessions fail without switching the public catalog. Empty or invalid model/battery lists cannot publish.

After publication, verify one model listing, detail page, selected battery URL, offer and EMI calculation, no-pack Ask price, Compare, WhatsApp quote text, JSON-LD, prerendered product HTML, and sitemap. The active snapshot becomes the only public catalog projection; it does not merge with legacy seed entries.

## Rollback

In Admin Inventory, choose **Rollback** and confirm. This atomically restores the previous immutable snapshot. For the first new-catalog publication, it deactivates the new snapshot and returns public reads to the preserved legacy catalog. Neither action deletes old publications, legacy rows, or media. If rollback reports a stale-publication conflict, reload before retrying.

## Release boundary

This repository change does not apply the migration, create models or battery records, publish a catalog, or write to production. Apply the migration and populate prices only after the owner confirms the rollout window. The first public switch must remain a deliberate Admin action after owner review.
