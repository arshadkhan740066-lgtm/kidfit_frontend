'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ArrowDownUp, Search, SlidersHorizontal } from 'lucide-react';
import AppShell from '@/components/AppShell';
import {
  LoadingSpinner,
  Modal,
  PageHeader,
  Pagination,
  useToast,
} from '@/components/ui';
import { apiFetch, formatDate, formatINR } from '@/lib/api';

export default function InventoryPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<'balances' | 'movements'>('balances');
  const [overview, setOverview] = useState<any>(null);
  const [balances, setBalances] = useState<any>({ items: [], total: 0, page: 1, totalPages: 1 });
  const [movements, setMovements] = useState<any>({ items: [], total: 0, page: 1, totalPages: 1 });
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [adjOpen, setAdjOpen] = useState(false);
  const [adjForm, setAdjForm] = useState({
    variantId: '',
    quantityDelta: '1',
    type: 'ADJUSTMENT',
    reason: '',
  });
  const [variants, setVariants] = useState<any[]>([]);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '20' });
    if (search.trim()) params.set('search', search.trim());
    if (filter && tab === 'balances') params.set('filter', filter);

    Promise.all([
      apiFetch('/inventory/overview'),
      tab === 'balances'
        ? apiFetch(`/inventory?${params}`)
        : apiFetch(`/inventory/movements?${params}`),
    ])
      .then(([ov, res]) => {
        setOverview(ov);
        if (tab === 'balances') setBalances(res);
        else setMovements(res);
      })
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [tab, page, search, filter, toast]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const openAdjust = async (variantId = '') => {
    setAdjForm({ variantId, quantityDelta: '1', type: 'ADJUSTMENT', reason: '' });
    if (variants.length === 0) {
      const v = await apiFetch('/variants');
      setVariants(v || []);
    }
    setAdjOpen(true);
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/inventory/adjustments', {
        method: 'POST',
        body: JSON.stringify({
          variantId: adjForm.variantId,
          quantityDelta: Number(adjForm.quantityDelta),
          type: adjForm.type,
          reason: adjForm.reason,
        }),
      });
      toast('Stock adjusted & movement recorded');
      setAdjOpen(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Inventory & Stock Ledger"
        subtitle="Real-time variant-level balances with immutable stock movement audit trail."
        actions={
          <button onClick={() => openAdjust()} className="kf-btn-primary">
            <SlidersHorizontal className="w-4 h-4" /> Stock Adjustment
          </button>
        }
      />

      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <button
            onClick={() => { setTab('balances'); setFilter(''); setPage(1); }}
            className={`kf-card relative overflow-hidden p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-card-hover ${
              tab === 'balances' && filter === '' ? 'ring-2 ring-forest/35' : ''
            }`}
          >
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-forest" />
            <p className="text-[11px] text-charcoal-muted font-bold uppercase tracking-wider">Total Stock</p>
            <p className="text-2xl font-extrabold text-forest tabular-nums mt-1">{overview.totalStock}</p>
            <p className="text-[11px] text-charcoal-muted mt-1">{overview.totalSkus} tracked SKUs · Click to view all</p>
          </button>

          <button
            onClick={() => { setTab('balances'); setFilter('low'); setPage(1); }}
            className={`kf-card relative overflow-hidden p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-card-hover ${
              tab === 'balances' && filter === 'low' ? 'ring-2 ring-[#C9A45C]/70' : ''
            }`}
          >
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#C9A45C]" />
            <p className="text-[11px] text-charcoal-muted font-bold uppercase tracking-wider">Low Stock SKUs</p>
            <p className="text-2xl font-extrabold text-blush-700 tabular-nums mt-1">{overview.lowStockCount}</p>
            <p className="text-[11px] text-charcoal-muted mt-1">Click to filter low stock</p>
          </button>

          <button
            onClick={() => { setTab('balances'); setFilter('out'); setPage(1); }}
            className={`kf-card relative overflow-hidden p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-card-hover ${
              tab === 'balances' && filter === 'out' ? 'ring-2 ring-burgundy/45' : ''
            }`}
          >
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-burgundy" />
            <p className="text-[11px] text-charcoal-muted font-bold uppercase tracking-wider">Out of Stock</p>
            <p className="text-2xl font-extrabold text-burgundy tabular-nums mt-1">{overview.outOfStockCount}</p>
            <p className="text-[11px] text-charcoal-muted mt-1">Click to filter out-of-stock</p>
          </button>

          <button
            onClick={() => { setTab('movements'); setPage(1); }}
            className={`kf-card relative overflow-hidden p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-card-hover ${
              tab === 'movements' ? 'ring-2 ring-forest/35' : ''
            }`}
          >
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-forest-600" />
            <p className="text-[11px] text-charcoal-muted font-bold uppercase tracking-wider">Stock Value (Cost)</p>
            <p className="text-2xl font-extrabold text-forest tabular-nums mt-1">{formatINR(overview.inventoryValue)}</p>
            <p className="text-[11px] text-charcoal-muted mt-1">Click to view movement ledger</p>
          </button>
        </div>
      )}

      <div className="kf-card overflow-hidden">
        <div className="p-4 border-b border-ivory-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              onClick={() => { setTab('balances'); setPage(1); }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${tab === 'balances' ? 'bg-forest text-white' : 'bg-ivory text-charcoal-muted'}`}
            >
              Stock Balances
            </button>
            <button
              onClick={() => { setTab('movements'); setPage(1); }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${tab === 'movements' ? 'bg-forest text-white' : 'bg-ivory text-charcoal-muted'}`}
            >
              <ArrowDownUp className="w-3.5 h-3.5 inline mr-1" /> Movement Ledger
            </button>
          </div>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-charcoal-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search SKU or product..."
                className="kf-input pl-9 py-2 text-xs w-56"
              />
            </div>
            {tab === 'balances' && (
              <select
                value={filter}
                onChange={(e) => { setFilter(e.target.value); setPage(1); }}
                className="kf-input py-2 text-xs w-36"
              >
                <option value="">All Stock</option>
                <option value="low">Low Stock</option>
                <option value="out">Out of Stock</option>
              </select>
            )}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : tab === 'balances' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px]">
              <thead>
                <tr>
                  <th className="kf-table-th">SKU</th>
                  <th className="kf-table-th">Product</th>
                  <th className="kf-table-th">Size / Colour</th>
                  <th className="kf-table-th">Location</th>
                  <th className="kf-table-th text-right">On Hand</th>
                  <th className="kf-table-th text-right">Reorder</th>
                  <th className="kf-table-th text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {balances.items.map((b: any) => {
                  const low = b.quantityOnHand <= b.variant.reorderLevel;
                  return (
                    <tr key={b.id} className="hover:bg-ivory-50/50">
                      <td className="kf-table-td font-mono text-xs">{b.variant.sku}</td>
                      <td className="kf-table-td font-semibold text-forest">{b.variant.product?.name}</td>
                      <td className="kf-table-td">{b.variant.size} / {b.variant.colour}</td>
                      <td className="kf-table-td text-xs">{b.location?.name}</td>
                      <td className="kf-table-td text-right">
                        <span className={`font-bold px-2.5 py-0.5 rounded-full text-xs ${
                          b.quantityOnHand <= 0 ? 'bg-red-100 text-red-700' : low ? 'bg-orange-soft text-orange-700' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {b.quantityOnHand}
                        </span>
                      </td>
                      <td className="kf-table-td text-right text-charcoal-muted">{b.variant.reorderLevel}</td>
                      <td className="kf-table-td text-right">
                        <button onClick={() => openAdjust(b.variantId)} className="text-xs font-semibold text-burgundy hover:underline">
                          Adjust
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Pagination page={balances.page} totalPages={balances.totalPages} total={balances.total} onChange={setPage} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px]">
              <thead>
                <tr>
                  <th className="kf-table-th">Date</th>
                  <th className="kf-table-th">SKU</th>
                  <th className="kf-table-th">Type</th>
                  <th className="kf-table-th text-right">Delta</th>
                  <th className="kf-table-th text-right">Balance After</th>
                  <th className="kf-table-th">Reason</th>
                  <th className="kf-table-th">Actor</th>
                </tr>
              </thead>
              <tbody>
                {movements.items.map((m: any) => (
                  <tr key={m.id}>
                    <td className="kf-table-td text-xs">{formatDate(m.createdAt)}</td>
                    <td className="kf-table-td font-mono text-xs">{m.variant?.sku}</td>
                    <td className="kf-table-td text-xs font-semibold">{m.type.replace(/_/g, ' ')}</td>
                    <td className={`kf-table-td text-right font-bold ${m.quantityDelta >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                      {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                    </td>
                    <td className="kf-table-td text-right font-semibold">{m.balanceAfter}</td>
                    <td className="kf-table-td text-xs">{m.reason || '-'}</td>
                    <td className="kf-table-td text-xs">{m.actor?.name || 'System'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination page={movements.page} totalPages={movements.totalPages} total={movements.total} onChange={setPage} />
          </div>
        )}
      </div>

      <Modal open={adjOpen} onClose={() => setAdjOpen(false)} title="Manual Stock Adjustment">
        <form onSubmit={handleAdjust} className="space-y-4">
          <div>
            <label className="kf-label">Product Variant (SKU) *</label>
            <select required value={adjForm.variantId} onChange={(e) => setAdjForm({ ...adjForm, variantId: e.target.value })} className="kf-input">
              <option value="">Select SKU</option>
              {variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.sku} — {v.product?.name} ({v.size}/{v.colour}) [Stock: {v.totalStock}]
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="kf-label">Movement Type</label>
              <select value={adjForm.type} onChange={(e) => setAdjForm({ ...adjForm, type: e.target.value })} className="kf-input">
                <option value="ADJUSTMENT">Manual Adjustment</option>
                <option value="DAMAGED">Damaged Write-Off</option>
                <option value="SUPPLIER_RETURN">Supplier Return</option>
              </select>
            </div>
            <div>
              <label className="kf-label">Quantity Delta (+/-) *</label>
              <input type="number" required value={adjForm.quantityDelta} onChange={(e) => setAdjForm({ ...adjForm, quantityDelta: e.target.value })} className="kf-input" />
            </div>
          </div>
          <div>
            <label className="kf-label">Audit Reason *</label>
            <input required value={adjForm.reason} onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })} className="kf-input" placeholder="e.g. Physical cycle count correction" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAdjOpen(false)} className="kf-btn-secondary">Cancel</button>
            <button type="submit" className="kf-btn-primary">Apply Adjustment</button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
