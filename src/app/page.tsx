'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Boxes,
  Calendar,
  ClipboardList,
  Clock,
  CreditCard,
  Database,
  LogIn,
  Package,
  Plus,
  ShoppingBag,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AppShell from '@/components/AppShell';
import { LoadingSpinner } from '@/components/ui';
import { apiFetch, formatDate, formatINR } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const RANGES = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: 'quarter', label: 'Quarter' },
  { key: 'year', label: 'Year' },
];

function formatActivity(act: any): {
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
} {
  const actor = act.actorName || 'System';
  const map: Record<
    string,
    { title: string; icon: React.ComponentType<{ className?: string }>; tone: string }
  > = {
    LOGIN: { title: 'Signed in to workspace', icon: LogIn, tone: 'bg-forest text-white' },
    SEED_DATABASE: {
      title: 'Sample dataset initialized',
      icon: Database,
      tone: 'bg-forest-50 text-forest',
    },
    CREATE: { title: `Created ${act.entity}`, icon: Plus, tone: 'bg-burgundy text-white' },
    CONFIRM_SALE: {
      title: 'Order confirmed & stock updated',
      icon: ShoppingBag,
      tone: 'bg-forest text-white',
    },
    PAYMENT_RECEIVED: {
      title: 'Customer payment recorded',
      icon: CreditCard,
      tone: 'bg-forest-50 text-forest',
    },
    GOODS_RECEIPT: {
      title: 'Purchase goods received',
      icon: ClipboardList,
      tone: 'bg-burgundy text-white',
    },
    STOCK_ADJUSTMENT: {
      title: 'Manual stock adjustment',
      icon: Boxes,
      tone: 'bg-forest text-white',
    },
    PROFILE_UPDATED: {
      title: 'Profile details updated',
      icon: Users,
      tone: 'bg-blush-100 text-blush-700',
    },
  };
  const info = map[act.action] || {
    title: `${act.action.replace(/_/g, ' ').toLowerCase()} · ${act.entity}`,
    icon: ShoppingBag,
    tone: 'bg-blush-50 text-burgundy',
  };
  return {
    title: info.title,
    subtitle: `${actor} · ${formatDate(act.createdAt)}`,
    icon: info.icon,
    tone: info.tone,
  };
}

function formatAxisMoney(v: number) {
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  if (v >= 1000) return `₹${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;
  return `₹${v}`;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [range, setRange] = useState('month');
  const [chartMetric, setChartMetric] = useState<'sales' | 'orders'>('sales');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/dashboard?range=${range}`)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [range]);

  const firstName = user?.name?.split(' ')[0] || 'Team';
  const todayLabel = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const avgOrderValue =
    data && data.kpis.totalOrders > 0
      ? data.kpis.totalSalesRevenue / data.kpis.totalOrders
      : 0;

  const maxProductRevenue =
    data?.topProducts?.length > 0
      ? Math.max(...data.topProducts.map((p: any) => Number(p.revenue) || 0), 1)
      : 1;

  return (
    <AppShell>
      {/* Warm Off-White Header */}
      <div className="relative overflow-hidden rounded-3xl px-2 py-3 lg:px-3 lg:py-4 mb-5">
        <div className="pointer-events-none absolute right-24 -top-24 w-72 h-72 rounded-full bg-[#EFE7DB]/70" />
        <div className="pointer-events-none absolute left-1/3 -bottom-20 w-56 h-56 rounded-full bg-blush-50/70" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-forest bg-white border border-[#EAE2D7] rounded-full px-3 py-1 mb-2.5 shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-[#C9A45C]" />
              {todayLabel}
            </div>
            <h1 className="text-2xl lg:text-[28px] font-extrabold tracking-tight text-forest">
              Welcome back, {firstName}
            </h1>
            <p className="text-sm text-charcoal-muted mt-0.5">
              Real-time snapshot of your KidFit sales, inventory health, and operations.
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-3">
            {/* Forest Green Segmented Filter */}
            <div className="inline-flex items-center bg-white border border-[#EAE2D7] rounded-full p-1 shadow-2xs self-start sm:self-end">
              {RANGES.map((r) => (
                <button
                  key={r.key}
                  onClick={() => setRange(r.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    range === r.key
                      ? 'bg-forest text-white shadow-sm'
                      : 'text-charcoal-muted hover:text-forest'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            {/* Primary Burgundy + Neutral Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              <Link href="/sales" className="kf-btn-primary">
                <Plus className="w-4 h-4" /> New Order
              </Link>
              <Link href="/reports" className="kf-btn-secondary">
                <BarChart3 className="w-4 h-4" /> Reports
              </Link>
            </div>
          </div>
        </div>
      </div>

      {loading || !data ? (
        <LoadingSpinner label="Loading live dashboard metrics..." />
      ) : (
        <>
          {/* KPI Strip with subtle tinted wave bottoms */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
            <KpiCard
              title="Total Sales Revenue"
              value={formatINR(data.kpis.totalSalesRevenue)}
              badge={`↑ ${data.kpis.totalOrders} orders`}
              badgeTone="bg-forest-50 text-forest"
              meta={`Avg order: ${formatINR(avgOrderValue)}`}
              icon={TrendingUp}
              iconTone="bg-forest-50 text-forest"
              accentBar="bg-forest"
              waveColor="#DCE9E5"
              href="/sales"
            />
            <KpiCard
              title="Total Customers"
              value={data.kpis.totalCustomers}
              badge="● Active"
              badgeTone="bg-forest-50 text-forest"
              meta="Customer directory & ledger"
              icon={Users}
              iconTone="bg-blush-100 text-blush-700"
              accentBar="bg-burgundy"
              waveColor="#F4DFE5"
              href="/customers"
            />
            <KpiCard
              title="Active Products"
              value={data.kpis.totalProducts}
              badge={`${data.kpis.totalStockUnits} units`}
              badgeTone="bg-blush-100 text-blush-700"
              meta="Size-colour SKU variants"
              icon={Package}
              iconTone="bg-forest-50 text-forest"
              accentBar="bg-burgundy"
              waveColor="#DFECE8"
              href="/products"
            />
            <KpiCard
              title="Pending Orders"
              value={data.kpis.pendingOrders}
              badge={
                data.kpis.lowStockCount > 0
                  ? `${data.kpis.lowStockCount} low stock`
                  : 'Stock healthy'
              }
              badgeTone={
                data.kpis.lowStockCount > 0
                  ? 'bg-orange-soft text-orange-700'
                  : 'bg-forest-50 text-forest'
              }
              meta="Awaiting dispatch"
              icon={Clock}
              iconTone="bg-orange-soft text-orange-700"
              accentBar="bg-orange-accent"
              waveColor="#FAE8DC"
              href="/inventory"
            />
          </div>

          {/* Analytics + Recent Activity */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-5">
            {/* Sales Overview (Forest green curve + right summary panel) */}
            <div className="kf-card p-5 lg:p-6 xl:col-span-2 flex flex-col">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blush-100 text-burgundy flex items-center justify-center shrink-0 mt-0.5">
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-forest leading-tight">Sales Overview</h2>
                    <p className="text-xs text-charcoal-muted mt-0.5">
                      Live performance computed from saved sales records
                    </p>
                  </div>
                </div>
                <div className="inline-flex bg-[#F7F3EE] rounded-full p-1 border border-[#EAE2D7] self-start">
                  <button
                    onClick={() => setChartMetric('sales')}
                    className={`px-3.5 py-1 rounded-full text-xs font-semibold transition ${
                      chartMetric === 'sales'
                        ? 'bg-forest text-white shadow-sm'
                        : 'text-charcoal-muted hover:text-forest'
                    }`}
                  >
                    Revenue
                  </button>
                  <button
                    onClick={() => setChartMetric('orders')}
                    className={`px-3.5 py-1 rounded-full text-xs font-semibold transition ${
                      chartMetric === 'orders'
                        ? 'bg-forest text-white shadow-sm'
                        : 'text-charcoal-muted hover:text-forest'
                    }`}
                  >
                    Orders
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch flex-1">
                {/* Chart Area */}
                <div className="md:col-span-8 h-[250px] min-w-0">
                  {data.salesSeries.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-sm text-charcoal-muted">
                      <p>No sales recorded yet.</p>
                      <Link href="/sales" className="text-burgundy font-semibold text-xs mt-2 hover:underline">
                        Create your first order →
                      </Link>
                    </div>
                  ) : chartMetric === 'sales' ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data.salesSeries} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                        <defs>
                          <linearGradient id="kfForestArea" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#123D35" stopOpacity={0.22} />
                            <stop offset="100%" stopColor="#123D35" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAE2D7" />
                        <XAxis
                          dataKey="label"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: '#5A6562' }}
                          tickFormatter={(v) => {
                            const d = new Date(v);
                            return isNaN(d.getTime())
                              ? v
                              : new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' }).format(d);
                          }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: '#5A6562' }}
                          tickFormatter={formatAxisMoney}
                        />
                        <Tooltip
                          formatter={(value: any) => [formatINR(value), 'Revenue']}
                          contentStyle={{
                            backgroundColor: '#FFFEFC',
                            border: '1px solid #EAE2D7',
                            borderRadius: '10px',
                            color: '#123D35',
                            fontSize: '12px',
                            boxShadow: '0 8px 20px rgba(18,61,53,0.12)',
                          }}
                          itemStyle={{ color: '#123D35', fontWeight: 700 }}
                          labelStyle={{ color: '#5A6562', marginBottom: 2, fontSize: '11px' }}
                        />
                        <Area
                          type="monotone"
                          dataKey="sales"
                          stroke="#123D35"
                          strokeWidth={2.5}
                          dot={{ r: 3.5, fill: '#FFFEFC', stroke: '#123D35', strokeWidth: 2 }}
                          activeDot={{ r: 5.5, fill: '#123D35', stroke: '#C9A45C', strokeWidth: 2 }}
                          fillOpacity={1}
                          fill="url(#kfForestArea)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.salesSeries} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAE2D7" />
                        <XAxis
                          dataKey="label"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: '#5A6562' }}
                          tickFormatter={(v) => {
                            const d = new Date(v);
                            return isNaN(d.getTime())
                              ? v
                              : new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short' }).format(d);
                          }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: '#5A6562' }}
                        />
                        <Tooltip
                          formatter={(value: any) => [value, 'Orders']}
                          contentStyle={{
                            backgroundColor: '#123D35',
                            border: 'none',
                            borderRadius: '10px',
                            color: '#fff',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="orders" fill="#123D35" radius={[8, 8, 0, 0]} maxBarSize={36} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Right-side Summary Panel */}
                <div className="md:col-span-4 rounded-2xl bg-[#F4EFE8]/90 border border-[#EAE2D7]/80 p-4 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">
                      {range} Revenue
                    </p>
                    <p className="text-xl font-extrabold text-forest tabular-nums mt-0.5">
                      {formatINR(data.kpis.periodRevenue)}
                    </p>
                  </div>
                  <div className="border-t border-[#E4DBD0] pt-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">
                      Avg Order Value
                    </p>
                    <p className="text-xl font-extrabold text-forest tabular-nums mt-0.5">
                      {formatINR(avgOrderValue)}
                    </p>
                  </div>
                  <div className="border-t border-[#E4DBD0] pt-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">
                      Expenses
                    </p>
                    <p className="text-xl font-extrabold text-burgundy tabular-nums mt-0.5">
                      {formatINR(data.kpis.totalExpenses)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="kf-card p-5 lg:p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-burgundy" />
                  <h2 className="text-lg font-bold text-forest">Recent Activity</h2>
                </div>
                <Link
                  href="/settings"
                  className="text-xs font-semibold text-burgundy hover:underline inline-flex items-center gap-1"
                >
                  View All <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="flex-1 space-y-1.5">
                {data.recentActivities.length === 0 ? (
                  <p className="text-xs text-charcoal-muted py-8 text-center">
                    No activity recorded yet.
                  </p>
                ) : (
                  data.recentActivities.slice(0, 5).map((act: any) => {
                    const fmt = formatActivity(act);
                    const Icon = fmt.icon;
                    return (
                      <div
                        key={act.id}
                        className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#F7F3EE] transition"
                      >
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-xs ${fmt.tone}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-semibold text-forest truncate capitalize">
                            {fmt.title}
                          </p>
                          <p className="text-[11px] text-charcoal-muted truncate">
                            {fmt.subtitle}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="mt-4 pt-3.5 border-t border-[#EAE2D7] grid grid-cols-2 gap-2">
                <Link
                  href="/customers"
                  className="flex items-center justify-center gap-1.5 rounded-full bg-[#F7F3EE] hover:bg-blush-50 px-3 py-2 text-xs font-semibold text-forest transition"
                >
                  <UserPlus className="w-3.5 h-3.5 text-burgundy" /> Add Customer
                </Link>
                <Link
                  href="/purchases"
                  className="flex items-center justify-center gap-1.5 rounded-full bg-[#F7F3EE] hover:bg-blush-50 px-3 py-2 text-xs font-semibold text-forest transition"
                >
                  <ClipboardList className="w-3.5 h-3.5 text-burgundy" /> Create PO
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom Row: Low Stock + Top Selling Products */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="kf-card p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blush-100 text-burgundy flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-forest">Low-Stock Alerts</h2>
                    <p className="text-xs text-charcoal-muted">Variants at or below reorder threshold</p>
                  </div>
                </div>
                <Link
                  href="/inventory"
                  className="text-xs font-semibold text-burgundy hover:underline inline-flex items-center gap-1"
                >
                  Restock <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {data.lowStockItems.length === 0 ? (
                <div className="rounded-xl bg-forest-50 border border-forest-100 p-4 text-sm text-forest">
                  All variants are comfortably above their reorder thresholds.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.lowStockItems.map((item: any) => {
                    const ratio =
                      item.reorderLevel > 0
                        ? Math.min(100, Math.round((item.quantityOnHand / item.reorderLevel) * 100))
                        : 0;
                    const out = item.quantityOnHand <= 0;
                    return (
                      <div
                        key={item.variantId}
                        className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE2D7]/80 hover:border-blush-200 transition"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-forest truncate">
                              {item.productName}
                            </p>
                            <p className="text-[11px] font-mono text-charcoal-muted">
                              {item.sku} · {item.size} / {item.colour}
                            </p>
                          </div>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                              out ? 'bg-burgundy-50 text-burgundy' : 'bg-blush-100 text-blush-700'
                            }`}
                          >
                            {out ? 'Out of stock' : `${item.quantityOnHand} / ${item.reorderLevel}`}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#EAE2D7] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${out ? 'bg-burgundy' : 'bg-[#C9A45C]'}`}
                            style={{ width: `${out ? 6 : Math.max(10, ratio)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="kf-card p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-forest-50 text-forest flex items-center justify-center">
                    <Boxes className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-forest">Top Selling Products</h2>
                    <p className="text-xs text-charcoal-muted">Ranked by total sales revenue</p>
                  </div>
                </div>
                <Link
                  href="/products"
                  className="text-xs font-semibold text-burgundy hover:underline inline-flex items-center gap-1"
                >
                  Catalogue <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              {data.topProducts.length === 0 ? (
                <p className="text-sm text-charcoal-muted py-6 text-center">
                  Product rankings will appear once orders are created.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.topProducts.map((p: any, idx: number) => {
                    const pct = Math.max(
                      8,
                      Math.round(((Number(p.revenue) || 0) / maxProductRevenue) * 100),
                    );
                    return (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 h-6 rounded-lg bg-[#F7F3EE] text-forest text-[11px] font-bold flex items-center justify-center shrink-0">
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-forest truncate">{p.name}</p>
                              <p className="text-[11px] text-charcoal-muted">
                                <span className="font-mono">{p.sku}</span> · {p.qty} units sold
                              </p>
                            </div>
                          </div>
                          <span className="text-sm font-bold text-forest tabular-nums shrink-0">
                            {formatINR(p.revenue)}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#EAE2D7]/80 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-forest to-burgundy"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}

function KpiCard({
  title,
  value,
  badge,
  badgeTone,
  meta,
  icon: Icon,
  iconTone,
  accentBar,
  waveColor,
  href,
}: {
  title: string;
  value: string | number;
  badge: string;
  badgeTone: string;
  meta: string;
  icon: React.ComponentType<{ className?: string }>;
  iconTone: string;
  accentBar: string;
  waveColor: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="kf-card relative overflow-hidden p-5 pb-6 group hover:-translate-y-0.5 hover:shadow-card-hover transition-all"
    >
      {/* Left hairline accent */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${accentBar} opacity-90`} />

      {/* Subtle bottom decorative wave */}
      <svg
        viewBox="0 0 320 60"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-12 opacity-60"
        aria-hidden="true"
      >
        <path
          d="M0,38 C60,18 110,54 175,32 C230,14 275,34 320,20 L320,60 L0,60 Z"
          fill={waveColor}
        />
      </svg>

      <div className="relative">
        <div className="flex items-center gap-2.5 mb-2.5">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconTone}`}>
            <Icon className="w-[18px] h-[18px]" />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal-muted leading-tight">
            {title}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2">
          <p className="text-[28px] leading-none font-extrabold text-forest tabular-nums">
            {value}
          </p>
          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${badgeTone}`}>
            {badge}
          </span>
        </div>

        <p className="text-xs text-charcoal-muted mt-2 flex items-center justify-between">
          <span className="truncate">{meta}</span>
          <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-burgundy transition shrink-0" />
        </p>
      </div>
    </Link>
  );
}
