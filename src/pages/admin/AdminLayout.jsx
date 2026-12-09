import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Inbox, Bike, Package, Users, PhoneCall, CalendarCheck, Star,
  Banknote, BarChart3, LogOut, X, Tag, Settings, Home, Mail,
  RefreshCw, Wrench, MoreHorizontal, ClipboardList,
} from 'lucide-react';
import { RouteLoader } from '@/components/ui/Loading';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { AdminPwaSetup } from '@/components/admin/AdminPwaSetup';
import { AdminInstallBanner } from '@/components/admin/AdminInstallBanner';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { getInboxBadges } from '@/features/analytics/analyticsService';
import { ADMIN_BADGES_INVALIDATE } from '@/lib/adminBadges';
import { cn } from '@/lib/utils';
import { createAdminBadgeLoader } from './adminShellBadges';
import styles from './AdminLayout.module.css';

const BOTTOM_TABS = [
  { to: '/admin', label: 'Inbox', icon: Inbox, end: true, badgeKey: 'total' },
  { to: '/admin/inventory', label: 'Inventory', icon: Bike },
  { to: '/admin/leads', label: 'Leads', icon: Users },
  { to: '/admin/callbacks', label: 'Callbacks', icon: PhoneCall, badgeKey: 'callbacks' },
];

function AdminMark({ onNavigate }) {
  return (
    <NavLink to="/admin" end onClick={onNavigate} aria-label="Power Hub Admin inbox" className={cn('inline-flex min-w-0 items-center gap-2.5 text-white', styles.control)}>
      <img src="/logo.png" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-xl object-cover ring-1 ring-white/15" />
      <span className="min-w-0 leading-tight">
        <span className="block truncate font-display text-base font-semibold">Power Hub</span>
        <span className={cn('block text-[0.65rem] font-semibold uppercase tracking-wider', styles.groupLabel)}>Admin workspace</span>
      </span>
    </NavLink>
  );
}

const NAV_GROUPS = [
  {
    label: 'Daily work',
    links: [
      { to: '/admin', label: 'Inbox', icon: Inbox, end: true, badgeKey: 'total' },
      { to: '/admin/desk', label: 'Admin Desk', icon: ClipboardList },
    ],
  },
  {
    label: 'Catalog',
    links: [
      { to: '/admin/inventory', label: 'Inventory', icon: Bike },
      { to: '/admin/accessories', label: 'Parts & accessories', icon: Package },
      { to: '/admin/vyapar', label: 'Vyapar Sync', icon: RefreshCw },
    ],
  },
  {
    label: 'Customer requests',
    links: [
      { to: '/admin/leads', label: 'Leads', icon: Users },
      { to: '/admin/callbacks', label: 'Callbacks', icon: PhoneCall, badgeKey: 'callbacks' },
      { to: '/admin/test-rides', label: 'Test Rides', icon: CalendarCheck, badgeKey: 'testRides' },
      { to: '/admin/service-bookings', label: 'Service bookings', icon: Wrench, badgeKey: 'service' },
      { to: '/admin/messages', label: 'Messages', icon: Mail, badgeKey: 'messages' },
    ],
  },
  {
    label: 'Website content',
    links: [
      { to: '/admin/reviews', label: 'Reviews', icon: Star, badgeKey: 'reviews' },
      { to: '/admin/offers', label: 'Offers', icon: Tag },
      { to: '/admin/homepage', label: 'Site photos', icon: Home },
    ],
  },
  {
    label: 'Business settings',
    links: [
      { to: '/admin/finance', label: 'Finance', icon: Banknote },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
      { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
];

function NavItems({ onNavigate, badges }) {
  return (
    <nav className="flex flex-col gap-3" aria-label="Admin sections">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <p className={cn('mb-1 px-3 text-[0.67rem] font-semibold uppercase tracking-wider', styles.groupLabel)}>{group.label}</p>
          <ul className="flex flex-col gap-0.5">
            {group.links.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.end} onClick={onNavigate} className={cn('tap-target flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold leading-snug', styles.navLink)}>
                  <link.icon className="h-[1.15rem] w-[1.15rem] shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span className="min-w-0 flex-1">{link.label}</span>
                  {!!(link.badgeKey && badges?.[link.badgeKey]) && (
                    <span className="ml-auto min-w-[1.3rem] rounded-full bg-red-700 px-1.5 py-0.5 text-center text-[0.68rem] font-bold leading-none text-white">
                      {badges[link.badgeKey] > 99 ? '99+' : badges[link.badgeKey]}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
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
        className={cn("tap-target flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3.5 py-3 text-sm font-semibold text-red-200 hover:bg-white/10", styles.control)}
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
  const [badges, setBadges] = useState({});
  const [open, setOpen] = useState(false);
  const drawerRef = useRef(null);
  const loader = useRef(null);
  const refreshBadges = useCallback(() => loader.current?.refresh(true), []);
  const outletContext = useMemo(() => ({ badges, refreshBadges }), [badges, refreshBadges]);
  const title = NAV_GROUPS.flatMap((group) => group.links).find((link) => link.to === location.pathname.replace(/\/$/, ''))?.label || 'Admin';

  useEffect(() => {
    const instance = createAdminBadgeLoader(getInboxBadges, (next) => setBadges(next || {}));
    loader.current = instance;
    const loadVisible = () => { if (document.visibilityState !== 'hidden') instance.refresh(); };
    const onInvalidate = () => instance.refresh(true);
    loadVisible();
    const timer = window.setInterval(loadVisible, 60000);
    window.addEventListener('focus', loadVisible);
    window.addEventListener(ADMIN_BADGES_INVALIDATE, onInvalidate);
    document.addEventListener('visibilitychange', loadVisible);
    return () => {
      instance.close();
      loader.current = null;
      window.clearInterval(timer);
      window.removeEventListener('focus', loadVisible);
      window.removeEventListener(ADMIN_BADGES_INVALIDATE, onInvalidate);
      document.removeEventListener('visibilitychange', loadVisible);
    };
  }, []);

  const closeDrawer = useCallback(() => {
    drawerRef.current?.close();
    setOpen(false);
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => { if (desktop.matches) closeDrawer(); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [closeDrawer]);

  useEffect(() => {
    if (open) {
      const old = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = old; };
    }
    return undefined;
  }, [open]);

  const handleSignOut = async () => {
    closeDrawer();
    await signOut();
    navigate('/admin/login');
  };

  return (
    <div className={cn("admin-shell", styles.shell)}>
      <AdminPwaSetup />
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to admin content
      </a>
      <aside className={cn("fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/10 p-4 pt-[max(1.25rem,env(safe-area-inset-top))] lg:flex", styles.navigationSurface)}>
        <AdminMark />
        <div className="mt-6 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <NavItems badges={badges} />
        </div>
        <SidebarFooter onSignOut={handleSignOut} />
      </aside>

      <header className={cn('sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-white/10 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] lg:hidden', styles.navigationSurface)}>
        <AdminMark />
        <p className={cn('min-w-0 text-right text-xs font-semibold leading-tight', styles.groupLabel)}>{title}</p>
      </header>

      <dialog
        ref={drawerRef}
        id="admin-mobile-menu"
        aria-labelledby="admin-menu-title"
        onClose={() => setOpen(false)}
        onClick={(event) => { if (event.target === event.currentTarget) closeDrawer(); }}
        className={cn('fixed inset-0 border-0 p-0 shadow-2xl', styles.navigationSurface, styles.drawer)}
      >
        <div className="flex min-h-0 w-full flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex shrink-0 items-center justify-between gap-2">
            <h2 id="admin-menu-title" className="font-display text-lg font-semibold">Admin sections</h2>
            <button type="button" autoFocus onClick={closeDrawer} className={cn('tap-target rounded-lg p-2 hover:bg-white/10', styles.control)} aria-label="Close admin menu">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <NavItems badges={badges} onNavigate={closeDrawer} />
          </div>
          <SidebarFooter onSignOut={handleSignOut} />
        </div>
      </dialog>

      <main id="admin-main" tabIndex={-1} className="lg:pl-64 outline-none">
        <div className="mx-auto max-w-6xl px-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] py-4 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-7 lg:pb-8">
          <ErrorBoundary key={location.pathname}>
            <Suspense fallback={<RouteLoader label="Loading admin page" />}>
              <AdminInstallBanner />
              <Outlet context={outletContext} />
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>

      <nav
        className={cn("fixed inset-x-0 bottom-0 z-40 border-t border-white/10 pb-[env(safe-area-inset-bottom)] lg:hidden", styles.navigationSurface)}
        aria-label="Admin primary"
      >
        <div className="mx-auto flex max-w-6xl items-stretch justify-around px-1 pt-1">
          {BOTTOM_TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={cn('tap-target relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-t-lg px-1 py-1.5 text-[0.65rem] font-semibold', styles.tab)}
            >
              {({ isActive }) => (
                <>
                  <span className="relative">
                    <tab.icon
                      className="h-5 w-5" aria-hidden="true"
                      strokeWidth={isActive ? 2.4 : 2}
                    />
                    {!!(tab.badgeKey && badges?.[tab.badgeKey]) && (
                      <span className="absolute -right-2.5 -top-1.5 min-w-[1rem] rounded-full bg-red-500 px-1 py-px text-center text-[0.6rem] font-bold leading-none text-white">
                        {badges[tab.badgeKey] > 99 ? '99+' : badges[tab.badgeKey]}
                      </span>
                    )}
                  </span>
                  <span>{tab.label}</span>
                </>
              )}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => { drawerRef.current?.showModal(); setOpen(true); }}
            className={cn('tap-target flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-t-lg px-1 py-1.5 text-[0.65rem] font-semibold', styles.tab)}
            aria-label="More admin sections" aria-controls="admin-mobile-menu" aria-expanded={open} aria-haspopup="dialog"
          >
            <MoreHorizontal className="h-5 w-5" strokeWidth={2} />
            <span className="truncate">More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
