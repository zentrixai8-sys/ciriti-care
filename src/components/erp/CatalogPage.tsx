import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  Search, RefreshCw, Inbox, Package, Download, Eye, X, Pencil, Loader2, Check, Plus,
  Trash2, IndianRupee, Grid3x3, List,
} from 'lucide-react';
import { erpApi, fmtMoney, fmtDate } from './erpApi';
import { uploadToCloudinary } from '../../utils/cloudinary';
import { CustomSelect } from './CustomSelect';

const EASE = [0.2, 0.8, 0.25, 1] as const;

interface CatalogProduct {
  _id?: string;
  productCode?: string;
  productName?: string;
  companyName?: string;
  category?: string;
  description?: string;
  imageUrl?: string;
  hsnCode?: string;
  unitPrice?: number;
  gstRate?: number;
  stock?: number;
  status?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// ── product card ──
const ProductCard: React.FC<{ p: CatalogProduct; onView: (p: CatalogProduct) => void; onEdit: (p: CatalogProduct) => void; onDelete: (p: CatalogProduct) => void }> = ({ p, onView, onEdit, onDelete }) => {
  const still = useReducedMotion();
  return (
    <motion.article
      initial={still ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      whileHover={still ? undefined : { y: -4 }}
      className="flex flex-col rounded-2xl border border-slate-200/70 bg-white overflow-hidden shadow-sm transition-shadow hover:shadow-xl"
    >
      <div className="aspect-[4/3] bg-slate-50 overflow-hidden flex items-center justify-center">
        {p.imageUrl ? (
          <img src={p.imageUrl} alt={p.productName} className="w-full h-full object-contain p-4" />
        ) : (
          <Package className="h-12 w-12 text-slate-300" />
        )}
      </div>

      <div className="flex-1 p-4 flex flex-col">
        {p.category && <span className="text-[10px] uppercase tracking-[0.18em] text-sky-700 font-bold mb-1">{p.category}</span>}
        <h3 className="text-sm font-bold text-slate-900 line-clamp-2">{p.productName || '—'}</h3>
        {p.companyName && <p className="text-xs text-slate-500 mt-0.5">{p.companyName}</p>}

        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            {p.unitPrice != null && <div className="text-sm font-bold text-slate-800 flex items-center gap-1"><IndianRupee className="h-3.5 w-3.5" />{p.unitPrice.toLocaleString('en-IN')}</div>}
            {p.stock != null && <div className="text-xs text-slate-500 mt-0.5">Stock: {p.stock}</div>}
          </div>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${p.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
            {p.status || 'active'}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-end gap-1.5 pt-3 border-t border-slate-100">
          <button onClick={() => onView(p)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition-colors hover:border-sky-300 hover:text-sky-700"><Eye className="h-3.5 w-3.5" /></button>
          <button onClick={() => onEdit(p)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-sky-700 transition-colors hover:border-sky-300 hover:bg-sky-50"><Pencil className="h-3.5 w-3.5" /></button>
          <button onClick={() => onDelete(p)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-rose-600 transition-colors hover:border-rose-300 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      </div>
    </motion.article>
  );
};

// ── detail modal ──
const ProductModal: React.FC<{ p: CatalogProduct; onClose: () => void }> = ({ p, onClose }) => {
  const still = useReducedMotion();
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <motion.div
        initial={still ? false : { opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.25, ease: EASE }} onClick={(ev) => ev.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl flex flex-col max-h-[80vh]">
        <div className="relative bg-gradient-to-br from-sky-500 to-sky-600 px-5 py-6 text-white">
          <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-100">Product</span>
            <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/20"><X className="h-5 w-5" /></button>
          </div>
          {p.imageUrl && (
            <div className="mt-3 w-32 h-32 rounded-2xl bg-white/10 backdrop-blur-sm overflow-hidden flex items-center justify-center">
              <img src={p.imageUrl} alt={p.productName} className="w-full h-full object-contain p-2" />
            </div>
          )}
          <h3 className="mt-3 text-xl font-bold text-white">{p.productName}</h3>
          {p.companyName && <p className="mt-0.5 text-sm font-medium text-sky-100">{p.companyName}</p>}
          {p.productCode && <span className="mt-2 inline-block rounded-md bg-white/20 px-2 py-0.5 font-mono text-xs font-bold text-white">{p.productCode}</span>}
        </div>

        <div data-lenis-prevent className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
          {p.category && <div><span className="text-[10px] font-bold uppercase text-slate-500">Category</span><div className="text-sm font-semibold text-slate-800">{p.category}</div></div>}
          {p.description && <div><span className="text-[10px] font-bold uppercase text-slate-500">Description</span><div className="text-sm text-slate-700 whitespace-pre-wrap">{p.description}</div></div>}
          {p.hsnCode && <div><span className="text-[10px] font-bold uppercase text-slate-500">HSN Code</span><div className="text-sm font-mono text-slate-800">{p.hsnCode}</div></div>}
          {p.unitPrice != null && <div><span className="text-[10px] font-bold uppercase text-slate-500">Unit Price</span><div className="text-sm font-bold text-slate-800">{fmtMoney(p.unitPrice)}</div></div>}
          {p.gstRate != null && <div><span className="text-[10px] font-bold uppercase text-slate-500">GST Rate</span><div className="text-sm text-slate-800">{p.gstRate}%</div></div>}
          {p.stock != null && <div><span className="text-[10px] font-bold uppercase text-slate-500">Stock</span><div className="text-sm text-slate-800">{p.stock} units</div></div>}
          <div><span className="text-[10px] font-bold uppercase text-slate-500">Status</span><div className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold uppercase ${p.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{p.status || 'active'}</div></div>
          {p.createdAt && <div><span className="text-[10px] font-bold uppercase text-slate-500">Added</span><div className="text-sm text-slate-700">{fmtDate(p.createdAt)}</div></div>}
        </div>
      </motion.div>
    </motion.div>
  );
};

// ── form modal (add/edit) ──
const ProductFormModal: React.FC<{ initial?: CatalogProduct | null; onClose: () => void; onSaved: (row: CatalogProduct) => void }> = ({ initial, onClose, onSaved }) => {
  const still = useReducedMotion();
  const [form, setForm] = useState({
    productName: initial?.productName || '',
    productCode: initial?.productCode || '',
    companyName: initial?.companyName || '',
    category: initial?.category || '',
    description: initial?.description || '',
    imageUrl: initial?.imageUrl || '',
    hsnCode: initial?.hsnCode || '',
    unitPrice: initial?.unitPrice != null ? String(initial.unitPrice) : '',
    gstRate: initial?.gstRate != null ? String(initial.gstRate) : '',
    stock: initial?.stock != null ? String(initial.stock) : '',
    status: initial?.status || 'active',
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    setErr('');
    try {
      const { url } = await uploadToCloudinary(file, { folder: 'criticare/products' });
      set('imageUrl', url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!form.productName.trim()) { setErr('Product name is required.'); return; }
    setSaving(true); setErr('');
    try {
      const payload = {
        productName: form.productName.trim(),
        productCode: form.productCode.trim(),
        companyName: form.companyName.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        imageUrl: form.imageUrl.trim(),
        hsnCode: form.hsnCode.trim(),
        unitPrice: form.unitPrice.trim() ? Number(form.unitPrice) : undefined,
        gstRate: form.gstRate.trim() ? Number(form.gstRate) : undefined,
        stock: form.stock.trim() ? Number(form.stock) : undefined,
        status: form.status.trim(),
      };
      const res = initial
        ? await erpApi.updateProduct(initial._id as string, payload)
        : await erpApi.createProduct(payload);
      if (res.row) onSaved(res.row as CatalogProduct);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Could not save.');
    } finally { setSaving(false); }
  };

  const fld = 'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition-all focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100';
  const lbl = 'mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500';
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !saving && onClose()}
      className="fixed inset-0 z-[85] flex items-start justify-center bg-slate-900/50 p-4 pt-10 backdrop-blur-sm sm:items-center sm:pt-16">
      <motion.div initial={still ? false : { opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }}
        transition={{ duration: 0.25, ease: EASE }} onClick={(ev) => ev.stopPropagation()}
        className="flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-gradient-to-br from-sky-50 to-white p-5">
          <div><h3 className="text-lg font-bold text-slate-900">{initial ? 'Edit Product' : 'Add Product'}</h3><p className="text-sm text-slate-500">Add product details and image</p></div>
          <button onClick={() => !saving && onClose()} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>
        <div data-lenis-prevent className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <label className={lbl}>Product Name *</label>
            <input value={form.productName} onChange={(ev) => set('productName', ev.target.value)} placeholder="e.g. Cardiac Monitor" className={fld} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div><label className={lbl}>Code</label><input value={form.productCode} onChange={(ev) => set('productCode', ev.target.value)} placeholder="Auto-generated" className={fld} disabled={!initial} /></div>
            <div><label className={lbl}>Company</label><input value={form.companyName} onChange={(ev) => set('companyName', ev.target.value)} placeholder="Manufacturer" className={fld} /></div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div><label className={lbl}>Category</label><input value={form.category} onChange={(ev) => set('category', ev.target.value)} placeholder="e.g. Monitoring" className={fld} /></div>
            <div><label className={lbl}>HSN Code</label><input value={form.hsnCode} onChange={(ev) => set('hsnCode', ev.target.value)} placeholder="e.g. 903082" className={fld} /></div>
          </div>

          <div><label className={lbl}>Description</label><textarea value={form.description} onChange={(ev) => set('description', ev.target.value)} placeholder="Product details..." className={fld + ' resize-none'} rows={3} /></div>

          <div>
            <label className={lbl}>Product Image</label>
            {form.imageUrl ? (
              <div className="flex items-center gap-3">
                <img src={form.imageUrl} alt="preview" className="h-16 w-16 rounded-lg border border-slate-200 object-contain p-1" />
                <div className="flex-1">
                  <button onClick={() => set('imageUrl', '')} className="text-xs font-semibold text-rose-600 hover:underline">Remove image</button>
                </div>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center hover:border-sky-400">
                <input type="file" accept="image/*" onChange={(ev) => ev.target.files?.[0] && handleImageUpload(ev.target.files[0])} className="hidden" disabled={uploading} />
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-sky-600" />
                ) : (
                  <div className="text-sm text-slate-600">Click to upload product image</div>
                )}
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div><label className={lbl}>Unit Price (₹)</label><input type="number" min="0" step="0.01" value={form.unitPrice} onChange={(ev) => set('unitPrice', ev.target.value)} placeholder="0" className={fld} /></div>
            <div><label className={lbl}>GST %</label><input type="number" min="0" max="100" step="0.1" value={form.gstRate} onChange={(ev) => set('gstRate', ev.target.value)} placeholder="18" className={fld} /></div>
            <div><label className={lbl}>Stock</label><input type="number" min="0" value={form.stock} onChange={(ev) => set('stock', ev.target.value)} placeholder="0" className={fld} /></div>
          </div>

          <div><label className={lbl}>Status</label><CustomSelect value={form.status} onChange={(val) => set('status', val)} options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} /></div>

          {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">{err}</p>}
        </div>
        <div className="flex shrink-0 gap-3 border-t border-slate-100 p-4">
          <button onClick={() => !saving && onClose()} className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
          <button onClick={save} disabled={saving || uploading} className="flex flex-[1.4] items-center justify-center gap-2 rounded-xl bg-sky-600 py-2.5 text-sm font-bold text-white shadow-lg shadow-sky-600/25 hover:bg-sky-500 disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {initial ? 'Update' : 'Add'} Product
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export const CatalogPage: React.FC = () => {
  const still = useReducedMotion();
  const [rows, setRows] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  const [viewing, setViewing] = useState<CatalogProduct | null>(null);
  const [editing, setEditing] = useState<CatalogProduct | null>(null);
  const [adding, setAdding] = useState(false);

  const load = () => {
    setLoading(true);
    setError('');
    erpApi.products()
      .then((r) => setRows((r.rows as CatalogProduct[]) || []))
      .catch(() => setError('Could not load products. Is the backend running?'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const categories = useMemo(() => Array.from(new Set(rows.map((p) => p.category).filter((c): c is string => !!c))).sort(), [rows]);

  const filtered = useMemo(() => {
    let list = rows;
    if (categoryFilter !== 'all') list = list.filter((p) => p.category === categoryFilter);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((p) => [p.productName, p.productCode, p.companyName, p.category].some((f) => f != null && String(f).toLowerCase().includes(q)));
    }
    return list;
  }, [rows, query, categoryFilter]);

  const onSaved = (row: CatalogProduct) => {
    setRows((prev) => prev.some((r) => r._id === row._id) ? prev.map((r) => (r._id === row._id ? { ...r, ...row } : r)) : [row, ...prev]);
    setEditing(null);
    setAdding(false);
  };

  const handleDelete = (p: CatalogProduct) => {
    if (!confirm(`Delete "${p.productName}"? This cannot be undone.`)) return;
    erpApi.deleteProduct(p._id as string)
      .then(() => setRows((prev) => prev.filter((r) => r._id !== p._id)))
      .catch((e) => setError(e instanceof Error ? e.message : 'Delete failed'));
  };

  const exportCsv = () => {
    const headers = ['Product Name', 'Code', 'Company', 'Category', 'Unit Price', 'GST %', 'Stock', 'Status'];
    const rows_csv = filtered.map((p) => [p.productName, p.productCode, p.companyName, p.category, p.unitPrice || '', p.gstRate || '', p.stock || '', p.status].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...rows_csv].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `catalog_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <motion.div initial={still ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm sm:p-5">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-lg shadow-sky-500/25"><Package className="h-5 w-5" /></span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">Product Catalog</h2>
            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700">{rows.length} Products</span>
          </div>
          <p className="text-xs text-slate-500">Manage product inventory with images and details.</p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="flex gap-1 bg-white/60 ring-1 ring-white/80 rounded-full p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2.5 rounded-full transition-all ${viewMode === 'grid' ? 'bg-[#2b2b2b] text-white' : 'text-slate-600 hover:text-[#2b2b2b]'}`}
            >
              <Grid3x3 className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-2.5 rounded-full transition-all ${viewMode === 'table' ? 'bg-[#2b2b2b] text-white' : 'text-slate-600 hover:text-[#2b2b2b]'}`}
            >
              <List className="w-5 h-5" />
            </button>
          </div>
          <button onClick={load} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-sky-300 hover:text-sky-700"><RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Sync</button>
          <button onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm transition-colors hover:border-emerald-300 hover:text-emerald-700"><Download className="h-3.5 w-3.5" /> Export</button>
          <button onClick={() => setAdding(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2b2b2b] px-3 py-2 text-xs font-bold text-white shadow-lg transition-colors hover:bg-black"><Plus className="h-3.5 w-3.5" /> Add Product</button>
        </div>
      </motion.div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, code, company…"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 shadow-sm outline-none transition-all focus:border-sky-400 focus:ring-4 focus:ring-sky-100" />
        </div>
        <CustomSelect value={categoryFilter} onChange={setCategoryFilter}
          options={[{ value: 'all', label: 'All categories' }, ...categories.map((c) => ({ value: c, label: c }))]}
          className="w-44 shrink-0" />
        <span className="ml-auto text-xs text-slate-500">Showing <span className="font-semibold text-slate-700">{filtered.length}</span> of {rows.length}</span>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-12 text-center text-sm text-red-600">{error}</div>
      )}

      {/* Grid View */}
      {viewMode === 'grid' && (
        loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => <div key={i} className="h-80 animate-pulse rounded-2xl border border-slate-200/70 bg-white shadow-sm" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/70 bg-white py-16 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100"><Inbox className="h-7 w-7 text-slate-300" /></div>
            <p className="text-sm text-slate-400">No products match this filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filtered.map((p, i) => <ProductCard key={p._id ?? i} p={p} onView={setViewing} onEdit={setEditing} onDelete={handleDelete} />)}
          </div>
        )
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        loading ? (
          <div className="rounded-2xl border border-slate-200/70 bg-white shadow-sm h-80 animate-pulse" />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/70 bg-white py-16 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100"><Inbox className="h-7 w-7 text-slate-300" /></div>
            <p className="text-sm text-slate-400">No products match this filter.</p>
          </div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white/60 ring-1 ring-white/80 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/40">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Image</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Product Name</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Code</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Category</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Unit Price</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">GST %</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Stock</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Status</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-slate-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <motion.tr key={p._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-b border-slate-100 hover:bg-slate-50/40 transition">
                      <td className="px-4 py-3">
                        <div className="h-10 w-10 rounded-lg bg-slate-50 flex items-center justify-center overflow-hidden">
                          {p.imageUrl ? (
                            <img src={p.imageUrl} alt={p.productName} className="h-full w-full object-contain" />
                          ) : (
                            <Package className="w-5 h-5 text-slate-300" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-slate-900">{p.productName}</p>
                          {p.companyName && <p className="text-[11px] text-slate-500">{p.companyName}</p>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700 font-medium text-sm">{p.productCode || '—'}</td>
                      <td className="px-4 py-3 text-slate-700 text-sm">{p.category || '—'}</td>
                      <td className="px-4 py-3 text-slate-700 font-medium text-sm">₹{p.unitPrice?.toLocaleString('en-IN') || '—'}</td>
                      <td className="px-4 py-3 text-slate-700 text-sm">{p.gstRate || '—'}%</td>
                      <td className="px-4 py-3 text-slate-700 text-sm">{p.stock || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-medium ${
                          p.status === 'active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-700'
                        }`}>
                          {p.status === 'active' ? '✓ Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => setViewing(p)} className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-600 transition"><Eye className="w-4 h-4" /></button>
                          <button onClick={() => setEditing(p)} className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-600 transition"><Pencil className="w-4 h-4" /></button>
                          <button onClick={() => handleDelete(p)} className="p-1.5 hover:bg-red-100 rounded-lg text-red-600 transition"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )
      )}

      <AnimatePresence>
        {viewing && <ProductModal p={viewing} onClose={() => setViewing(null)} />}
      </AnimatePresence>
      <AnimatePresence>
        {editing && <ProductFormModal initial={editing} onClose={() => setEditing(null)} onSaved={onSaved} />}
      </AnimatePresence>
      <AnimatePresence>
        {adding && <ProductFormModal onClose={() => setAdding(false)} onSaved={onSaved} />}
      </AnimatePresence>
    </div>
  );
};
