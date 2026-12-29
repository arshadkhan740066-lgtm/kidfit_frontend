'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, Eye, Pencil, Plus, Search, UserX } from 'lucide-react';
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
import { apiFetch, downloadCsv, formatDate, formatINR } from '@/lib/api';

const EMPTY_FORM = {
  name: '',
  phone: '',
  email: '',
  billingAddress: '',
  shippingAddress: '',
  childSizePreference: '',
  notes: '',
};

export default function CustomersPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any>({ items: [], total: 0, page: 1, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState<any>(null);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: '15' });
    if (search.trim()) params.set('search', search.trim());
    if (status) params.set('status', status);
    apiFetch(`/customers?${params}`)
      .then(setData)
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [page, search, status, toast]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEdit = (c: any) => {
    setEditing(c);
    setForm({
      name: c.name || '',
      phone: c.phone || '',
      email: c.email || '',
      billingAddress: c.billingAddress || '',
      shippingAddress: c.shippingAddress || '',
      childSizePreference: c.childSizePreference || '',
      notes: c.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent, allowDuplicate = false) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        email: form.email.trim() || undefined,
        allowDuplicate,
      };
      if (editing) {
        await apiFetch(`/customers/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        toast('Customer updated');
      } else {
        await apiFetch('/customers', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast('Customer created');
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      if (err?.data?.code === 'DUPLICATE_CUSTOMER') {
        const ok = window.confirm(
          `${err.message}\n\nDo you still want to create this customer anyway?`,
        );
        if (ok) return handleSave(e, true);
      } else {
        toast(err.message, 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (c: any) => {
    if (!window.confirm(`Deactivate customer ${c.name}?`)) return;
    try {
      await apiFetch(`/customers/${c.id}`, { method: 'DELETE' });
      toast('Customer deactivated');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const viewDetail = async (id: string) => {
    try {
      const d = await apiFetch(`/customers/${id}`);
      setDetail(d);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Customers"
        subtitle="Manage customer profiles, child size preferences and order history."
        actions={
          <>
            <button
              onClick={() => downloadCsv('/customers/export', 'kidfit-customers.csv')}
              className="kf-btn-secondary"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <button onClick={openCreate} className="kf-btn-primary">
              <Plus className="w-4 h-4" /> Add Customer
            </button>
          </>
        }
      />

      <div className="kf-card overflow-hidden">
        <div className="p-4 border-b border-ivory-200 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-charcoal-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, code, phone, email..."
              className="kf-input pl-9"
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="kf-input sm:w-44"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : data.items.length === 0 ? (
          <EmptyState
            title="No customers found"
            description="Try clearing filters or add your first customer."
            action={
              <button onClick={openCreate} className="kf-btn-primary">
                <Plus className="w-4 h-4" /> Add Customer
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr>
                  <th className="kf-table-th">Code</th>
                  <th className="kf-table-th">Name</th>
                  <th className="kf-table-th">Phone</th>
                  <th className="kf-table-th">Email</th>
                  <th className="kf-table-th">Status</th>
                  <th className="kf-table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((c: any) => (
                  <tr key={c.id} className="hover:bg-ivory-50/50">
                    <td className="kf-table-td font-mono text-xs">{c.code}</td>
                    <td className="kf-table-td font-semibold text-forest">{c.name}</td>
                    <td className="kf-table-td">{c.phone || '-'}</td>
                    <td className="kf-table-td">{c.email || '-'}</td>
                    <td className="kf-table-td">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="kf-table-td text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => viewDetail(c.id)}
                          className="p-1.5 rounded-lg hover:bg-ivory text-forest"
                          title="View profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEdit(c)}
                          className="p-1.5 rounded-lg hover:bg-ivory text-forest"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {c.status === 'ACTIVE' && (
                          <button
                            onClick={() => handleDeactivate(c)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                            title="Deactivate"
                          >
                            <UserX className="w-4 h-4" />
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

        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          total={data.total}
          onChange={setPage}
        />
      </div>

      {/* Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Customer' : 'Add Customer'}
      >
        <form onSubmit={(e) => handleSave(e, false)} className="space-y-4">
          <div>
            <label className="kf-label">Full Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="kf-input"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="kf-label">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="kf-input"
                placeholder="+91 ..."
              />
            </div>
            <div>
              <label className="kf-label">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="kf-input"
              />
            </div>
          </div>
          <div>
            <label className="kf-label">Child Size Preference (optional)</label>
            <input
              value={form.childSizePreference}
              onChange={(e) =>
                setForm({ ...form, childSizePreference: e.target.value })
              }
              className="kf-input"
              placeholder="e.g. 4Y-6Y"
            />
          </div>
          <div>
            <label className="kf-label">Billing Address</label>
            <textarea
              rows={2}
              value={form.billingAddress}
              onChange={(e) =>
                setForm({ ...form, billingAddress: e.target.value })
              }
              className="kf-input"
            />
          </div>
          <div>
            <label className="kf-label">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="kf-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="kf-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="kf-btn-primary">
              {saving ? 'Saving...' : 'Save Customer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Profile Detail Modal */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail ? `${detail.name} (${detail.code})` : 'Customer Profile'}
        maxWidth="max-w-2xl"
      >
        {detail && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-ivory-50 p-3">
                <p className="text-[11px] text-charcoal-muted">Orders</p>
                <p className="text-lg font-bold text-forest">
                  {detail.summary.totalOrders}
                </p>
              </div>
              <div className="rounded-xl bg-ivory-50 p-3">
                <p className="text-[11px] text-charcoal-muted">Total Spent</p>
                <p className="text-lg font-bold text-forest">
                  {formatINR(detail.summary.totalSpent)}
                </p>
              </div>
              <div className="rounded-xl bg-ivory-50 p-3">
                <p className="text-[11px] text-charcoal-muted">Total Paid</p>
                <p className="text-lg font-bold text-emerald-700">
                  {formatINR(detail.summary.totalPaid)}
                </p>
              </div>
              <div className="rounded-xl bg-orange-soft p-3">
                <p className="text-[11px] text-orange-800">Outstanding</p>
                <p className="text-lg font-bold text-orange-800">
                  {formatINR(detail.summary.outstandingBalance)}
                </p>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-bold text-forest mb-2">Recent Orders</h4>
              {detail.sales.length === 0 ? (
                <p className="text-xs text-charcoal-muted">No orders yet.</p>
              ) : (
                <div className="border border-ivory-200 rounded-xl overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr>
                        <th className="kf-table-th">Invoice</th>
                        <th className="kf-table-th">Date</th>
                        <th className="kf-table-th">Status</th>
                        <th className="kf-table-th text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.sales.map((s: any) => (
                        <tr key={s.id}>
                          <td className="kf-table-td font-mono">{s.invoiceNumber}</td>
                          <td className="kf-table-td">{formatDate(s.saleDate)}</td>
                          <td className="kf-table-td">
                            <StatusBadge status={s.status} />
                          </td>
                          <td className="kf-table-td text-right font-semibold">
                            {formatINR(s.totalAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
