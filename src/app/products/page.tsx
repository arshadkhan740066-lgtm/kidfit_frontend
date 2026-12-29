'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Package, Plus, Search, Tag, Trash2 } from 'lucide-react';
import AppShell from '@/components/AppShell';
import {
  EmptyState,
  LoadingSpinner,
  Modal,
  PageHeader,
  StatusBadge,
  useToast,
} from '@/components/ui';
import { apiFetch, formatINR } from '@/lib/api';

interface VariantDraft {
  sku: string;
  size: string;
  colour: string;
  costPrice: string;
  sellingPrice: string;
  mrp: string;
  reorderLevel: string;
}

const emptyVariant = (): VariantDraft => ({
  sku: '',
  size: '4Y',
  colour: '',
  costPrice: '250',
  sellingPrice: '499',
  mrp: '699',
  reorderLevel: '5',
});

export default function ProductsPage() {
  const { toast } = useToast();
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [loading, setLoading] = useState(true);

  const [catModal, setCatModal] = useState(false);
  const [catName, setCatName] = useState('');

  const [prodModal, setProdModal] = useState(false);
  const [form, setForm] = useState({
    name: '',
    categoryId: '',
    brand: 'KidFit',
    material: '',
    season: 'All Season',
    taxRate: '12',
    description: '',
  });
  const [variants, setVariants] = useState<VariantDraft[]>([emptyVariant()]);
  const [selected, setSelected] = useState<any>(null);
  const [newVar, setNewVar] = useState<VariantDraft>(emptyVariant());

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: '50' });
    if (search.trim()) params.set('search', search.trim());
    if (categoryId) params.set('categoryId', categoryId);
    Promise.all([apiFetch(`/products?${params}`), apiFetch('/categories')])
      .then(([p, c]) => {
        setProducts(p.items || []);
        setCategories(c || []);
      })
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoading(false));
  }, [search, categoryId, toast]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/categories', {
        method: 'POST',
        body: JSON.stringify({ name: catName }),
      });
      toast('Category created');
      setCatName('');
      setCatModal(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/products', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          categoryId: form.categoryId || undefined,
          taxRate: Number(form.taxRate),
          variants: variants
            .filter((v) => v.sku.trim())
            .map((v) => ({
              sku: v.sku.trim(),
              size: v.size.trim(),
              colour: v.colour.trim(),
              costPrice: Number(v.costPrice),
              sellingPrice: Number(v.sellingPrice),
              mrp: v.mrp ? Number(v.mrp) : undefined,
              reorderLevel: Number(v.reorderLevel) || 5,
            })),
        }),
      });
      toast('Product and variants created');
      setProdModal(false);
      setVariants([emptyVariant()]);
      setForm({
        name: '',
        categoryId: '',
        brand: 'KidFit',
        material: '',
        season: 'All Season',
        taxRate: '12',
        description: '',
      });
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleAddVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await apiFetch(`/products/${selected.id}/variants`, {
        method: 'POST',
        body: JSON.stringify({
          sku: newVar.sku,
          size: newVar.size,
          colour: newVar.colour,
          costPrice: Number(newVar.costPrice),
          sellingPrice: Number(newVar.sellingPrice),
          mrp: newVar.mrp ? Number(newVar.mrp) : undefined,
          reorderLevel: Number(newVar.reorderLevel) || 5,
        }),
      });
      toast('Variant added');
      const updated = await apiFetch(`/products/${selected.id}`);
      setSelected(updated);
      setNewVar(emptyVariant());
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Products & Variants"
        subtitle="Catalogue parent products with independent size-colour-SKU variants."
        actions={
          <>
            <button onClick={() => setCatModal(true)} className="kf-btn-secondary">
              <Tag className="w-4 h-4" /> New Category
            </button>
            <button onClick={() => setProdModal(true)} className="kf-btn-primary">
              <Plus className="w-4 h-4" /> Add Product
            </button>
          </>
        }
      />

      <div className="kf-card p-4 mb-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-charcoal-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product name, SKU or barcode..."
            className="kf-input pl-9"
          />
        </div>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="kf-input sm:w-52"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : products.length === 0 ? (
        <div className="kf-card">
          <EmptyState title="No products found" description="Create your first KidFit product with size/colour variants." />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {products.map((p) => (
            <div
              key={p.id}
              onClick={() => setSelected(p)}
              className="kf-card p-5 cursor-pointer hover:shadow-card-hover transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="w-11 h-11 rounded-2xl bg-forest-50 text-forest flex items-center justify-center">
                    <Package className="w-5 h-5" />
                  </div>
                  <StatusBadge status={p.status} />
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-burgundy">
                  {p.category?.name || 'Uncategorised'}
                </p>
                <h3 className="text-lg font-bold text-forest mt-0.5">{p.name}</h3>
                <p className="text-xs text-charcoal-muted mt-1">
                  {p.material || 'Apparel'} · {p.season || 'All Season'} · GST {p.taxRate}%
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-ivory-200 flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-charcoal-muted">Price Range</p>
                  <p className="text-sm font-bold text-forest">
                    {p.minPrice === p.maxPrice
                      ? formatINR(p.minPrice)
                      : `${formatINR(p.minPrice)} – ${formatINR(p.maxPrice)}`}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-charcoal-muted">
                    {p.variants.length} variant{p.variants.length === 1 ? '' : 's'}
                  </p>
                  <p className="text-sm font-bold text-burgundy">
                    {p.totalStock} in stock
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Category Modal */}
      <Modal open={catModal} onClose={() => setCatModal(false)} title="Create Category" maxWidth="max-w-md">
        <form onSubmit={handleCreateCategory} className="space-y-4">
          <div>
            <label className="kf-label">Category Name *</label>
            <input required value={catName} onChange={(e) => setCatName(e.target.value)} className="kf-input" placeholder="e.g. Festive Wear" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCatModal(false)} className="kf-btn-secondary">Cancel</button>
            <button type="submit" className="kf-btn-primary">Create</button>
          </div>
        </form>
      </Modal>

      {/* Add Product Modal */}
      <Modal open={prodModal} onClose={() => setProdModal(false)} title="Add Product & Variants" maxWidth="max-w-3xl">
        <form onSubmit={handleCreateProduct} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="kf-label">Product Name *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="kf-input" />
            </div>
            <div>
              <label className="kf-label">Category</label>
              <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="kf-input">
                <option value="">Select category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="kf-label">Material / Fabric</label>
              <input value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} className="kf-input" placeholder="100% Cotton" />
            </div>
            <div>
              <label className="kf-label">GST / Tax Rate (%)</label>
              <input type="number" step="0.01" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: e.target.value })} className="kf-input" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="kf-label mb-0">Size / Colour Variants (SKU Level)</label>
              <button type="button" onClick={() => setVariants([...variants, emptyVariant()])} className="text-xs font-semibold text-burgundy hover:underline">
                + Add Variant Row
              </button>
            </div>
            <div className="space-y-2">
              {variants.map((v, i) => (
                <div key={i} className="grid grid-cols-2 sm:grid-cols-7 gap-2 items-center p-2.5 rounded-xl bg-ivory-50 border border-ivory-200">
                  <input required placeholder="SKU" value={v.sku} onChange={(e) => { const next = [...variants]; next[i].sku = e.target.value; setVariants(next); }} className="kf-input text-xs py-1.5" />
                  <input required placeholder="Size" value={v.size} onChange={(e) => { const next = [...variants]; next[i].size = e.target.value; setVariants(next); }} className="kf-input text-xs py-1.5" />
                  <input required placeholder="Colour" value={v.colour} onChange={(e) => { const next = [...variants]; next[i].colour = e.target.value; setVariants(next); }} className="kf-input text-xs py-1.5" />
                  <input type="number" placeholder="Cost" value={v.costPrice} onChange={(e) => { const next = [...variants]; next[i].costPrice = e.target.value; setVariants(next); }} className="kf-input text-xs py-1.5" />
                  <input type="number" placeholder="Price" value={v.sellingPrice} onChange={(e) => { const next = [...variants]; next[i].sellingPrice = e.target.value; setVariants(next); }} className="kf-input text-xs py-1.5" />
                  <input type="number" placeholder="Reorder" value={v.reorderLevel} onChange={(e) => { const next = [...variants]; next[i].reorderLevel = e.target.value; setVariants(next); }} className="kf-input text-xs py-1.5" />
                  <button type="button" onClick={() => setVariants(variants.filter((_, idx) => idx !== i))} className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg justify-self-center">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setProdModal(false)} className="kf-btn-secondary">Cancel</button>
            <button type="submit" className="kf-btn-primary">Save Product</button>
          </div>
        </form>
      </Modal>

      {/* Product Variant Matrix Modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.name} — Variants` : 'Variants'}
        maxWidth="max-w-3xl"
      >
        {selected && (
          <div className="space-y-5">
            <div className="overflow-x-auto border border-ivory-200 rounded-xl">
              <table className="w-full text-xs">
                <thead>
                  <tr>
                    <th className="kf-table-th">SKU</th>
                    <th className="kf-table-th">Size</th>
                    <th className="kf-table-th">Colour</th>
                    <th className="kf-table-th text-right">Cost</th>
                    <th className="kf-table-th text-right">Selling</th>
                    <th className="kf-table-th text-right">Stock</th>
                    <th className="kf-table-th text-right">Reorder</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.variants.map((v: any) => (
                    <tr key={v.id}>
                      <td className="kf-table-td font-mono">{v.sku}</td>
                      <td className="kf-table-td">{v.size}</td>
                      <td className="kf-table-td">{v.colour}</td>
                      <td className="kf-table-td text-right">{formatINR(v.costPrice)}</td>
                      <td className="kf-table-td text-right font-semibold">{formatINR(v.sellingPrice)}</td>
                      <td className="kf-table-td text-right font-bold text-burgundy">{v.totalStock ?? 0}</td>
                      <td className="kf-table-td text-right">{v.reorderLevel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form onSubmit={handleAddVariant} className="p-4 rounded-xl bg-ivory-50 border border-ivory-200 space-y-3">
              <p className="text-xs font-bold uppercase text-forest">Add New Variant</p>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                <input required placeholder="SKU" value={newVar.sku} onChange={(e) => setNewVar({ ...newVar, sku: e.target.value })} className="kf-input text-xs" />
                <input required placeholder="Size" value={newVar.size} onChange={(e) => setNewVar({ ...newVar, size: e.target.value })} className="kf-input text-xs" />
                <input required placeholder="Colour" value={newVar.colour} onChange={(e) => setNewVar({ ...newVar, colour: e.target.value })} className="kf-input text-xs" />
                <input type="number" placeholder="Cost" value={newVar.costPrice} onChange={(e) => setNewVar({ ...newVar, costPrice: e.target.value })} className="kf-input text-xs" />
                <input type="number" placeholder="Selling" value={newVar.sellingPrice} onChange={(e) => setNewVar({ ...newVar, sellingPrice: e.target.value })} className="kf-input text-xs" />
                <button type="submit" className="kf-btn-primary text-xs">Add</button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
