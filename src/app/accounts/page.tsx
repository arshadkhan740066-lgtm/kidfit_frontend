'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Clock,
  Landmark,
  Plus,
  ReceiptText,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AppShell from '@/components/AppShell';
import {
  LoadingSpinner,
  Modal,
  PageHeader,
  StatusBadge,
  useToast,
} from '@/components/ui';
import { apiFetch, formatDate, formatINR } from '@/lib/api';

type AccTab = 'overview' | 'expenses' | 'receivables' | 'payables' | 'ledger';

function formatAxisMoney(v: number) {
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  if (v >= 1000) return `₹${(v / 1000).toFixed(0)}k`;
  return `₹${v}`;
}

export default function AccountsPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<AccTab>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [expCats, setExpCats] = useState<any[]>([]);
  const [receivables, setReceivables] = useState<any[]>([]);
  const [payables, setPayables] = useState<any[]>([]);
  const [ledger, setLedger] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [expOpen, setExpOpen] = useState(false);
  const [expForm, setExpForm] = useState({
    categoryId: '',
    accountId: '',
    amount: '',
    payee: '',
    notes: '',
  });

  const [accOpen, setAccOpen] = useState(false);
  const [accForm, setAccForm] = useState({
    name: '',
    type: 'BANK',
    bankName: '',
    accountNumber: '',
    balance: '0',
  });

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      apiFetch('/finance/overview'),
      apiFetch('/expenses'),
      apiFetch('/expense-categories'),
      apiFetch('/finance/receivables'),
      apiFetch('/finance/payables'),
      apiFetch('/transactions'),
    ])
      .then(([ov, ex, ec, rec, pay, tx]) => {
        setOverview(ov);
        setExpenses(ex.items || []);
        setExpCats(ec || []);
        setReceivables(rec || []);
        setPayables(pay || []);
        setLedger(tx.items || []);
        setExpForm((f) => ({
          ...f,
          categoryId: f.categoryId || ec?.[0]?.id || '',
          accountId: f.accountId || ov?.accounts?.[0]?.id || '',
        }));
      })
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/expenses', {
        method: 'POST',
        body: JSON.stringify({
          categoryId: expForm.categoryId,
          accountId: expForm.accountId,
          amount: Number(expForm.amount),
          payee: expForm.payee || undefined,
          notes: expForm.notes || undefined,
        }),
      });
      toast('Expense recorded');
      setExpOpen(false);
      setExpForm((f) => ({ ...f, amount: '', payee: '', notes: '' }));
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/accounts', {
        method: 'POST',
        body: JSON.stringify({
          name: accForm.name,
          type: accForm.type,
          bankName: accForm.bankName || undefined,
          accountNumber: accForm.accountNumber || undefined,
          balance: Number(accForm.balance) || 0,
        }),
      });
      toast('Account created');
      setAccOpen(false);
      setAccForm({ name: '', type: 'BANK', bankName: '', accountNumber: '', balance: '0' });
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  // Build crisp Income vs Expense series; fall back to summary totals if monthly ledger only has partial entries
  const chartData =
    overview?.monthlySeries?.length > 0
      ? overview.monthlySeries.map((m: any) => ({
          month: m.month,
          income:
            m.income > 0 || overview.monthlySeries.length > 1
              ? m.income
              : overview.totalIncome,
          expense: m.expense,
        }))
      : overview
        ? [
            {
              month: new Date().toISOString().slice(0, 7),
              income: overview.totalIncome,
              expense: overview.totalExpenses,
            },
          ]
        : [];

  const totalFlow = (overview?.totalIncome || 0) + (overview?.totalExpenses || 0);
  const incomePct = totalFlow > 0 ? Math.round((overview.totalIncome / totalFlow) * 100) : 0;
  const netCashflow = (overview?.totalIncome || 0) - (overview?.totalExpenses || 0);

  return (
    <AppShell>
      <PageHeader
        title="Accounts & Finance"
        subtitle="Cash and bank balances, operating expenses, receivables, payables and transaction ledger."
        actions={
          <>
            <button onClick={() => setAccOpen(true)} className="kf-btn-secondary">
              <Landmark className="w-4 h-4" /> Add Account
            </button>
            <button onClick={() => setExpOpen(true)} className="kf-btn-primary">
              <Plus className="w-4 h-4" /> Record Expense
            </button>
          </>
        }
      />

      {loading || !overview ? (
        <LoadingSpinner label="Loading financial overview..." />
      ) : (
        <>
          {/* Dynamic Amount KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-5">
            <AmountCard
              label="Total Income"
              amount={overview.totalIncome}
              sub="Collected sales revenue"
              icon={TrendingUp}
              accentBar="bg-emerald-600"
              iconTone="bg-emerald-50 text-emerald-700"
              valueTone="text-emerald-700"
              onClick={() => setTab('overview')}
            />
            <AmountCard
              label="Total Expenses"
              amount={overview.totalExpenses}
              sub={`${expenses.length} recorded entr${expenses.length === 1 ? 'y' : 'ies'}`}
              icon={TrendingDown}
              accentBar="bg-burgundy"
              iconTone="bg-burgundy-50 text-burgundy"
              valueTone="text-burgundy"
              onClick={() => setTab('expenses')}
            />
            <AmountCard
              label="Cash & Bank"
              amount={overview.totalBalance}
              sub={`Across ${overview.accounts.length} account${overview.accounts.length === 1 ? '' : 's'}`}
              icon={Wallet}
              accentBar="bg-forest"
              iconTone="bg-forest-50 text-forest"
              valueTone="text-forest"
              onClick={() => setTab('ledger')}
            />
            <AmountCard
              label="Receivables"
              amount={overview.totalReceivables}
              sub={`${receivables.length} pending invoice${receivables.length === 1 ? '' : 's'}`}
              icon={ArrowDownLeft}
              accentBar="bg-orange-accent"
              iconTone="bg-orange-soft text-orange-700"
              valueTone="text-orange-700"
              onClick={() => setTab('receivables')}
            />
            <AmountCard
              label="Payables"
              amount={overview.totalPayables}
              sub={`${payables.length} supplier bill${payables.length === 1 ? '' : 's'}`}
              icon={Clock}
              accentBar="bg-red-500"
              iconTone="bg-red-50 text-red-600"
              valueTone="text-red-600"
              onClick={() => setTab('payables')}
            />
          </div>

          {/* Segmented Tabs with Counts */}
          <div className="inline-flex flex-wrap items-center gap-1 bg-white border border-ivory-200 rounded-2xl p-1 mb-5 shadow-sm">
            {[
              { key: 'overview', label: 'Overview' },
              { key: 'expenses', label: 'Expenses', count: expenses.length },
              { key: 'receivables', label: 'Receivables', count: receivables.length },
              { key: 'payables', label: 'Payables', count: payables.length },
              { key: 'ledger', label: 'Ledger', count: ledger.length },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key as AccTab)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition ${
                  tab === t.key
                    ? 'bg-forest text-white shadow-sm'
                    : 'text-charcoal-muted hover:text-forest hover:bg-ivory/70'
                }`}
              >
                <span>{t.label}</span>
                {t.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      tab === t.key
                        ? 'bg-white/20 text-white'
                        : 'bg-ivory text-charcoal-muted'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Tab Panels */}
          <div className="kf-card p-5 lg:p-6 overflow-hidden">
            {tab === 'overview' && (
              <div className="grid lg:grid-cols-3 gap-6">
                {/* Chart */}
                <div className="lg:col-span-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-forest">Income vs Expense</h3>
                      <p className="text-xs text-charcoal-muted">
                        Side-by-side comparison of inflows and operating outflows
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold self-start ${
                        netCashflow >= 0
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      Net: {netCashflow >= 0 ? '+' : ''}
                      {formatINR(netCashflow)}
                    </span>
                  </div>

                  {/* Cashflow ratio bar */}
                  <div className="mb-5 p-3 rounded-xl bg-[#F8F6EF] border border-ivory-200/80">
                    <div className="flex items-center justify-between text-[11px] font-semibold mb-1.5">
                      <span className="text-forest">Income ({incomePct}%)</span>
                      <span className="text-orange-700">Expense ({100 - incomePct}%)</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-orange-accent/80 overflow-hidden">
                      <div
                        className="h-full bg-forest rounded-full transition-all duration-500"
                        style={{ width: `${incomePct}%` }}
                      />
                    </div>
                  </div>

                  <div className="h-[270px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} barGap={12} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECE8D9" />
                        <XAxis
                          dataKey="month"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 12, fill: '#5A6562', fontWeight: 600 }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: '#5A6562' }}
                          tickFormatter={formatAxisMoney}
                        />
                        <Tooltip
                          cursor={{ fill: 'rgba(246, 244, 236, 0.7)' }}
                          formatter={(v: any, name: string) => [
                            formatINR(v),
                            name === 'income' ? 'Income' : 'Expense',
                          ]}
                          contentStyle={{
                            backgroundColor: '#123D35',
                            border: 'none',
                            borderRadius: '12px',
                            color: '#fff',
                            fontSize: '12px',
                          }}
                          labelStyle={{ color: 'rgba(255,255,255,0.75)', marginBottom: 4 }}
                        />
                        <Legend
                          iconType="circle"
                          wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                        />
                        <Bar
                          name="Income"
                          dataKey="income"
                          fill="#123D35"
                          radius={[8, 8, 0, 0]}
                          maxBarSize={52}
                        />
                        <Bar
                          name="Expense"
                          dataKey="expense"
                          fill="#F28C52"
                          radius={[8, 8, 0, 0]}
                          maxBarSize={52}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Accounts Panel */}
                <div className="flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-forest">Accounts</h3>
                      <p className="text-xs text-charcoal-muted">Active cash & bank balances</p>
                    </div>
                    <button
                      onClick={() => setAccOpen(true)}
                      className="text-xs font-semibold text-burgundy hover:underline"
                    >
                      + Add
                    </button>
                  </div>
                  <div className="space-y-3">
                    {overview.accounts.map((a: any) => {
                      const share =
                        overview.totalBalance > 0
                          ? Math.max(
                              0,
                              Math.round((parseFloat(a.balance) / overview.totalBalance) * 100),
                            )
                          : 0;
                      const isCash = a.type === 'CASH';
                      return (
                        <div
                          key={a.id}
                          className="p-4 rounded-2xl bg-[#FAF9F4] border border-ivory-200/90 hover:border-forest/25 transition"
                        >
                          <div className="flex items-start justify-between gap-2 mb-2.5">
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                  isCash
                                    ? 'bg-lime-soft text-forest'
                                    : 'bg-forest-50 text-forest'
                                }`}
                              >
                                {isCash ? (
                                  <Banknote className="w-5 h-5" />
                                ) : (
                                  <Landmark className="w-5 h-5" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-forest truncate">{a.name}</p>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted">
                                  {a.type}
                                  {a.accountNumber ? ` · ${a.accountNumber}` : ''}
                                </p>
                              </div>
                            </div>
                            <p className="text-base font-extrabold text-burgundy tabular-nums shrink-0">
                              {formatINR(a.balance)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1.5 rounded-full bg-ivory-200 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-forest to-burgundy"
                                style={{ width: `${share}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-bold text-charcoal-muted tabular-nums w-8 text-right">
                              {share}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {tab === 'expenses' && (
              <div className="overflow-x-auto -mx-5 lg:-mx-6 px-5 lg:px-6">
                <table className="w-full min-w-[650px]">
                  <thead>
                    <tr>
                      <th className="kf-table-th">Expense #</th>
                      <th className="kf-table-th">Category</th>
                      <th className="kf-table-th">Payee</th>
                      <th className="kf-table-th">Account</th>
                      <th className="kf-table-th">Date</th>
                      <th className="kf-table-th text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expenses.map((e) => (
                      <tr key={e.id} className="hover:bg-ivory-50/50">
                        <td className="kf-table-td font-mono text-xs">{e.expenseNumber}</td>
                        <td className="kf-table-td font-semibold text-forest">{e.category?.name}</td>
                        <td className="kf-table-td">{e.payee || '-'}</td>
                        <td className="kf-table-td text-xs">{e.account?.name}</td>
                        <td className="kf-table-td text-xs">{formatDate(e.expenseDate)}</td>
                        <td className="kf-table-td text-right font-bold text-burgundy tabular-nums">
                          {formatINR(e.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'receivables' && (
              <div className="overflow-x-auto -mx-5 lg:-mx-6 px-5 lg:px-6">
                <table className="w-full min-w-[650px]">
                  <thead>
                    <tr>
                      <th className="kf-table-th">Invoice</th>
                      <th className="kf-table-th">Customer</th>
                      <th className="kf-table-th text-right">Total</th>
                      <th className="kf-table-th text-right">Paid</th>
                      <th className="kf-table-th text-right">Balance Due</th>
                      <th className="kf-table-th">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receivables.map((r) => (
                      <tr key={r.id} className="hover:bg-ivory-50/50">
                        <td className="kf-table-td font-mono text-xs">{r.invoiceNumber}</td>
                        <td className="kf-table-td font-semibold text-forest">{r.customerNameSnapshot}</td>
                        <td className="kf-table-td text-right tabular-nums">{formatINR(r.totalAmount)}</td>
                        <td className="kf-table-td text-right tabular-nums">{formatINR(r.paidAmount)}</td>
                        <td className="kf-table-td text-right font-bold text-orange-700 tabular-nums">
                          {formatINR(r.balanceDue)}
                        </td>
                        <td className="kf-table-td">
                          <StatusBadge status={r.paymentStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'payables' && (
              <div className="overflow-x-auto -mx-5 lg:-mx-6 px-5 lg:px-6">
                <table className="w-full min-w-[650px]">
                  <thead>
                    <tr>
                      <th className="kf-table-th">PO Number</th>
                      <th className="kf-table-th">Supplier</th>
                      <th className="kf-table-th text-right">Total</th>
                      <th className="kf-table-th text-right">Paid</th>
                      <th className="kf-table-th text-right">Balance Due</th>
                      <th className="kf-table-th">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payables.map((p) => (
                      <tr key={p.id} className="hover:bg-ivory-50/50">
                        <td className="kf-table-td font-mono text-xs">{p.poNumber}</td>
                        <td className="kf-table-td font-semibold text-forest">{p.supplier?.businessName}</td>
                        <td className="kf-table-td text-right tabular-nums">{formatINR(p.totalAmount)}</td>
                        <td className="kf-table-td text-right tabular-nums">{formatINR(p.paidAmount)}</td>
                        <td className="kf-table-td text-right font-bold text-red-600 tabular-nums">
                          {formatINR(p.balanceDue)}
                        </td>
                        <td className="kf-table-td">
                          <StatusBadge status={p.paymentStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'ledger' && (
              <div className="overflow-x-auto -mx-5 lg:-mx-6 px-5 lg:px-6">
                <table className="w-full min-w-[700px]">
                  <thead>
                    <tr>
                      <th className="kf-table-th">Date</th>
                      <th className="kf-table-th">Account</th>
                      <th className="kf-table-th">Type</th>
                      <th className="kf-table-th">Description</th>
                      <th className="kf-table-th text-right">Amount</th>
                      <th className="kf-table-th text-right">Balance After</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledger.map((tx) => {
                      const amt = parseFloat(tx.amount);
                      return (
                        <tr key={tx.id} className="hover:bg-ivory-50/50">
                          <td className="kf-table-td text-xs">{formatDate(tx.createdAt)}</td>
                          <td className="kf-table-td text-xs font-semibold text-forest">
                            {tx.account?.name}
                          </td>
                          <td className="kf-table-td text-xs">
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <ReceiptText className="w-3 h-3 text-charcoal-muted" />
                              {tx.type}
                            </span>
                          </td>
                          <td className="kf-table-td text-xs">{tx.description}</td>
                          <td
                            className={`kf-table-td text-right font-bold tabular-nums ${
                              amt >= 0 ? 'text-emerald-700' : 'text-red-600'
                            }`}
                          >
                            {amt >= 0 ? `+${formatINR(amt)}` : formatINR(amt)}
                          </td>
                          <td className="kf-table-td text-right font-semibold tabular-nums">
                            {formatINR(tx.balanceAfter)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Record Expense Modal */}
      <Modal open={expOpen} onClose={() => setExpOpen(false)} title="Record Business Expense" maxWidth="max-w-md">
        <form onSubmit={handleAddExpense} className="space-y-4">
          <div>
            <label className="kf-label">Category *</label>
            <select required value={expForm.categoryId} onChange={(e) => setExpForm({ ...expForm, categoryId: e.target.value })} className="kf-input">
              {expCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="kf-label">Pay From Account *</label>
            <select required value={expForm.accountId} onChange={(e) => setExpForm({ ...expForm, accountId: e.target.value })} className="kf-input">
              {overview?.accounts?.map((a: any) => <option key={a.id} value={a.id}>{a.name} ({formatINR(a.balance)})</option>)}
            </select>
          </div>
          <div>
            <label className="kf-label">Amount (₹) *</label>
            <input type="number" step="0.01" required value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className="kf-input" />
          </div>
          <div>
            <label className="kf-label">Payee</label>
            <input value={expForm.payee} onChange={(e) => setExpForm({ ...expForm, payee: e.target.value })} className="kf-input" />
          </div>
          <div>
            <label className="kf-label">Notes</label>
            <textarea rows={2} value={expForm.notes} onChange={(e) => setExpForm({ ...expForm, notes: e.target.value })} className="kf-input" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setExpOpen(false)} className="kf-btn-secondary">Cancel</button>
            <button type="submit" className="kf-btn-primary">Save Expense</button>
          </div>
        </form>
      </Modal>

      {/* Add Account Modal */}
      <Modal open={accOpen} onClose={() => setAccOpen(false)} title="Add Cash / Bank Account" maxWidth="max-w-md">
        <form onSubmit={handleAddAccount} className="space-y-4">
          <div>
            <label className="kf-label">Account Name *</label>
            <input required placeholder="e.g. ICICI Current Account" value={accForm.name} onChange={(e) => setAccForm({ ...accForm, name: e.target.value })} className="kf-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="kf-label">Type</label>
              <select value={accForm.type} onChange={(e) => setAccForm({ ...accForm, type: e.target.value })} className="kf-input">
                <option value="BANK">Bank</option>
                <option value="CASH">Cash</option>
                <option value="WALLET">Wallet</option>
              </select>
            </div>
            <div>
              <label className="kf-label">Opening Balance (₹)</label>
              <input type="number" step="0.01" value={accForm.balance} onChange={(e) => setAccForm({ ...accForm, balance: e.target.value })} className="kf-input" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="kf-label">Bank Name</label>
              <input value={accForm.bankName} onChange={(e) => setAccForm({ ...accForm, bankName: e.target.value })} className="kf-input" />
            </div>
            <div>
              <label className="kf-label">Account # (last 4)</label>
              <input value={accForm.accountNumber} onChange={(e) => setAccForm({ ...accForm, accountNumber: e.target.value })} className="kf-input" placeholder="XXXX-1234" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAccOpen(false)} className="kf-btn-secondary">Cancel</button>
            <button type="submit" className="kf-btn-primary">Create Account</button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}

function AmountCard({
  label,
  amount,
  sub,
  icon: Icon,
  accentBar,
  iconTone,
  valueTone,
  onClick,
}: {
  label: string;
  amount: number;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  accentBar: string;
  iconTone: string;
  valueTone: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="kf-card relative overflow-hidden p-4 text-left group hover:-translate-y-0.5 hover:shadow-card-hover transition-all"
    >
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${accentBar} opacity-85`} />
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-muted">
          {label}
        </span>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${iconTone}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className={`text-2xl font-extrabold tabular-nums tracking-tight ${valueTone}`}>
        {formatINR(amount)}
      </p>
      <p className="text-[11px] text-charcoal-muted mt-1.5 flex items-center justify-between">
        <span className="truncate">{sub}</span>
        <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-forest transition shrink-0" />
      </p>
    </button>
  );
}
