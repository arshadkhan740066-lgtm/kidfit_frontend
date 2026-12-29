'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Shield } from 'lucide-react';
import AppShell from '@/components/AppShell';
import { LoadingSpinner, Modal, PageHeader, StatusBadge, useToast } from '@/components/ui';
import { apiFetch, formatDate } from '@/lib/api';

export default function UsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', roleId: '' });

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([apiFetch('/users'), apiFetch('/roles')])
      .then(([u, r]) => {
        setUsers(u || []);
        setRoles(r || []);
        setForm((f) => ({ ...f, roleId: f.roleId || r?.[0]?.id || '' }));
      })
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/users', { method: 'POST', body: JSON.stringify(form) });
      toast('Staff account created');
      setOpen(false);
      setForm({ name: '', email: '', phone: '', password: '', roleId: roles?.[0]?.id || '' });
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const toggleStatus = async (u: any) => {
    const next = u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await apiFetch(`/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
      toast(`User marked ${next}`);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Users & Roles"
        subtitle="Manage staff accounts and least-privilege RBAC permissions."
        actions={
          <button onClick={() => setOpen(true)} className="kf-btn-primary">
            <Plus className="w-4 h-4" /> Add Staff User
          </button>
        }
      />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-6">
          <div className="kf-card overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr>
                  <th className="kf-table-th">Name</th>
                  <th className="kf-table-th">Email</th>
                  <th className="kf-table-th">Role</th>
                  <th className="kf-table-th">Last Login</th>
                  <th className="kf-table-th">Status</th>
                  <th className="kf-table-th text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {(roleFilter
                  ? users.filter((u) => u.role?.name === roleFilter)
                  : users
                ).map((u) => (
                  <tr key={u.id}>
                    <td className="kf-table-td font-semibold text-forest">{u.name}</td>
                    <td className="kf-table-td text-xs">{u.email}</td>
                    <td className="kf-table-td">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-forest-50 text-forest text-xs font-semibold">
                        <Shield className="w-3 h-3" /> {u.role?.name?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="kf-table-td text-xs">{u.lastLoginAt ? formatDate(u.lastLoginAt) : 'Never'}</td>
                    <td className="kf-table-td"><StatusBadge status={u.status} /></td>
                    <td className="kf-table-td text-right">
                      <button onClick={() => toggleStatus(u)} className="text-xs font-semibold text-burgundy hover:underline">
                        {u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-forest">Roles Overview</h2>
              {roleFilter && (
                <button
                  onClick={() => setRoleFilter('')}
                  className="text-xs font-semibold text-burgundy hover:underline"
                >
                  Clear filter ({roleFilter.replace(/_/g, ' ')})
                </button>
              )}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {roles.map((r) => {
                const count = users.filter((u) => u.role?.name === r.name).length;
                const active = roleFilter === r.name;
                return (
                  <button
                    key={r.id}
                    onClick={() => setRoleFilter(active ? '' : r.name)}
                    className={`kf-card relative overflow-hidden p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-card-hover ${
                      active ? 'ring-2 ring-burgundy/40' : ''
                    }`}
                  >
                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${active ? 'bg-burgundy' : 'bg-forest'}`} />
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-forest">{r.name.replace(/_/g, ' ')}</p>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blush-100 text-blush-700">
                        {count} staff
                      </span>
                    </div>
                    <p className="text-xs text-charcoal-muted mt-1">{r.description}</p>
                    <p className="text-xs font-semibold text-burgundy mt-3">
                      {r.permissions?.length ?? 0} permissions assigned · {active ? 'Showing' : 'Click to filter'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Staff User" maxWidth="max-w-md">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="kf-label">Full Name *</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="kf-input" />
          </div>
          <div>
            <label className="kf-label">Email *</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="kf-input" />
          </div>
          <div>
            <label className="kf-label">Password (min 8 chars) *</label>
            <input type="password" minLength={8} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="kf-input" />
          </div>
          <div>
            <label className="kf-label">Role *</label>
            <select required value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })} className="kf-input">
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="kf-btn-secondary">Cancel</button>
            <button type="submit" className="kf-btn-primary">Create User</button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
