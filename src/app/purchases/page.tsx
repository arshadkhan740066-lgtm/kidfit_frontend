'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CreditCard, PackageCheck, Plus, Search, Trash2 } from 'lucide-react';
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

export default function PurchasesPage() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [variants, setVariants] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [poForm, setPoForm] = useState({
    supplierId: '',
    orderDate: new Date().toISOString().slice(0, 10),
    dueDate: '',
    notes: '',
    items: [{ variantId: '', orderedQty: '10', unitCost: '250', taxRate: '12' }],
  });

  const [receivePo, setReceivePo] = useState<any>(null);
  const [receiptQtys, setReceiptQtys] = useState<Record<string, { recv: string; dmg: string }>>({});

  const [payPo, setPayPo] = useState<any>(null);
  const [payForm, setPayForm] = useState({ accountId: '', amount: '', method: 'BANK_TRANSFER' });

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: '50' });
    if (search.trim()) params.set('search', search.trim());
    apiFetch(`/purchases?${params}`)
      .then((res) => setOrders(res.items || []))
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [search, toast]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const openCreate = async () => {
    const [sup, vars] = await Promise.all([
      apiFetch('/suppliers?limit=100'),
      apiFetch('/variants'),
    ]);
    setSuppliers(sup.items || []);
    setVariants(vars || []);
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/purchases', {
        method: 'POST',
        body: JSON.stringify({
          supplierId: poForm.supplierId,
          orderDate: poForm.orderDate,
          dueDate: poForm.dueDate || undefined,
          notes: poForm.notes || undefined,
          items: poForm.items.map((i) => ({
            variantId: i.variantId,
            orderedQty: Number(i.orderedQty),
            unitCost: Number(i.unitCost),
            taxRate: Number(i.taxRate) || 0,
          })),
        }),
      });
      toast('Purchase order created');
      setCreateOpen(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const openReceive = (po: any) => {
    const map: Record<string, { recv: string; dmg: string }> = {};
    for (const item of po.items) {
      const rem = item.orderedQty - item.receivedQty - item.damagedQty;
      map[item.id] = { recv: String(Math.max(0, rem)), dmg: '0' };
    }
    setReceiptQtys(map);
    setReceivePo(po);
  };

  const handleReceive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivePo) return;
    try {
      await apiFetch(`/purchases/${receivePo.id}/receipts`, {
        method: 'POST',
        body: JSON.stringify({
          idempotencyKey: `grn-${receivePo.id}-${Date.now()}`,
          items: receivePo.items.map((i: any) => ({
            purchaseItemId: i.id,
            receivedQty: Number(receiptQtys[i.id]?.recv || 0),
            damagedQty: Number(receiptQtys[i.id]?.dmg || 0),
          })),
        }),
      });
      toast('Goods received and stock ledger updated');
      setReceivePo(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const openPay = async (po: any) => {
    const accs = await apiFetch('/accounts');
    setAccounts(accs || []);
    const due = Math.max(0, parseFloat(po.totalAmount) - parseFloat(po.paidAmount));
    setPayForm({
      accountId: accs?.[0]?.id || '',
      amount: due.toFixed(2),
      method: 'BANK_TRANSFER',
    });
    setPayPo(po);
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payPo) return;
    try {
      await apiFetch(`/purchases/${payPo.id}/payments`, {
        method: 'POST',
        body: JSON.stringify({
          accountId: payForm.accountId,
          amount: Number(payForm.amount),
          method: payForm.method,
          idempotencyKey: `popay-${payPo.id}-${Date.now()}`,
        }),
      });
      toast('Supplier payment recorded');
      setPayPo(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Purchase Orders"
        subtitle="Order stock from suppliers, record partial/full goods receipts and track payables."
        actions={
          <button onClick={openCreate} className="kf-btn-primary">
            <Plus className="w-4 h-4" /> New Purchase Order
          </button>
        }
      />

      <div className="kf-card overflow-hidden">
        <div className="p-4 border-b border-ivory-200">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-charcoal-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search PO number or supplier..."
              className="kf-input pl-9"
            />
          </div>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : orders.length === 0 ? (
          <EmptyState title="No purchase orders" description="Create your first PO to replenish KidFit stock." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px]">
              <thead>
                <tr>
                  <th className="kf-table-th">PO Number</th>
                  <th className="kf-table-th">Supplier</th>
                  <th className="kf-table-th">Order Date</th>
                  <th className="kf-table-th text-right">Total</th>
                  <th className="kf-table-th text-right">Paid</th>
                  <th className="kf-table-th">Status</th>
                  <th className="kf-table-th">Payment</th>
                  <th className="kf-table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((po) => (
                  <tr key={po.id} className="hover:bg-ivory-50/50">
                    <td className="kf-table-td font-mono text-xs font-semibold">{po.poNumber}</td>
                    <td className="kf-table-td font-semibold text-forest">{po.supplier?.businessName}</td>
                    <td className="kf-table-td text-xs">{formatDate(po.orderDate)}</td>
                    <td className="kf-table-td text-right font-semibold">{formatINR(po.totalAmount)}</td>
                    <td className="kf-table-td text-right">{formatINR(po.paidAmount)}</td>
                    <td className="kf-table-td"><StatusBadge status={po.status} /></td>
                    <td className="kf-table-td"><StatusBadge status={po.paymentStatus} /></td>
                    <td className="kf-table-td text-right">
                      <div className="inline-flex gap-1">
                        {po.status !== 'RECEIVED' && po.status !== 'CANCELLED' && (
                          <button
                            onClick={() => openReceive(po)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-forest-50 text-forest text-xs font-semibold hover:bg-forest-100"
                          >
                            <PackageCheck className="w-3.5 h-3.5" /> Receive
                          </button>
                        )}
                        {po.paymentStatus !== 'PAID' && (
                          <button
                            onClick={() => openPay(po)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-burgundy-50 text-burgundy text-xs font-semibold hover:bg-burgundy-100"
                          >
                            <CreditCard className="w-3.5 h-3.5" /> Pay
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create PO Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Purchase Order" maxWidth="max-w-3xl">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="kf-label">Supplier *</label>
              <select required value={poForm.supplierId} onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })} className="kf-input">
                <option value="">Select supplier</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.businessName}</option>)}
              </select>
            </div>
            <div>
              <label className="kf-label">Order Date</label>
              <input type="date" value={poForm.orderDate} onChange={(e) => setPoForm({ ...poForm, orderDate: e.target.value })} className="kf-input" />
            </div>
            <div>
              <label className="kf-label">Due Date</label>
              <input type="date" value={poForm.dueDate} onChange={(e) => setPoForm({ ...poForm, dueDate: e.target.value })} className="kf-input" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="kf-label mb-0">Line Items</label>
              <button type="button" onClick={() => setPoForm({ ...poForm, items: [...poForm.items, { variantId: '', orderedQty: '10', unitCost: '250', taxRate: '12' }] })} className="text-xs font-semibold text-burgundy hover:underline">
                + Add Line
              </button>
            </div>
            <div className="space-y-2">
              {poForm.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <select
                    required
                    value={item.variantId}
                    onChange={(e) => {
                      const next = [...poForm.items];
                      next[idx].variantId = e.target.value;
                      const v = variants.find((x) => x.id === e.target.value);
                      if (v) next[idx].unitCost = v.costPrice;
                      setPoForm({ ...poForm, items: next });
                    }}
                    className="kf-input text-xs col-span-5"
                  >
                    <option value="">Select SKU</option>
                    {variants.map((v) => <option key={v.id} value={v.id}>{v.sku} — {v.product?.name} ({v.size})</option>)}
                  </select>
                  <input type="number" min="1" placeholder="Qty" value={item.orderedQty} onChange={(e) => { const next = [...poForm.items]; next[idx].orderedQty = e.target.value; setPoForm({ ...poForm, items: next }); }} className="kf-input text-xs col-span-2" />
                  <input type="number" step="0.01" placeholder="Cost" value={item.unitCost} onChange={(e) => { const next = [...poForm.items]; next[idx].unitCost = e.target.value; setPoForm({ ...poForm, items: next }); }} className="kf-input text-xs col-span-2" />
                  <input type="number" step="0.01" placeholder="Tax%" value={item.taxRate} onChange={(e) => { const next = [...poForm.items]; next[idx].taxRate = e.target.value; setPoForm({ ...poForm, items: next }); }} className="kf-input text-xs col-span-2" />
                  <button type="button" onClick={() => setPoForm({ ...poForm, items: poForm.items.filter((_, i) => i !== idx) })} className="text-red-500 p-1.5 col-span-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="kf-btn-secondary">Cancel</button>
            <button type="submit" className="kf-btn-primary">Create PO</button>
          </div>
        </form>
      </Modal>

      {/* Goods Receipt Modal */}
      <Modal open={!!receivePo} onClose={() => setReceivePo(null)} title={receivePo ? `Receive Goods — ${receivePo.poNumber}` : 'Receive Goods'} maxWidth="max-w-2xl">
        {receivePo && (
          <form onSubmit={handleReceive} className="space-y-4">
            <div className="space-y-2">
              {receivePo.items.map((item: any) => {
                const rem = item.orderedQty - item.receivedQty - item.damagedQty;
                return (
                  <div key={item.id} className="p-3 rounded-xl bg-ivory-50 border border-ivory-200 grid grid-cols-12 gap-3 items-center">
                    <div className="col-span-6">
                      <p className="text-sm font-semibold text-forest">{item.variant?.product?.name || item.variant?.sku}</p>
                      <p className="text-xs text-charcoal-muted">SKU: {item.variant?.sku} · Remaining: {rem}</p>
                    </div>
                    <div className="col-span-3">
                      <label className="text-[10px] font-semibold uppercase text-charcoal-muted">Receive Qty</label>
                      <input type="number" min="0" max={rem} value={receiptQtys[item.id]?.recv ?? '0'} onChange={(e) => setReceiptQtys({ ...receiptQtys, [item.id]: { ...receiptQtys[item.id], recv: e.target.value } })} className="kf-input text-xs py-1.5" />
                    </div>
                    <div className="col-span-3">
                      <label className="text-[10px] font-semibold uppercase text-charcoal-muted">Damaged</label>
                      <input type="number" min="0" max={rem} value={receiptQtys[item.id]?.dmg ?? '0'} onChange={(e) => setReceiptQtys({ ...receiptQtys, [item.id]: { ...receiptQtys[item.id], dmg: e.target.value } })} className="kf-input text-xs py-1.5" />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReceivePo(null)} className="kf-btn-secondary">Cancel</button>
              <button type="submit" className="kf-btn-primary">Confirm Receipt</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Supplier Payment Modal */}
      <Modal open={!!payPo} onClose={() => setPayPo(null)} title={payPo ? `Pay Supplier — ${payPo.poNumber}` : 'Payment'} maxWidth="max-w-md">
        {payPo && (
          <form onSubmit={handlePay} className="space-y-4">
            <div>
              <label className="kf-label">Pay From Account *</label>
              <select required value={payForm.accountId} onChange={(e) => setPayForm({ ...payForm, accountId: e.target.value })} className="kf-input">
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatINR(a.balance)})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="kf-label">Amount *</label>
                <input type="number" step="0.01" required value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} className="kf-input" />
              </div>
              <div>
                <label className="kf-label">Method</label>
                <select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })} className="kf-input">
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="UPI">UPI</option>
                  <option value="CASH">Cash</option>
                  <option value="CARD">Card</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPayPo(null)} className="kf-btn-secondary">Cancel</button>
              <button type="submit" className="kf-btn-primary">Record Payment</button>
            </div>
          </form>
        )}
      </Modal>
    </AppShell>
  );
}
