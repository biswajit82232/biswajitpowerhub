-- Optional inclusive date window for promotional offers.
-- Apply through the reviewed staging / migration workflow; never run in production here.
alter table public.promotional_offers
  add column if not exists start_date date,
  add column if not exists end_date date;

comment on column public.promotional_offers.start_date is 'First date the offer is visible, in showroom local time (Asia/Kolkata).';
comment on column public.promotional_offers.end_date is 'Last inclusive date the offer is visible, in showroom local time (Asia/Kolkata).';
