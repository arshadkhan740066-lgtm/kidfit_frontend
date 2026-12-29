'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Boxes,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  Loader2,
  Menu,
  Package,
  Power,
  RotateCcw,
  RotateCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UserCircle2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { apiFetch, formatINR } from '@/lib/api';
import { resetDemoStore } from '@/lib/demo/seed';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard', href: '/', icon: LayoutDashboard, permission: 'dashboard:view' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { label: 'Sales & Orders', href: '/sales', icon: ShoppingBag, permission: 'sales:read' },
      { label: 'Customers', href: '/customers', icon: Users, permission: 'customers:read' },
      { label: 'Products', href: '/products', icon: Package, permission: 'products:read' },
      { label: 'Inventory', href: '/inventory', icon: Boxes, permission: 'inventory:read' },
      { label: 'Purchase Orders', href: '/purchases', icon: ClipboardList, permission: 'purchases:read' },
      { label: 'Suppliers', href: '/suppliers', icon: Truck, permission: 'suppliers:read' },
      { label: 'Returns', href: '/returns', icon: RotateCcw, permission: 'returns:read' },
    ],
  },
  {
    label: 'Finance & Insights',
    items: [
      { label: 'Accounts', href: '/accounts', icon: Wallet, permission: 'accounts:read' },
      { label: 'Reports', href: '/reports', icon: BarChart3, permission: 'reports:read' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { label: 'Users & Roles', href: '/users', icon: ShieldCheck, permission: 'users:read' },
      { label: 'Settings', href: '/settings', icon: Settings, permission: 'settings:read' },
      { label: 'Profile', href: '/profile', icon: UserCircle2 },
    ],
  },
];

interface SearchResults {
  products: any[];
  customers: any[];
  sales: any[];
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, isDemo, logout, can } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SearchResults>({
    products: [],
    customers: [],
    sales: [],
  });
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    if (user && can('notifications:read')) {
      apiFetch<any[]>('/notifications')
        .then(setNotifications)
        .catch(() => {});
    }
  }, [user, can, pathname]);

  // Ctrl/Cmd + K focuses search; Esc closes dropdowns
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Close popovers on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Live debounced global search across Products, Customers & Orders
  useEffect(() => {
    const q = searchQuery.trim();
    if (!user || q.length < 2) {
      setResults({ products: [], customers: [], sales: [] });
      setSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const enc = encodeURIComponent(q);
        const [prodRes, custRes, saleRes] = await Promise.all([
          can('products:read')
            ? apiFetch<any>(`/products?search=${enc}&limit=4`).catch(() => ({ items: [] }))
            : Promise.resolve({ items: [] }),
          can('customers:read')
            ? apiFetch<any>(`/customers?search=${enc}&limit=4`).catch(() => ({ items: [] }))
            : Promise.resolve({ items: [] }),
          can('sales:read')
            ? apiFetch<any>(`/sales?search=${enc}&limit=4`).catch(() => ({ items: [] }))
            : Promise.resolve({ items: [] }),
        ]);
        setResults({
          products: prodRes?.items || [],
          customers: custRes?.items || [],
          sales: saleRes?.items || [],
        });
      } finally {
        setSearching(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [searchQuery, user, can]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-burgundy text-white font-heading font-extrabold flex items-center justify-center text-xl shadow-md">
            KF
          </div>
          <p className="text-sm text-charcoal-muted">Loading KidFit workspace...</p>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const initials = user.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const totalHits =
    results.products.length + results.customers.length + results.sales.length;

  const markAllRead = async () => {
    await apiFetch('/notifications/read-all', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    router.push(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  const navigateSearch = (href: string) => {
    setSearchOpen(false);
    setSearchQuery('');
    router.push(href);
  };

  const SidebarContent = (
    <div className="relative flex flex-col h-full bg-gradient-to-b from-[#7B1234] via-[#731030] to-[#5D0C26] text-white select-none">
      {/* Brand header */}
      <div className="flex items-center h-16 border-b border-white/10 shrink-0 px-3">
        <Link
          href="/"
          className={`flex items-center gap-2.5 overflow-hidden ${
            collapsed ? 'w-full justify-center' : ''
          }`}
        >
          <div className="w-9 h-9 rounded-xl bg-white text-burgundy font-heading font-extrabold text-sm tracking-tight flex items-center justify-center shrink-0 shadow-sm ring-1 ring-[#C9A45C]/40">
            KF
          </div>
          {!collapsed && (
            <div className="leading-none">
              <div className="font-heading font-extrabold text-[17px] tracking-tight text-white">
                KidFit
              </div>
              <div className="text-[10px] text-white/65 tracking-[0.14em] uppercase mt-1">
                Business Suite
              </div>
            </div>
          )}
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden ml-auto rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white transition"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 overflow-y-auto sidebar-scroll px-3 py-3 space-y-4">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (i) => !i.permission || can(i.permission),
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.label}>
              {!collapsed && (
                <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white/45">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === '/'
                      ? pathname === '/'
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`group flex items-center rounded-xl text-[13px] font-medium transition-all ${
                        collapsed
                          ? 'justify-center w-10 h-10 mx-auto'
                          : 'gap-3 px-3 py-2'
                      } ${
                        active
                          ? 'bg-white text-burgundy font-semibold shadow-sm'
                          : 'text-white/80 hover:bg-white/10 hover:text-white'
                      }`}
                      title={collapsed ? item.label : undefined}
                    >
                      <Icon
                        className={`w-[17px] h-[17px] shrink-0 transition ${
                          active ? 'text-burgundy' : 'text-white/70 group-hover:text-white'
                        }`}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Sign Out Footer */}
      <div className="px-3 py-3.5 border-t border-white/10 shrink-0">
        <button
          onClick={logout}
          title={collapsed ? 'Sign out' : undefined}
          className={`flex items-center rounded-xl text-[13px] font-semibold bg-white/10 hover:bg-white hover:text-burgundy text-white border border-white/15 transition-all shadow-xs ${
            collapsed
              ? 'justify-center w-10 h-10 mx-auto'
              : 'w-full justify-center gap-2.5 px-3 py-2.5'
          }`}
        >
          <Power className="w-[16px] h-[16px] shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F3EE]">
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 sticky top-0 h-screen shadow-[2px_0_16px_rgba(18,61,53,0.06)] z-40 ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        {SidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full shadow-2xl">{SidebarContent}</div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-ivory-200/90 px-4 lg:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            {/* Hamburger button */}
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
                  setCollapsed((c) => !c);
                } else {
                  setMobileOpen(true);
                }
              }}
              className="group inline-flex items-center justify-center w-10 h-10 rounded-xl border border-ivory-200 bg-[#FAF9F4] text-forest hover:bg-burgundy hover:border-burgundy hover:text-white active:scale-95 transition-all shrink-0 shadow-xs"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <Menu className="w-[18px] h-[18px]" />
            </button>

            {/* Professional Live Global Search */}
            <div ref={searchBoxRef} className="relative flex-1">
              <form onSubmit={handleGlobalSearchSubmit} className="relative">
                <Search className="w-4 h-4 text-charcoal-muted/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Search products, customers, invoices..."
                  className="w-full h-10 rounded-xl bg-[#F6F4EC] border border-ivory-200/80 focus:border-forest/30 focus:bg-white pl-10 pr-20 text-sm text-charcoal placeholder:text-charcoal-muted/65 focus:outline-none focus:ring-4 focus:ring-forest/5 transition-all"
                />
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                  {searching && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-burgundy" />
                  )}
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        searchInputRef.current?.focus();
                      }}
                      className="p-1 rounded-md text-charcoal-muted hover:bg-ivory hover:text-forest"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-charcoal-muted/80 bg-white border border-ivory-200 rounded-md shadow-2xs">
                      Ctrl K
                    </kbd>
                  )}
                </div>
              </form>

              {/* Live Results Popover */}
              {searchOpen && searchQuery.trim().length >= 2 && (
                <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-ivory-200 overflow-hidden z-50">
                  {searching && totalHits === 0 ? (
                    <div className="p-5 flex items-center justify-center gap-2 text-xs text-charcoal-muted">
                      <Loader2 className="w-4 h-4 animate-spin text-burgundy" />
                      Searching KidFit...
                    </div>
                  ) : totalHits === 0 ? (
                    <div className="p-5 text-center text-xs text-charcoal-muted">
                      No matches found for &ldquo;<span className="font-semibold text-forest">{searchQuery}</span>&rdquo;.
                    </div>
                  ) : (
                    <div className="max-h-96 overflow-y-auto divide-y divide-ivory-200/70">
                      {results.products.length > 0 && (
                        <div className="p-2">
                          <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">
                            Products
                          </p>
                          {results.products.map((p) => (
                            <button
                              key={p.id}
                              onClick={() =>
                                navigateSearch(`/products?search=${encodeURIComponent(p.name)}`)
                              }
                              className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-[#F6F4EC] text-left transition"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-burgundy-50 text-burgundy flex items-center justify-center shrink-0">
                                  <Package className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-forest truncate">{p.name}</p>
                                  <p className="text-[11px] text-charcoal-muted truncate">
                                    {p.variants?.length || 0} variants · {p.totalStock ?? 0} in stock
                                  </p>
                                </div>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-charcoal-muted shrink-0" />
                            </button>
                          ))}
                        </div>
                      )}

                      {results.customers.length > 0 && (
                        <div className="p-2">
                          <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">
                            Customers
                          </p>
                          {results.customers.map((c) => (
                            <button
                              key={c.id}
                              onClick={() => navigateSearch('/customers')}
                              className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-[#F6F4EC] text-left transition"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-forest-50 text-forest flex items-center justify-center shrink-0">
                                  <Users className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-forest truncate">{c.name}</p>
                                  <p className="text-[11px] text-charcoal-muted truncate">
                                    {c.phone || c.email || c.code}
                                  </p>
                                </div>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-charcoal-muted shrink-0" />
                            </button>
                          ))}
                        </div>
                      )}

                      {results.sales.length > 0 && (
                        <div className="p-2">
                          <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">
                            Orders & Invoices
                          </p>
                          {results.sales.map((s) => (
                            <button
                              key={s.id}
                              onClick={() => navigateSearch('/sales')}
                              className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-[#F6F4EC] text-left transition"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-lime-soft text-forest flex items-center justify-center shrink-0">
                                  <ShoppingBag className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-forest font-mono truncate">
                                    {s.invoiceNumber}
                                  </p>
                                  <p className="text-[11px] text-charcoal-muted truncate">
                                    {s.customerNameSnapshot}
                                  </p>
                                </div>
                              </div>
                              <span className="text-xs font-bold text-burgundy shrink-0">
                                {formatINR(s.totalAmount)}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {isDemo && (
              <div className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-gold-soft border border-[#C9A45C]/50 px-3 py-1 text-[11px] font-bold text-burgundy tracking-wide">
                <span>DEMO MODE</span>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Reset all demo data back to the initial sample dataset?')) {
                      resetDemoStore();
                      window.location.reload();
                    }
                  }}
                  title="Reset demo data"
                  className="ml-0.5 rounded-full p-0.5 hover:bg-[#C9A45C]/25 transition"
                >
                  <RotateCw className="w-3 h-3" />
                </button>
              </div>
            )}
            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <button
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setUserMenuOpen(false);
                }}
                className="relative rounded-xl p-2 hover:bg-[#F6F4EC] text-forest transition"
                aria-label="Notifications"
              >
                <Bell className="w-[19px] h-[19px]" />
                {unreadCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-burgundy text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-ivory-200 overflow-hidden z-50">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-ivory-200">
                    <span className="text-sm font-bold text-forest">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-xs font-semibold text-burgundy hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-ivory-200/60">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-charcoal-muted text-center">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <div
                          key={n.id}
                          className={`p-3 text-xs ${n.isRead ? 'bg-white' : 'bg-ivory-50'}`}
                        >
                          <p className="font-semibold text-forest">{n.title}</p>
                          <p className="text-charcoal-muted mt-0.5">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden sm:block h-6 w-px bg-ivory-200" />

            {/* User dropdown */}
            <div ref={userMenuRef} className="relative">
              <button
                onClick={() => {
                  setUserMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-[#F6F4EC] transition"
              >
                <div className="w-8 h-8 rounded-full bg-forest text-white text-xs font-bold flex items-center justify-center ring-2 ring-[#C9A45C]/70">
                  {initials}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-[13px] font-semibold text-forest">{user.name}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-charcoal-muted">
                    {user.roleName.replace(/_/g, ' ')}
                  </p>
                </div>
                <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-charcoal-muted" />
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-ivory-200 py-1.5 z-50 text-sm">
                  <div className="px-3.5 py-2.5 border-b border-ivory-200">
                    <p className="font-semibold text-forest truncate">{user.name}</p>
                    <p className="text-xs text-charcoal-muted truncate">{user.email}</p>
                  </div>
                  <Link
                    href="/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2 text-charcoal hover:bg-ivory-50 font-medium"
                  >
                    <UserCircle2 className="w-4 h-4 text-forest" /> Profile
                  </Link>
                  {can('settings:read') && (
                    <Link
                      href="/settings"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3.5 py-2 text-charcoal hover:bg-ivory-50 font-medium"
                    >
                      <Settings className="w-4 h-4 text-charcoal-muted" /> Settings
                    </Link>
                  )}
                  <div className="my-1 border-t border-ivory-200" />
                  <button
                    onClick={logout}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-red-700 hover:bg-red-50 font-semibold"
                  >
                    <Power className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 py-5 lg:px-7 lg:py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
