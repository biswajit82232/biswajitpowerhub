-- Verify harden_rls_storage_and_rpc.sql + harden_review_photos_auth_and_rates.sql
-- Expect: zero leftover permissive public policies; review-photos has no anon upload/list.

select policyname, tablename
from pg_policies
where schemaname = 'public'
  and policyname in (
    'auth all site settings',
    'auth all offers',
    'auth read all offers',
    'auth read vyapar_settings',
    'auth read vyapar_items',
    'auth all vyapar_settings',
    'auth all vyapar_items',
    'auth all service_bookings',
    'auth manage own push subs'
  );

select policyname, cmd, roles
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
  and (
    policyname like '%scooter images%'
    or policyname like '%accessory images%'
    or policyname like '%review photos%'
  )
order by policyname;

-- Expect zero rows (anon/auth uploads and public listing must be gone).
select policyname
from pg_policies
where schemaname = 'storage'
  and tablename = 'objects'
  and policyname in (
    'Anon upload review photos',
    'Auth upload review photos',
    'Public read review photos'
  );
