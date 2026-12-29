'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import AppShell from '@/components/AppShell';
import {
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
  StatusBadge,
  useToast,
} from '@/components/ui';
import { apiFetch, formatDate, formatINR } from '@/lib/api';

export default function ReturnsPage() {
  const { toast } = useToast();
  const [returns, setReturns] = useState<any[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  const [selectedSale, setSelectedSale] = useState<any>(null);
  const [form, setForm] = useState({
    saleId: '',
    saleItemId: '',
    quantity: '1',
    reason: 'Size mismatch',
    condition: 'SELLABLE',
    disposition: 'RESTOCK',
    inspected: true,
    refundAccountId: '',
  });

  const load = useCallback(() => {
    setLoading(true);
    apiFetch('/returns')
      .then((res) => setReturns(res.items || []))
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = async () => {
    const [s, a] = await Promise.all([apiFetch('/sales?limit=50'), apiFetch('/accounts')]);
    setSales(s.items || []);
    setAccounts(a || []);
    setForm((f) => ({ ...f, refundAccountId: a?.[0]?.id || '' }));
    setOpen(true);
  };

  const handleSelectSale = async (saleId: string) => {
    if (!saleId) {
      setSelectedSale(null);
      setForm({ ...form, saleId: '', saleItemId: '' });
      return;
    }
    const detail = await apiFetch(`/sales/${saleId}`);
    setSelectedSale(detail);
    setForm({
      ...form,
      saleId,
      saleItemId: detail.items?.[0]?.id || '',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/returns', {
        method: 'POST',
        body: JSON.stringify({
          saleId: form.saleId,
          reason: form.reason,
          disposition: form.disposition,
          inspected: form.inspected,
          refundAccountId: form.refundAccountId || undefined,
          items: [
            {
              saleItemId: form.saleItemId,
              quantity: Number(form.quantity),
              condition: form.condition,
            },
          ],
        }),
      });
      toast('Return processed & ledger updated');
      setOpen(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Returns & Exchanges"
        subtitle="Link returns to original sales, inspect goods before restocking and track refunds."
        actions={
          <button onClick={openCreate} className="kf-btn-primary">
            <Plus className="w-4 h-4" /> Process Return
          </button>
        }
      />

      <div className="kf-card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : returns.length === 0 ? (
          <EmptyState title="No returns recorded" description="Customer returns and size exchanges will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr>
                  <th className="kf-table-th">Return #</th>
                  <th className="kf-table-th">Original Invoice</th>
                  <th className="kf-table-th">Reason</th>
                  <th className="kf-table-th">Disposition</th>
                  <th className="kf-table-th text-right">Refund</th>
                  <th className="kf-table-th">Date</th>
                </tr>
              </thead>
              <tbody>
                {returns.map((r) => (
                  <tr key={r.id}>
                    <td className="kf-table-td font-mono text-xs font-semibold">{r.returnNumber}</td>
                    <td className="kf-table-td font-mono text-xs">{r.sale?.invoiceNumber}</td>
                    <td className="kf-table-td">{r.reason}</td>
                    <td className="kf-table-td"><StatusBadge status={r.disposition} /></td>
                    <td className="kf-table-td text-right font-semibold text-burgundy">{formatINR(r.refundAmount)}</td>
                    <td className="kf-table-td text-xs">{formatDate(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Process Customer Return">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="kf-label">Original Sale / Invoice *</label>
            <select required value={form.saleId} onChange={(e) => handleSelectSale(e.target.value)} className="kf-input">
              <option value="">Select Invoice</option>
              {sales.map((s) => (
                <option key={s.id} value={s.id}>{s.invoiceNumber} — {s.customerNameSnapshot} ({formatINR(s.totalAmount)})</option>
              ))}
            </select>
          </div>
          {selectedSale && (
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="kf-label">Item *</label>
                <select required value={form.saleItemId} onChange={(e) => setForm({ ...form, saleItemId: e.target.value })} className="kf-input">
                  {selectedSale.items.map((it: any) => (
                    <option key={it.id} value={it.id}>{it.skuSnapshot} — Qty sold: {it.quantity}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="kf-label">Return Qty</label>
                <input type="number" min="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="kf-input" />
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="kf-label">Condition</label>
              <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} className="kf-input">
                <option value="SELLABLE">Sellable</option>
                <option value="DAMAGED">Damaged</option>
              </select>
            </div>
            <div>
              <label className="kf-label">Disposition</label>
              <select value={form.disposition} onChange={(e) => setForm({ ...form, disposition: e.target.value })} className="kf-input">
                <option value="RESTOCK">Restock & Refund</option>
                <option value="DAMAGED">Damaged Write-Off</option>
                <option value="REFUND_ONLY">Refund Only</option>
              </select>
            </div>
          </div>
          <div>
            <label className="kf-label">Reason *</label>
            <input required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="kf-input" />
          </div>
          <div>
            <label className="kf-label">Refund From Account</label>
            <select value={form.refundAccountId} onChange={(e) => setForm({ ...form, refundAccountId: e.target.value })} className="kf-input">
              <option value="">No refund payout</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.inspected} onChange={(e) => setForm({ ...form, inspected: e.target.checked })} className="accent-burgundy" />
            Goods inspected (only sellable inspected goods will be restocked)
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="kf-btn-secondary">Cancel</button>
            <button type="submit" className="kf-btn-primary">Submit Return</button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
