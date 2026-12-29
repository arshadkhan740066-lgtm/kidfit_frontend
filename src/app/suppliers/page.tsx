'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Pencil, Plus, Search } from 'lucide-react';
import AppShell from '@/components/AppShell';
import {
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
  Pagination,
  StatusBadge,
  useToast,
} from '@/components/ui';
import { apiFetch, formatDate, formatINR } from '@/lib/api';

const EMPTY = {
  businessName: '',
  contactPerson: '',
  phone: '',
  email: '',
  taxId: '',
  paymentTerms: 'Net 30',
  address: '',
  notes: '',
};

export default function SuppliersPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any>({ items: [], total: 0, page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ ...EMPTY });
  const [detail, setDetail] = useState<any>(null);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '15' });
    if (search.trim()) params.set('search', search.trim());
    apiFetch(`/suppliers?${params}`)
      .then(setData)
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [page, search, toast]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...form, email: form.email.trim() || undefined };
      if (editing) {
        await apiFetch(`/suppliers/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        toast('Supplier updated');
      } else {
        await apiFetch('/suppliers', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast('Supplier added');
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Suppliers"
        subtitle="Track apparel vendors, tax/GSTIN info, payment terms and payables."
        actions={
          <button
            onClick={() => {
              setEditing(null);
              setForm({ ...EMPTY });
              setModalOpen(true);
            }}
            className="kf-btn-primary"
          >
            <Plus className="w-4 h-4" /> Add Supplier
          </button>
        }
      />

      <div className="kf-card overflow-hidden">
        <div className="p-4 border-b border-ivory-200">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-charcoal-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search business name, contact, phone..."
              className="kf-input pl-9"
            />
          </div>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : data.items.length === 0 ? (
          <EmptyState title="No suppliers yet" description="Add your first apparel supplier." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr>
                  <th className="kf-table-th">Code</th>
                  <th className="kf-table-th">Business Name</th>
                  <th className="kf-table-th">Contact</th>
                  <th className="kf-table-th">Phone</th>
                  <th className="kf-table-th">Terms</th>
                  <th className="kf-table-th">Status</th>
                  <th className="kf-table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((s: any) => (
                  <tr key={s.id} className="hover:bg-ivory-50/50">
                    <td className="kf-table-td font-mono text-xs">{s.code}</td>
                    <td className="kf-table-td font-semibold text-forest">{s.businessName}</td>
                    <td className="kf-table-td">{s.contactPerson || '-'}</td>
                    <td className="kf-table-td">{s.phone || '-'}</td>
                    <td className="kf-table-td">{s.paymentTerms || '-'}</td>
                    <td className="kf-table-td">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="kf-table-td text-right">
                      <div className="inline-flex gap-1">
                        <button
                          onClick={() =>
                            apiFetch(`/suppliers/${s.id}`).then(setDetail)
                          }
                          className="p-1.5 rounded-lg hover:bg-ivory text-forest"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setEditing(s);
                            setForm({
                              businessName: s.businessName || '',
                              contactPerson: s.contactPerson || '',
                              phone: s.phone || '',
                              email: s.email || '',
                              taxId: s.taxId || '',
                              paymentTerms: s.paymentTerms || '',
                              address: s.address || '',
                              notes: s.notes || '',
                            });
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg hover:bg-ivory text-forest"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Supplier' : 'Add Supplier'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="kf-label">Business Name *</label>
            <input
              required
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="kf-input"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="kf-label">Contact Person</label>
              <input
                value={form.contactPerson}
                onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                className="kf-input"
              />
            </div>
            <div>
              <label className="kf-label">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="kf-input"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="kf-label">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="kf-input"
              />
            </div>
            <div>
              <label className="kf-label">GSTIN / Tax ID</label>
              <input
                value={form.taxId}
                onChange={(e) => setForm({ ...form, taxId: e.target.value })}
                className="kf-input"
              />
            </div>
          </div>
          <div>
            <label className="kf-label">Payment Terms</label>
            <input
              value={form.paymentTerms}
              onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })}
              className="kf-input"
            />
          </div>
          <div>
            <label className="kf-label">Address</label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="kf-input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="kf-btn-secondary">
              Cancel
            </button>
            <button type="submit" className="kf-btn-primary">Save Supplier</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `${detail.businessName} (${detail.code})` : 'Supplier'}
        maxWidth="max-w-2xl"
      >
        {detail && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-ivory-50 p-3">
                <p className="text-[11px] text-charcoal-muted">Purchased</p>
                <p className="text-lg font-bold text-forest">{formatINR(detail.summary.totalPurchased)}</p>
              </div>
              <div className="rounded-xl bg-ivory-50 p-3">
                <p className="text-[11px] text-charcoal-muted">Paid</p>
                <p className="text-lg font-bold text-emerald-700">{formatINR(detail.summary.totalPaid)}</p>
              </div>
              <div className="rounded-xl bg-orange-soft p-3">
                <p className="text-[11px] text-orange-800">Payable</p>
                <p className="text-lg font-bold text-orange-800">{formatINR(detail.summary.outstandingPayable)}</p>
              </div>
            </div>
            <div className="border border-ivory-200 rounded-xl overflow-hidden">
              <table className="w-full text-xs">
                <thead>
                  <tr>
                    <th className="kf-table-th">PO Number</th>
                    <th className="kf-table-th">Date</th>
                    <th className="kf-table-th">Status</th>
                    <th className="kf-table-th text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.purchases.map((p: any) => (
                    <tr key={p.id}>
                      <td className="kf-table-td font-mono">{p.poNumber}</td>
                      <td className="kf-table-td">{formatDate(p.orderDate)}</td>
                      <td className="kf-table-td"><StatusBadge status={p.status} /></td>
                      <td className="kf-table-td text-right font-semibold">{formatINR(p.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
