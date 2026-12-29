'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { LoadingSpinner, PageHeader, useToast } from '@/components/ui';
import { apiFetch, formatDate } from '@/lib/api';

export default function SettingsPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<'business' | 'audit'>('business');
  const [form, setForm] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    apiFetch('/settings').then(setForm).catch(() => {});
    apiFetch('/audit-logs').then((r) => setLogs(r.items || [])).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          businessName: form.businessName,
          tagline: form.tagline,
          phone: form.phone,
          email: form.email,
          address: form.address,
          gstin: form.gstin,
          currency: form.currency,
          timezone: form.timezone,
          invoicePrefix: form.invoicePrefix,
          purchasePrefix: form.purchasePrefix,
          defaultTaxRate: Number(form.defaultTaxRate),
          lowStockAlertsEnabled: form.lowStockAlertsEnabled,
        }),
      });
      toast('Settings saved');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Settings & Audit Log"
        subtitle="Configure business profile, currency (INR), timezone, tax defaults and inspect system audit logs."
      />

      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setTab('business')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold ${tab === 'business' ? 'bg-forest text-white' : 'bg-white border border-ivory-200 text-charcoal-muted'}`}
        >
          Business Profile & Tax
        </button>
        <button
          onClick={() => setTab('audit')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold ${tab === 'audit' ? 'bg-forest text-white' : 'bg-white border border-ivory-200 text-charcoal-muted'}`}
        >
          Audit Log
        </button>
      </div>

      {tab === 'business' ? (
        !form ? (
          <LoadingSpinner />
        ) : (
          <form onSubmit={handleSave} className="kf-card p-6 max-w-3xl space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="kf-label">Business Name</label>
                <input value={form.businessName || ''} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="kf-input" />
              </div>
              <div>
                <label className="kf-label">GSTIN / Tax ID</label>
                <input value={form.gstin || ''} onChange={(e) => setForm({ ...form, gstin: e.target.value })} className="kf-input" />
              </div>
              <div>
                <label className="kf-label">Phone</label>
                <input value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="kf-input" />
              </div>
              <div>
                <label className="kf-label">Email</label>
                <input type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} className="kf-input" />
              </div>
              <div>
                <label className="kf-label">Currency</label>
                <input value={form.currency || 'INR'} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="kf-input" />
              </div>
              <div>
                <label className="kf-label">Timezone</label>
                <input value={form.timezone || 'Asia/Kolkata'} onChange={(e) => setForm({ ...form, timezone: e.target.value })} className="kf-input" />
              </div>
              <div>
                <label className="kf-label">Invoice Prefix</label>
                <input value={form.invoicePrefix || 'INV'} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })} className="kf-input" />
              </div>
              <div>
                <label className="kf-label">Default Tax Rate (%)</label>
                <input type="number" step="0.01" value={form.defaultTaxRate || '12'} onChange={(e) => setForm({ ...form, defaultTaxRate: e.target.value })} className="kf-input" />
              </div>
            </div>
            <div>
              <label className="kf-label">Address</label>
              <textarea rows={2} value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} className="kf-input" />
            </div>
            <div className="pt-2">
              <button type="submit" disabled={saving} className="kf-btn-primary">
                <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )
      ) : (
        <div className="kf-card overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              <tr>
                <th className="kf-table-th">Timestamp</th>
                <th className="kf-table-th">Actor</th>
                <th className="kf-table-th">Action</th>
                <th className="kf-table-th">Entity</th>
                <th className="kf-table-th">Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="kf-table-td text-xs">{formatDate(l.createdAt)}</td>
                  <td className="kf-table-td text-xs font-semibold text-forest">{l.actorName || 'System'}</td>
                  <td className="kf-table-td font-mono text-xs">{l.action}</td>
                  <td className="kf-table-td text-xs">{l.entity}</td>
                  <td className="kf-table-td font-mono text-[11px] text-charcoal-muted max-w-xs truncate">
                    {l.metadata ? JSON.stringify(l.metadata) : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}
