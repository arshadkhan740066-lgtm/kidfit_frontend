'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AppShell from '@/components/AppShell';
import { LoadingSpinner, PageHeader, StatusBadge, useToast } from '@/components/ui';
import { apiFetch, downloadCsv, formatDate, formatINR } from '@/lib/api';

type Tab = 'sales' | 'purchases' | 'inventory' | 'financial' | 'products';

export default function ReportsPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>('sales');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const qs = params.toString() ? `?${params}` : '';
    apiFetch(`/reports/${tab}${qs}`)
      .then(setData)
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [tab, from, to, toast]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AppShell>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Real database-backed sales, purchase, inventory, financial and product performance reports."
        actions={
          tab === 'sales' ? (
            <button
              onClick={() => downloadCsv(`/reports/sales/export?from=${from}&to=${to}`, 'kidfit-sales-report.csv')}
              className="kf-btn-primary"
            >
              <Download className="w-4 h-4" /> Export Sales CSV
            </button>
          ) : undefined
        }
      />

      <div className="kf-card p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['sales', 'purchases', 'inventory', 'financial', 'products'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize ${
                tab === t ? 'bg-forest text-white' : 'bg-ivory text-charcoal-muted'
              }`}
            >
              {t === 'products' ? 'Product Performance' : t}
            </button>
          ))}
        </div>
        {(tab === 'sales' || tab === 'purchases' || tab === 'financial') && (
          <div className="flex items-center gap-2 text-xs">
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="kf-input py-1.5 text-xs w-36" />
            <span className="text-charcoal-muted">to</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="kf-input py-1.5 text-xs w-36" />
          </div>
        )}
      </div>

      {loading || !data ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          {tab === 'sales' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Stat label="Orders" value={data.summary.orderCount} sub="View all orders" onClick={() => setTab('products')} />
                <Stat label="Total Revenue" value={formatINR(data.summary.totalRevenue)} accent="bg-forest" sub="Collected + due" onClick={() => setTab('financial')} />
                <Stat label="Collected" value={formatINR(data.summary.totalCollected)} accent="bg-forest-600" sub="Received payments" onClick={() => setTab('financial')} />
                <Stat label="Outstanding Due" value={formatINR(data.summary.totalDue)} accent="bg-burgundy" sub="See financial tab" onClick={() => setTab('financial')} />
              </div>
              {data.series?.length > 0 && (
                <div className="kf-card p-5 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.series}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ECE8D9" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: any) => formatINR(v)} />
                      <Bar dataKey="revenue" fill="#123D35" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="kf-card overflow-x-auto">
                <table className="w-full min-w-[650px]">
                  <thead>
                    <tr>
                      <th className="kf-table-th">Invoice</th>
                      <th className="kf-table-th">Date</th>
                      <th className="kf-table-th">Customer</th>
                      <th className="kf-table-th">Status</th>
                      <th className="kf-table-th text-right">Total</th>
                      <th className="kf-table-th text-right">Paid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((r: any) => (
                      <tr key={r.id}>
                        <td className="kf-table-td font-mono text-xs">{r.invoiceNumber}</td>
                        <td className="kf-table-td text-xs">{formatDate(r.saleDate)}</td>
                        <td className="kf-table-td font-semibold text-forest">{r.customerNameSnapshot}</td>
                        <td className="kf-table-td"><StatusBadge status={r.status} /></td>
                        <td className="kf-table-td text-right font-semibold">{formatINR(r.totalAmount)}</td>
                        <td className="kf-table-td text-right">{formatINR(r.paidAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'purchases' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Stat label="Purchase Orders" value={data.summary.orderCount} sub="All supplier POs" />
                <Stat label="Total Amount" value={formatINR(data.summary.totalAmount)} accent="bg-forest" sub="View financial summary" onClick={() => setTab('financial')} />
                <Stat label="Total Paid" value={formatINR(data.summary.totalPaid)} accent="bg-forest-600" sub="Supplier settlements" />
                <Stat label="Total Payable" value={formatINR(data.summary.totalPayable)} accent="bg-burgundy" sub="Pending supplier dues" onClick={() => setTab('financial')} />
              </div>
              <div className="kf-card overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="kf-table-th">PO #</th>
                      <th className="kf-table-th">Supplier</th>
                      <th className="kf-table-th">Date</th>
                      <th className="kf-table-th">Status</th>
                      <th className="kf-table-th text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((r: any) => (
                      <tr key={r.id}>
                        <td className="kf-table-td font-mono text-xs">{r.poNumber}</td>
                        <td className="kf-table-td font-semibold text-forest">{r.supplier?.businessName}</td>
                        <td className="kf-table-td text-xs">{formatDate(r.orderDate)}</td>
                        <td className="kf-table-td"><StatusBadge status={r.status} /></td>
                        <td className="kf-table-td text-right font-semibold">{formatINR(r.totalAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'inventory' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Stat label="Total SKUs" value={data.summary.skuCount} sub="Product performance" onClick={() => setTab('products')} />
                <Stat label="Total Units" value={data.summary.totalUnits} accent="bg-forest" sub="On-hand across variants" />
                <Stat label="Cost Valuation" value={formatINR(data.summary.totalCostValue)} accent="bg-burgundy" sub="See financial report" onClick={() => setTab('financial')} />
                <Stat label="Retail Valuation" value={formatINR(data.summary.totalRetailValue)} accent="bg-[#C9A45C]" sub="Potential sales value" />
              </div>
              <div className="kf-card overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="kf-table-th">SKU</th>
                      <th className="kf-table-th">Product</th>
                      <th className="kf-table-th">Variant</th>
                      <th className="kf-table-th text-right">On Hand</th>
                      <th className="kf-table-th text-right">Cost Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((r: any) => (
                      <tr key={r.id}>
                        <td className="kf-table-td font-mono text-xs">{r.sku}</td>
                        <td className="kf-table-td font-semibold text-forest">{r.productName}</td>
                        <td className="kf-table-td text-xs">{r.size} / {r.colour}</td>
                        <td className="kf-table-td text-right font-bold">{r.quantityOnHand}</td>
                        <td className="kf-table-td text-right">{formatINR(r.costValue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'financial' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Stat label="Sales Revenue" value={formatINR(data.summary.revenue)} accent="bg-forest" sub="Open sales report" onClick={() => setTab('sales')} />
                <Stat label="Est. COGS" value={formatINR(data.summary.estimatedCogs)} accent="bg-[#C9A45C]" sub="Open inventory report" onClick={() => setTab('inventory')} />
                <Stat label="Operating Expenses" value={formatINR(data.summary.expenses)} accent="bg-burgundy" sub="From expense ledger" />
                <Stat label="Est. Net Profit" value={formatINR(data.summary.netProfitEstimate)} accent="bg-forest-600" sub="Gross margin minus expenses" onClick={() => setTab('products')} />
              </div>
              <p className="text-xs text-charcoal-muted bg-ivory-50 border border-ivory-200 rounded-xl px-4 py-3">
                Note: {data.summary.note}
              </p>
            </div>
          )}

          {tab === 'products' && Array.isArray(data) && (
            <div className="kf-card overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="kf-table-th">SKU</th>
                    <th className="kf-table-th">Product</th>
                    <th className="kf-table-th text-right">Units Sold</th>
                    <th className="kf-table-th text-right">Revenue</th>
                    <th className="kf-table-th text-right">Gross Margin</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((p: any) => (
                    <tr key={p.sku}>
                      <td className="kf-table-td font-mono text-xs">{p.sku}</td>
                      <td className="kf-table-td font-semibold text-forest">{p.productName}</td>
                      <td className="kf-table-td text-right">{p.unitsSold}</td>
                      <td className="kf-table-td text-right font-semibold">{formatINR(p.revenue)}</td>
                      <td className="kf-table-td text-right text-emerald-700 font-semibold">{formatINR(p.grossMargin)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}

function Stat({
  label,
  value,
  sub,
  accent = 'bg-forest',
  onClick,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
  onClick?: () => void;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      onClick={onClick}
      className={`kf-card relative overflow-hidden p-4 text-left ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-card-hover transition-all' : ''
      }`}
    >
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${accent} opacity-90`} />
      <p className="text-[11px] font-bold uppercase tracking-wider text-charcoal-muted">{label}</p>
      <p className="text-xl font-extrabold text-forest tabular-nums mt-1">{value}</p>
      {sub && <p className="text-[11px] text-charcoal-muted mt-1">{sub}</p>}
    </Tag>
  );
}
