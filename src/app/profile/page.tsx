'use client';

import React, { useEffect, useState } from 'react';
import {
  KeyRound,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import { PageHeader, useToast } from '@/components/ui';
import { apiFetch, StoredUser } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function ProfilePage() {
  const { user, setUserProfile } = useAuth();
  const { toast } = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
      });
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast('Full name is required', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await apiFetch<StoredUser>('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        }),
      });
      setUserProfile(updated);
      toast('Profile updated successfully');
    } catch (err: any) {
      toast(err.message || 'Failed to update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwdForm.newPassword.length < 8) {
      toast('New password must be at least 8 characters', 'error');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      toast('New passwords do not match', 'error');
      return;
    }
    setSavingPwd(true);
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword,
        }),
      });
      toast('Password updated successfully');
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      toast(err.message || 'Failed to change password', 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  const initials = (user?.name || 'KF')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <AppShell>
      <PageHeader
        title="My Profile"
        subtitle="Manage your personal account information, contact details and security password."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Profile Overview Card */}
        <div className="kf-card p-6 flex flex-col items-center text-center h-fit">
          <div className="w-20 h-20 rounded-2xl bg-forest text-white text-2xl font-heading font-extrabold flex items-center justify-center ring-4 ring-lime-accent/50 shadow-sm">
            {initials}
          </div>
          <h2 className="text-xl font-bold text-forest mt-4">{user?.name}</h2>
          <p className="text-sm text-charcoal-muted mt-0.5">{user?.email}</p>

          <span className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-burgundy-50 text-burgundy text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            {user?.roleName?.replace(/_/g, ' ')}
          </span>

          <div className="w-full mt-6 pt-5 border-t border-ivory-200 grid grid-cols-2 gap-3 text-left">
            <div className="rounded-xl bg-[#FAF9F4] p-3 border border-ivory-200/80">
              <p className="text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">
                Access Level
              </p>
              <p className="text-sm font-bold text-forest mt-0.5">
                {user?.permissions?.length ?? 0} perms
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF9F4] p-3 border border-ivory-200/80">
              <p className="text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">
                Phone
              </p>
              <p className="text-sm font-bold text-forest mt-0.5 truncate">
                {user?.phone || 'Not set'}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Editable Forms */}
        <div className="lg:col-span-2 space-y-6">
          {/* Edit Profile Details */}
          <form onSubmit={handleSaveProfile} className="kf-card p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-ivory-200 pb-3.5">
              <div>
                <h3 className="text-base font-bold text-forest">Personal Details</h3>
                <p className="text-xs text-charcoal-muted">
                  Updates are saved immediately and reflected across the workspace.
                </p>
              </div>
              <UserIcon className="w-5 h-5 text-burgundy/70" />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="kf-label">Full Name *</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-charcoal-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="kf-input pl-10"
                    placeholder="Your full name"
                  />
                </div>
              </div>

              <div>
                <label className="kf-label">Email Address *</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-charcoal-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="kf-input pl-10"
                    placeholder="you@kidfit.in"
                  />
                </div>
              </div>

              <div>
                <label className="kf-label">Phone Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-charcoal-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="kf-input pl-10"
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingProfile}
                className="kf-btn-primary"
              >
                <Save className="w-4 h-4" />
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>

          {/* Change Password */}
          <form onSubmit={handleChangePassword} className="kf-card p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-ivory-200 pb-3.5">
              <div>
                <h3 className="text-base font-bold text-forest">Security & Password</h3>
                <p className="text-xs text-charcoal-muted">
                  Use a strong password of at least 8 characters.
                </p>
              </div>
              <KeyRound className="w-5 h-5 text-burgundy/70" />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="kf-label">Current Password *</label>
                <input
                  type="password"
                  required
                  value={pwdForm.currentPassword}
                  onChange={(e) =>
                    setPwdForm({ ...pwdForm, currentPassword: e.target.value })
                  }
                  className="kf-input"
                  placeholder="Enter current password"
                />
              </div>

              <div>
                <label className="kf-label">New Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwdForm.newPassword}
                  onChange={(e) =>
                    setPwdForm({ ...pwdForm, newPassword: e.target.value })
                  }
                  className="kf-input"
                  placeholder="Min 8 characters"
                />
              </div>

              <div>
                <label className="kf-label">Confirm New Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwdForm.confirmPassword}
                  onChange={(e) =>
                    setPwdForm({ ...pwdForm, confirmPassword: e.target.value })
                  }
                  className="kf-input"
                  placeholder="Repeat new password"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingPwd}
                className="kf-btn-secondary"
              >
                <KeyRound className="w-4 h-4" />
                {savingPwd ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
