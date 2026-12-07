-- Showroom offers can cut a rupee amount or set the price customers see.
-- percent keeps the existing percent-off sale.
-- amount subtracts discount_amount from every battery pack.
-- sticker stores the starting-pack price per scooter; other packs drop by the same rupees.

alter table public.promotional_offers
  add column if not exists discount_mode text,
  add column if not exists discount_amount integer,
  add column if not exists sale_prices jsonb not null default '{}'::jsonb;

do $$ begin
  alter table public.promotional_offers
    drop constraint if exists promotional_offers_discount_mode_check;
  alter table public.promotional_offers
    add constraint promotional_offers_discount_mode_check
    check (discount_mode is null or discount_mode = any (array['percent'::text, 'amount'::text, 'sticker'::text]));
exception when others then null;
end $$;

do $$ begin
  alter table public.promotional_offers
    drop constraint if exists promotional_offers_scooter_sale_check;
  alter table public.promotional_offers
    add constraint promotional_offers_scooter_sale_check
    check (
      kind <> 'scooter_sale'
      or (
        cardinality(scooter_ids) > 0
        and (
          (
            coalesce(discount_mode, 'percent') = 'percent'
            and discount_percent >= 1
            and discount_percent <= 90
          )
          or (discount_mode = 'amount' and discount_amount >= 1)
          or (discount_mode = 'sticker' and sale_prices <> '{}'::jsonb)
        )
      )
    );
exception when others then null;
end $$;

comment on column public.promotional_offers.discount_mode is 'percent, amount (rupees off), or sticker (the price customers see). Null means percent.';
comment on column public.promotional_offers.discount_amount is 'Whole rupees off every pack when discount_mode is amount.';
comment on column public.promotional_offers.sale_prices is 'Starting-pack customer price by scooter id when discount_mode is sticker.';
