import { useMemo, useState } from 'react';
import { Wrench, Phone, Bike } from 'lucide-react';
import { AdminSEO } from '@/components/admin/AdminSEO';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AsyncError } from '@/components/admin/AsyncError';
import { AdminListCapNotice } from '@/components/admin/AdminListCapNotice';
import { AdminFilterBar, AdminFilterChip } from '@/components/admin/AdminFilterBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { ADMIN_LIST_LIMIT, getServiceBookings, updateServiceBooking } from '@/features/leads/leadService';
import { getServiceKind, serviceKindLabel } from '@/data/serviceKinds';
import { invalidateAdminBadges } from '@/lib/adminBadges';
import { isSupabaseConfigured } from '@/lib/supabase';
import { timeAgo } from '@/lib/utils';
import { telUrl } from '@/config/site';
import { WhatsAppQuoteMenu } from '@/components/admin/WhatsAppQuoteMenu';

const STATUSES = [
  { v: 'requested', l: 'Requested' },
  { v: 'confirmed', l: 'Confirmed' },
  { v: 'done', l: 'Done' },
  { v: 'cancelled', l: 'Cancelled' },
];

const KIND_CHIPS = [
  { id: 'all', label: 'All types' },
  { id: 'free', label: 'Free' },
  { id: 'paid', label: 'Paid' },
  { id: 'free_1', label: '1st free' },
  { id: 'free_2', label: '2nd free' },
  { id: 'free_3', label: '3rd free' },
];

export default function ServiceBookings() {
  const { toast } = useToast();
  const { data, loading, error, refetch } = useAsync(() => getServiceBookings(), []);
  const [kindFilter, setKindFilter] = useState('all');
  const [showAll, setShowAll] = useState(false);
  const [search, setSearch] = useState('');

  const list = useMemo(() => {
    let rows = data || [];
    if (!showAll) rows = rows.filter((b) => (b.status || 'requested') === 'requested');
    if (kindFilter === 'free') rows = rows.filter((b) => String(b.service_kind).startsWith('free_'));
    else if (kindFilter === 'paid') rows = rows.filter((b) => b.service_kind === 'paid');
    else if (kindFilter !== 'all') rows = rows.filter((b) => b.service_kind === kindFilter);
    const q = search.trim().toLowerCase();
    if (q) {
      rows = rows.filter((b) =>
        `${b.name || ''} ${b.phone || ''} ${b.scooter || ''} ${b.details || ''}`.toLowerCase().includes(q),
      );
    }
    return rows;
  }, [data, kindFilter, showAll, search]);

  const onStatus = async (id, status) => {
    try {
      await updateServiceBooking(id, { status });
      toast('Status updated.', 'success');
      invalidateAdminBadges();
      refetch();
    } catch (e) {
      toast(e.message || 'Update failed.', 'error');
    }
  };

  return (
    <>
      <AdminSEO title="Service Bookings" />
      <AdminHeader
        title="Service Bookings"
        subtitle="Open requests first — free and paid workshop bookings."
      />

      <AdminFilterBar
        search={search}
        onSearchChange={setSearch}
        searchLabel="Search service bookings"
      >
        <AdminFilterChip active={!showAll} onClick={() => setShowAll(false)}>
          Open
        </AdminFilterChip>
        <AdminFilterChip active={showAll} onClick={() => setShowAll(true)}>
          All statuses
        </AdminFilterChip>
        {KIND_CHIPS.map((chip) => (
          <AdminFilterChip
            key={chip.id}
            active={kindFilter === chip.id}
            onClick={() => setKindFilter(chip.id)}
          >
            {chip.label}
          </AdminFilterChip>
        ))}
      </AdminFilterBar>

      <AsyncError error={error} onRetry={refetch} />
      <AdminListCapNotice count={(data || []).length} limit={ADMIN_LIST_LIMIT} />

      {!isSupabaseConfigured ? (
        <EmptyState
          icon={Wrench}
          title="Connect Supabase"
          description="Service bookings will appear here once Supabase is connected and the service_bookings migration is applied."
        />
      ) : loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : error ? null : !data?.length ? (
        <EmptyState icon={Wrench} title="No service bookings yet" />
      ) : !list.length ? (
        <EmptyState
          icon={Wrench}
          title="No matches"
          description="Try another search or filter."
          action={
            <button
              type="button"
              className="text-sm font-semibold text-brand-600"
              onClick={() => { setKindFilter('all'); setSearch(''); setShowAll(false); }}
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="space-y-2 sm:space-y-3">
          {list.map((b) => {
            const kind = getServiceKind(b.service_kind);
            return (
              <div
                key={b.id}
                className="flex flex-col gap-2.5 rounded-xl bg-surface p-3 ring-1 ring-line shadow-soft sm:gap-3 sm:rounded-2xl sm:p-4"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 sm:h-11 sm:w-11">
                    <Wrench className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-heading">{b.name}</p>
                      <Badge tone={kind?.tone || 'neutral'}>
                        {serviceKindLabel(b.service_kind)}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted">
                      {b.phone} · requested {timeAgo(b.created_at)}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {b.scooter && (
                        <Badge tone="brand" icon={Bike}>
                          {b.scooter}
                        </Badge>
                      )}
                      <Badge tone="neutral">
                        {b.preferred_date} · {b.preferred_time}
                      </Badge>
                    </div>
                    {b.details && (
                      <p className="mt-2 text-sm text-body">
                        <span className="font-semibold text-heading">Details: </span>
                        {b.details}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
                  <a
                    href={telUrl(b.phone)}
                    className="tap-target rounded-xl bg-brand-50 p-2.5 text-brand-600"
                    aria-label="Call"
                  >
                    <Phone className="h-4.5 w-4.5" />
                  </a>
                  <WhatsAppQuoteMenu
                    phone={b.phone}
                    name={b.name}
                    kind="service"
                    scooterName={b.scooter}
                    date={b.preferred_date}
                    time={b.preferred_time}
                    serviceKind={serviceKindLabel(b.service_kind)}
                  />
                  <Select
                    value={b.status || 'requested'}
                    onChange={(e) => onStatus(b.id, e.target.value)}
                    className="h-10 min-w-0 flex-1 text-sm sm:ml-auto sm:w-36 sm:flex-none"
                  >
                    {STATUSES.map((s) => (
                      <option key={s.v} value={s.v}>
                        {s.l}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
