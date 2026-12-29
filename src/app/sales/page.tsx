'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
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

export default function SalesPage() {
  const { toast } = useToast();
  const [sales, setSales] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [variants, setVariants] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    customerId: '',
    discountAmount: '0',
    shippingAmount: '0',
    confirmImmediately: true,
    notes: '',
    items: [{ variantId: '', quantity: '1', unitPrice: '' }],
  });

  const [paySale, setPaySale] = useState<any>(null);
  const [payForm, setPayForm] = useState({ accountId: '', amount: '', method: 'UPI' });
  const [invoice, setInvoice] = useState<any>(null);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: '50' });
    if (search.trim()) params.set('search', search.trim());
    if (status) params.set('status', status);
    apiFetch(`/sales?${params}`)
      .then((res) => setSales(res.items || []))
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [search, status, toast]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const openCreate = async () => {
    const [cust, vars] = await Promise.all([
      apiFetch('/customers?limit=100'),
      apiFetch('/variants'),
    ]);
    setCustomers(cust.items || []);
    setVariants(vars || []);
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/sales', {
        method: 'POST',
        body: JSON.stringify({
          customerId: form.customerId || undefined,
          discountAmount: Number(form.discountAmount) || 0,
          shippingAmount: Number(form.shippingAmount) || 0,
          confirmImmediately: form.confirmImmediately,
          notes: form.notes || undefined,
          items: form.items.map((i) => ({
            variantId: i.variantId,
            quantity: Number(i.quantity),
            unitPrice: i.unitPrice ? Number(i.unitPrice) : undefined,
          })),
        }),
      });
      toast('Order created successfully');
      setCreateOpen(false);
      setForm({
        customerId: '',
        discountAmount: '0',
        shippingAmount: '0',
        confirmImmediately: true,
        notes: '',
        items: [{ variantId: '', quantity: '1', unitPrice: '' }],
      });
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleConfirm = async (id: string) => {
    try {
      await apiFetch(`/sales/${id}/confirm`, {
        method: 'POST',
        body: JSON.stringify({ idempotencyKey: `cfm-${id}` }),
      });
      toast('Order confirmed & stock deducted');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const openPay = async (s: any) => {
    const accs = await apiFetch('/accounts');
    setAccounts(accs || []);
    const due = Math.max(0, parseFloat(s.totalAmount) - parseFloat(s.paidAmount));
    setPayForm({
      accountId: accs?.[0]?.id || '',
      amount: due.toFixed(2),
      method: 'UPI',
    });
    setPaySale(s);
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paySale) return;
    try {
      await apiFetch(`/sales/${paySale.id}/payments`, {
        method: 'POST',
        body: JSON.stringify({
          accountId: payForm.accountId,
          amount: Number(payForm.amount),
          method: payForm.method,
          idempotencyKey: `pay-${paySale.id}-${Date.now()}`,
        }),
      });
      toast('Customer payment recorded');
      setPaySale(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Sales & Orders"
        subtitle="Create orders with server-calculated totals, deduct variant stock once, collect payments and print invoices."
        actions={
          <button onClick={openCreate} className="kf-btn-primary">
            <Plus className="w-4 h-4" /> New Order
          </button>
        }
      />

      <div className="kf-card overflow-hidden">
        <div className="p-4 border-b border-ivory-200 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-charcoal-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search invoice or customer..." className="kf-input pl-9" />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="kf-input sm:w-44">
            <option value="">All Statuses</option>
            {['DRAFT', 'CONFIRMED', 'PROCESSING', 'READY', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED'].map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : sales.length === 0 ? (
          <EmptyState title="No orders yet" description="Create your first KidFit sale or order." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px]">
              <thead>
                <tr>
                  <th className="kf-table-th">Invoice</th>
                  <th className="kf-table-th">Customer</th>
                  <th className="kf-table-th">Date</th>
                  <th className="kf-table-th text-right">Total</th>
                  <th className="kf-table-th text-right">Paid</th>
                  <th className="kf-table-th">Order Status</th>
                  <th className="kf-table-th">Payment</th>
                  <th className="kf-table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s.id} className="hover:bg-ivory-50/50">
                    <td className="kf-table-td font-mono text-xs font-semibold">{s.invoiceNumber}</td>
                    <td className="kf-table-td font-semibold text-forest">{s.customerNameSnapshot}</td>
                    <td className="kf-table-td text-xs">{formatDate(s.saleDate)}</td>
                    <td className="kf-table-td text-right font-bold">{formatINR(s.totalAmount)}</td>
                    <td className="kf-table-td text-right">{formatINR(s.paidAmount)}</td>
                    <td className="kf-table-td"><StatusBadge status={s.status} /></td>
                    <td className="kf-table-td"><StatusBadge status={s.paymentStatus} /></td>
                    <td className="kf-table-td text-right">
                      <div className="inline-flex items-center gap-1">
                        {s.status === 'DRAFT' && (
                          <button onClick={() => handleConfirm(s.id)} className="px-2 py-1 rounded-lg bg-forest-50 text-forest text-xs font-semibold hover:bg-forest-100 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Confirm
                          </button>
                        )}
                        {s.paymentStatus !== 'PAID' && s.status !== 'CANCELLED' && (
                          <button onClick={() => openPay(s)} className="px-2 py-1 rounded-lg bg-burgundy-50 text-burgundy text-xs font-semibold hover:bg-burgundy-100 inline-flex items-center gap-1">
                            <CreditCard className="w-3.5 h-3.5" /> Pay
                          </button>
                        )}
                        <button onClick={() => apiFetch(`/sales/${s.id}`).then(setInvoice)} className="p-1.5 rounded-lg hover:bg-ivory text-forest" title="View / Print Invoice">
                          <Printer className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Order Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create New Order / Sale" maxWidth="max-w-3xl">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="kf-label">Customer (leave blank for Walk-in)</label>
              <select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} className="kf-input">
                <option value="">Walk-in Customer</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
              </select>
            </div>
            <div>
              <label className="kf-label">Order Discount (₹)</label>
              <input type="number" step="0.01" min="0" value={form.discountAmount} onChange={(e) => setForm({ ...form, discountAmount: e.target.value })} className="kf-input" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="kf-label mb-0">Order Line Items</label>
              <button type="button" onClick={() => setForm({ ...form, items: [...form.items, { variantId: '', quantity: '1', unitPrice: '' }] })} className="text-xs font-semibold text-burgundy hover:underline">
                + Add Item
              </button>
            </div>
            <div className="space-y-2">
              {form.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <select
                    required
                    value={item.variantId}
                    onChange={(e) => {
                      const next = [...form.items];
                      next[idx].variantId = e.target.value;
                      const v = variants.find((x) => x.id === e.target.value);
                      if (v) next[idx].unitPrice = v.sellingPrice;
                      setForm({ ...form, items: next });
                    }}
                    className="kf-input text-xs col-span-6"
                  >
                    <option value="">Select Variant (SKU)</option>
                    {variants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.sku} — {v.product?.name} ({v.size}/{v.colour}) [Avail: {v.totalStock}]
                      </option>
                    ))}
                  </select>
                  <input type="number" min="1" placeholder="Qty" value={item.quantity} onChange={(e) => { const next = [...form.items]; next[idx].quantity = e.target.value; setForm({ ...form, items: next }); }} className="kf-input text-xs col-span-2" />
                  <input type="number" step="0.01" placeholder="Price" value={item.unitPrice} onChange={(e) => { const next = [...form.items]; next[idx].unitPrice = e.target.value; setForm({ ...form, items: next }); }} className="kf-input text-xs col-span-3" />
                  <button type="button" onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })} className="text-red-500 p-1.5 col-span-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-charcoal">
            <input type="checkbox" checked={form.confirmImmediately} onChange={(e) => setForm({ ...form, confirmImmediately: e.target.checked })} className="rounded accent-burgundy" />
            Confirm order & deduct variant stock immediately
          </label>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="kf-btn-secondary">Cancel</button>
            <button type="submit" className="kf-btn-primary">Create Order</button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal open={!!paySale} onClose={() => setPaySale(null)} title={paySale ? `Collect Payment — ${paySale.invoiceNumber}` : 'Payment'} maxWidth="max-w-md">
        {paySale && (
          <form onSubmit={handlePay} className="space-y-4">
            <div>
              <label className="kf-label">Deposit Into Account *</label>
              <select required value={payForm.accountId} onChange={(e) => setPayForm({ ...payForm, accountId: e.target.value })} className="kf-input">
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({formatINR(a.balance)})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="kf-label">Amount (₹) *</label>
                <input type="number" step="0.01" required value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} className="kf-input" />
              </div>
              <div>
                <label className="kf-label">Method</label>
                <select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })} className="kf-input">
                  <option value="UPI">UPI</option>
                  <option value="CASH">Cash</option>
                  <option value="CARD">Card</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPaySale(null)} className="kf-btn-secondary">Cancel</button>
              <button type="submit" className="kf-btn-primary">Save Payment</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Printable Invoice Modal */}
      <Modal open={!!invoice} onClose={() => setInvoice(null)} title={invoice ? `Invoice ${invoice.invoiceNumber}` : 'Invoice'} maxWidth="max-w-2xl">
        {invoice && (
          <div className="space-y-5">
            <div className="flex items-start justify-between border-b border-ivory-200 pb-4">
              <div>
                <h2 className="text-2xl font-extrabold text-burgundy">KidFit</h2>
                <p className="text-xs text-charcoal-muted">Tax Invoice / Retail Receipt</p>
              </div>
              <div className="text-right text-xs">
                <p className="font-mono font-bold text-forest">{invoice.invoiceNumber}</p>
                <p className="text-charcoal-muted">Date: {formatDate(invoice.saleDate)}</p>
                <p className="text-charcoal-muted">Customer: {invoice.customerNameSnapshot}</p>
              </div>
            </div>
            <table className="w-full text-xs">
              <thead>
                <tr>
                  <th className="kf-table-th">Item / SKU</th>
                  <th className="kf-table-th text-right">Qty</th>
                  <th className="kf-table-th text-right">Unit Price</th>
                  <th className="kf-table-th text-right">Tax%</th>
                  <th className="kf-table-th text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((it: any) => (
                  <tr key={it.id}>
                    <td className="kf-table-td">
                      <span className="font-semibold">{it.productNameSnapshot}</span>
                      <span className="block text-[10px] font-mono text-charcoal-muted">{it.skuSnapshot}</span>
                    </td>
                    <td className="kf-table-td text-right">{it.quantity}</td>
                    <td className="kf-table-td text-right">{formatINR(it.unitPrice)}</td>
                    <td className="kf-table-td text-right">{it.taxRate}%</td>
                    <td className="kf-table-td text-right font-semibold">{formatINR(it.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-end">
              <div className="w-60 space-y-1 text-xs">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(invoice.subtotal)}</span></div>
                <div className="flex justify-between"><span>Discount</span><span>-{formatINR(invoice.discountAmount)}</span></div>
                <div className="flex justify-between"><span>Tax (GST)</span><span>{formatINR(invoice.taxAmount)}</span></div>
                <div className="flex justify-between font-bold text-sm text-forest border-t border-ivory-200 pt-1.5">
                  <span>Grand Total</span><span>{formatINR(invoice.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-semibold"><span>Paid</span><span>{formatINR(invoice.paidAmount)}</span></div>
              </div>
            </div>
            <div className="flex justify-end gap-2 print:hidden">
              <button onClick={() => window.print()} className="kf-btn-primary">
                <Printer className="w-4 h-4" /> Print Invoice
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
