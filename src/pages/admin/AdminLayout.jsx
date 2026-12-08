import { Suspense, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Inbox, Bike, Package, Users, PhoneCall, CalendarCheck, Star,
  Banknote, BarChart3, LogOut, Menu, X, Tag, Settings, Home, Mail,
  RefreshCw, Wrench, MoreHorizontal, ClipboardList,
} from 'lucide-react';
import { RouteLoader } from '@/components/ui/Loading';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { AdminPwaSetup } from '@/components/admin/AdminPwaSetup';
import { AdminInstallBanner } from '@/components/admin/AdminInstallBanner';
import { AdminPushBanner } from '@/components/admin/AdminPushBanner';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { getInboxBadges } from '@/features/analytics/analyticsService';
import { ADMIN_BADGES_INVALIDATE } from '@/lib/adminBadges';
import { cn } from '@/lib/utils';

const BOTTOM_TABS = [
  { to: '/admin', label: 'Inbox', icon: Inbox, end: true, badgeKey: 'total' },
  { to: '/admin/inventory', label: 'Inventory', icon: Bike },
  { to: '/admin/leads', label: 'Leads', icon: Users },
  { to: '/admin/callbacks', label: 'Callbacks', icon: PhoneCall, badgeKey: 'callbacks' },
];

function AdminMark({ onNavigate, inverse = false }) {
  return (
    <NavLink
      to="/admin"
      end
      onClick={onNavigate}
      className={cn('inline-flex items-center gap-2.5 font-display text-base font-semibold tracking-tight', inverse ? 'text-white' : 'text-ink')}
    >
      <img
        src="/logo.png"
        alt=""
        width={36}
        height={36}
        className="h-9 w-9 rounded-xl object-cover ring-1 ring-black/10"
      />
      <span>Admin</span>
    </NavLink>
  );
}

const NAV_GROUPS = [
  {
    label: null,
    links: [{ to: '/admin', label: 'Inbox', icon: Inbox, end: true, badgeKey: 'total' }],
  },
  {
    label: 'Catalog',
    links: [
      { to: '/admin/inventory', label: 'Inventory', icon: Bike },
      { to: '/admin/desk', label: 'Admin Desk', icon: ClipboardList },
      { to: '/admin/accessories', label: 'Spare & Parts', icon: Package },
      { to: '/admin/vyapar', label: 'Vyapar Sync', icon: RefreshCw },
    ],
  },
  {
    label: 'Leads',
    links: [
      { to: '/admin/leads', label: 'Leads', icon: Users },
      { to: '/admin/callbacks', label: 'Callbacks', icon: PhoneCall, badgeKey: 'callbacks' },
      { to: '/admin/test-rides', label: 'Test Rides', icon: CalendarCheck, badgeKey: 'testRides' },
      { to: '/admin/service-bookings', label: 'Service', icon: Wrench, badgeKey: 'service' },
      { to: '/admin/messages', label: 'Messages', icon: Mail, badgeKey: 'messages' },
    ],
  },
  {
    label: 'Marketing',
    links: [
      { to: '/admin/reviews', label: 'Reviews', icon: Star, badgeKey: 'reviews' },
      { to: '/admin/offers', label: 'Offers', icon: Tag },
      { to: '/admin/homepage', label: 'Photos', icon: Home },
    ],
  },
  {
    label: 'Site',
    links: [
      { to: '/admin/finance', label: 'Finance', icon: Banknote },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
      { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
];

function NavItems({ onNavigate, compact, badges }) {
  return (
    <nav className="flex flex-col gap-3">
      {NAV_GROUPS.map((group) => (
        <div key={group.label || 'top'}>
          {group.label && (
            <p className={cn('mb-1 px-3.5 text-[10px] font-bold uppercase tracking-[0.16em]', compact ? 'text-white/45' : 'text-muted')}>
              {group.label}
            </p>
          )}
          <div className="flex flex-col gap-0.5">
            {group.links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'tap-target flex min-h-10 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition active:scale-[0.98]',
                    compact && 'min-h-11 py-3 text-[0.9375rem]',
                    isActive
                      ? 'bg-[#c8ec82] text-[#172019] shadow-sm [&_.nav-badge]:bg-black/10 [&_.nav-badge]:text-[#172019]'
                      : compact ? 'text-white/75 hover:bg-white/10 hover:text-white' : 'text-body hover:bg-black/[0.045] hover:text-ink',
                  )
                }
              >
                <l.icon className={cn('h-[1.15rem] w-[1.15rem] shrink-0', compact && 'h-5 w-5')} strokeWidth={2.2} />
                <span className="min-w-0 flex-1 truncate">{l.label}</span>
                {!!(l.badgeKey && badges?.[l.badgeKey]) && (
                  <span className="nav-badge ml-auto min-w-[1.3rem] rounded-full bg-red-500 px-1.5 py-0.5 text-center text-[0.68rem] font-bold leading-none text-white">
                    {badges[l.badgeKey] > 99 ? '99+' : badges[l.badgeKey]}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ onSignOut }) {
  return (
    <div className="border-t border-white/10 pt-3">
      {!isSupabaseConfigured && (
          <p className="mb-2 rounded-lg bg-amber-300/10 px-3 py-2 text-[0.7rem] font-medium leading-snug text-amber-100">
          Demo mode — connect Supabase to enable data & login.
        </p>
      )}
      <button
        type="button"
        onClick={onSignOut}
        className="tap-target flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3.5 py-3 text-[0.9375rem] font-semibold text-red-300 transition hover:bg-white/10 active:scale-[0.98]"
      >
        <LogOut className="h-5 w-5 shrink-0" /> Sign out
      </button>
    </div>
  );
}

export default function AdminLayout() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [badges, setBadges] = useState({});
  const drawerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      getInboxBadges()
        .then((b) => { if (!cancelled) setBadges(b || {}); })
        .catch(() => {});
    };
    load();
    const id = setInterval(load, 60000);
    const onFocus = () => load();
    const onInvalidate = () => load();
    window.addEventListener('focus', onFocus);
    window.addEventListener(ADMIN_BADGES_INVALIDATE, onInvalidate);
    return () => {
      cancelled = true;
      clearInterval(id);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener(ADMIN_BADGES_INVALIDATE, onInvalidate);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    document.body.style.overflow = 'hidden';
    const focusables = () => drawerRef.current?.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
    ) || [];
    const frame = requestAnimationFrame(() => focusables()[0]?.focus());
    const manageDrawerKeys = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const items = [...focusables()];
      if (!items.length) {
        event.preventDefault();
      } else if (event.shiftKey && document.activeElement === items[0]) {
        event.preventDefault();
        items.at(-1).focus();
      } else if (!event.shiftKey && document.activeElement === items.at(-1)) {
        event.preventDefault();
        items[0].focus();
      }
    };
    window.addEventListener('keydown', manageDrawerKeys);
    return () => {
      document.body.style.overflow = previousOverflow;
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', manageDrawerKeys);
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) previouslyFocused.focus();
    };
  }, [open]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login');
  };

  return (
    <div className="admin-shell min-h-dvh min-h-screen bg-[#f2f1ed]">
      <AdminPwaSetup />
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to admin content
      </a>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/10 bg-[#171d1a] p-4 pt-[max(1.25rem,env(safe-area-inset-top))] text-white lg:flex">
        <AdminMark inverse />
        <div className="mt-7 flex-1 overflow-y-auto">
          <NavItems badges={badges} />
        </div>
        <SidebarFooter onSignOut={handleSignOut} />
      </aside>

      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-[#171d1a] px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] text-white shadow-lg lg:hidden">
        <div className="flex items-center gap-2">
          <AdminMark />
          {badges.total > 0 && (
            <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[0.65rem] font-bold text-white">
              {badges.total > 99 ? '99+' : badges.total}
            </span>
          )}
        </div>
        <button onClick={() => setOpen(true)} className="tap-target rounded-xl p-2 text-white hover:bg-white/10" aria-label="Open menu" aria-expanded={open} aria-controls="admin-mobile-menu">
          <Menu className="h-5 w-5" />
        </button>
      </header>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={() => setOpen(false)} />
            <motion.aside
              ref={drawerRef}
              id="admin-mobile-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="absolute inset-y-0 left-0 flex w-[min(19rem,86vw)] flex-col bg-[#171d1a] p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-white shadow-2xl"
            >
              <div className="flex shrink-0 items-center justify-between">
                <AdminMark onNavigate={() => setOpen(false)} inverse />
                <button onClick={() => setOpen(false)} className="tap-target rounded-xl p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Close">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain">
                <NavItems compact badges={badges} onNavigate={() => setOpen(false)} />
              </div>
              <SidebarFooter onSignOut={handleSignOut} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <main id="admin-main" tabIndex={-1} className="lg:pl-64 outline-none">
        <div className="mx-auto max-w-6xl px-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] py-4 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-7 lg:pb-8">
          <ErrorBoundary key={location.pathname}>
            <Suspense fallback={<RouteLoader label="Loading admin page" />}>
              <AdminInstallBanner />
              <AdminPushBanner />
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#171d1a] pb-[env(safe-area-inset-bottom)] text-white shadow-[0_-8px_28px_rgba(0,0,0,0.18)] lg:hidden"
        aria-label="Admin primary"
      >
        <div className="mx-auto flex max-w-6xl items-stretch justify-around px-1 pt-1">
          {BOTTOM_TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  'tap-target relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[0.65rem] font-semibold transition',
                  isActive ? 'text-[#d8f49d]' : 'text-white/55',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className="relative">
                    <tab.icon
                      className={cn('h-5 w-5', isActive && 'text-[#d8f49d]')}
                      strokeWidth={isActive ? 2.4 : 2}
                    />
                    {!!(tab.badgeKey && badges?.[tab.badgeKey]) && (
                      <span className="absolute -right-2.5 -top-1.5 min-w-[1rem] rounded-full bg-red-500 px-1 py-px text-center text-[0.6rem] font-bold leading-none text-white">
                        {badges[tab.badgeKey] > 99 ? '99+' : badges[tab.badgeKey]}
                      </span>
                    )}
                  </span>
                  <span className={cn('truncate', isActive && 'text-[#d8f49d]')}>{tab.label}</span>
                </>
              )}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="tap-target relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[0.65rem] font-semibold text-white/55 transition hover:text-white"
            aria-label="More menu"
          >
            <MoreHorizontal className="h-5 w-5" strokeWidth={2} />
            <span className="truncate">More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
