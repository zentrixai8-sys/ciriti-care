import { LoadingSkeleton } from './LoadingSkeleton';
import { useState, useMemo, useCallback, useEffect } from 'react';
import { Package, Search, Plus, Eye, Edit2, Trash2, AlertCircle, Loader, Upload, Grid3x3, List, X, IndianRupee } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { erpApi, fmtMoney, fmtDate } from './erpApi';
import { uploadToCloudinary } from '../../utils/cloudinary';
import { CustomSelect } from './CustomSelect';

interface Part {
  _id?: string;
  partName?: string;
  productId?: string;
  companyId?: string;
  price?: number;
  gst?: number;
  totalPrice?: number;
  description?: string;
  imageUrl?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

const lbl = 'mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500';
const fld = 'w-full rounded-xl bg-white/60 px-3 py-2.5 text-sm text-slate-700 ring-1 ring-white/80 backdrop-blur-sm outline-none transition-all placeholder:text-slate-400 focus:bg-white/80 focus:ring-2 focus:ring-[#2b2b2b]';

export default function PartsPage() {
  const [rows, setRows] = useState<Part[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [page, setPage] = useState(1);
  const [detailModal, setDetailModal] = useState<{ open: boolean; row?: Part }>({ open: false });
  const [formModal, setFormModal] = useState<{ open: boolean; initial?: Part }>({ open: false });
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const loadParts = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await erpApi.parts();
      if (res.ok) setRows(res.rows as Part[]);
      else setError(res.error || 'Failed to load parts');
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadParts();
  }, [loadParts]);

  const filtered = useMemo(() => {
    return rows.filter(p =>
      (p.partName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description || '').toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [rows, searchQuery]);
  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  useEffect(() => { setPage(1); }, [searchQuery]);

  const handleSave = async (data: Part) => {
    try {
      setFormLoading(true);
      let res;
      if (data._id) {
        res = await erpApi.updatePart(data._id, data);
      } else {
        res = await erpApi.createPart(data as Parameters<typeof erpApi.createPart>[0]);
      }
      if (res.ok) {
        setFormModal({ open: false });
        await loadParts();
      } else {
        alert('Failed to save');
      }
    } catch (err) {
      alert(String(err));
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await erpApi.deletePart(id);
      if (res.ok) {
        setDeleteConfirm(null);
        await loadParts();
      } else {
        alert('Failed to delete');
      }
    } catch (err) {
      alert(String(err));
    }
  };

  const handleImageUpload = async (partId: string, file: File) => {
    try {
      setUploadingId(partId);
      const { url } = await uploadToCloudinary(file, { folder: 'criticare/parts' });
      await erpApi.updatePart(partId, { imageUrl: url });
      await loadParts();
    } catch (err) {
      alert('Image upload failed: ' + String(err));
    } finally {
      setUploadingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-8 h-8 animate-spin text-[#2b2b2b]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-y-4 mb-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="shrink-0 p-2 bg-white/60 rounded-lg ring-1 ring-white/80">
              <Package className="w-6 h-6 text-[#2b2b2b]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#1f1f1f]">Parts Inventory</h1>
              <p className="text-slate-500 text-sm mt-1">{filtered.length} of {rows.length} items available</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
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
            <button
              onClick={() => setFormModal({ open: true })}
              className="bg-[#2b2b2b] hover:bg-black text-white px-4 sm:px-5 py-2.5 rounded-full flex shrink-0 items-center gap-2 font-medium transition"
            >
              <Plus className="w-5 h-5 shrink-0" />
              <span className="whitespace-nowrap">Add Part</span>
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search parts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-6 py-3 bg-white/60 ring-1 ring-white/80 text-slate-900 placeholder-slate-400 rounded-2xl focus:ring-2 focus:ring-[#2b2b2b] focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-100 border border-red-300 text-red-700 px-6 py-4 rounded-2xl flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <p className="text-sm font-semibold">{error}</p>
        </motion.div>
      )}

      {/* Grid View */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2.5 sm:gap-3">
          <AnimatePresence>
            {filtered.length === 0 ? (
              <motion.div className="col-span-full text-center py-20">
                <Package className="w-20 h-20 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 text-lg font-medium">
                  {rows.length === 0 ? 'No parts found' : 'No matches for your search'}
                </p>
              </motion.div>
            ) : (
              pageRows.map((part, idx) => (
                <motion.div
                  key={part._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="bg-white/60 ring-1 ring-white/80 rounded-2xl overflow-hidden hover:ring-[#f6d55c]/50 transition group"
                >
                  {/* Image Section */}
                  <div className="relative h-28 sm:h-32 bg-slate-50 overflow-hidden">
                    {part.imageUrl ? (
                      <>
                        <img
                          loading="lazy" decoding="async" src={part.imageUrl}
                          alt={part.partName}
                          className="w-full h-full object-contain p-3 group-hover:scale-105 transition-transform duration-300"
                        />
                      </>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="w-12 h-12 text-slate-300" />
                      </div>
                    )}

                    {/* Upload Overlay */}
                    <motion.label
                      initial={{ opacity: 0 }}
                      whileHover={{ opacity: 1 }}
                      className="absolute inset-0 flex items-center justify-center bg-black/60 cursor-pointer"
                    >
                      <div className="flex flex-col items-center gap-1">
                        <Upload className="w-5 h-5 text-white" />
                        <span className="text-[10px] text-white font-medium">Upload</span>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files?.[0] && part._id) {
                            handleImageUpload(part._id, e.target.files[0]);
                          }
                        }}
                        disabled={uploadingId === part._id}
                      />
                    </motion.label>

                    {uploadingId === part._id && (
                      <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                        <Loader className="w-6 h-6 text-[#2b2b2b] animate-spin" />
                      </div>
                    )}

                    {/* Status Badge */}
                    {part.status && (
                      <div className="absolute top-2 right-2">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-medium ${
                          part.status === 'active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-700'
                        }`}>
                          {part.status === 'active' ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Content Section */}
                  <div className="p-2.5 space-y-2">
                    <h3 title={part.partName} className="min-h-8 font-medium text-slate-900 text-xs leading-4 line-clamp-2">
                      {part.partName}
                    </h3>

                    {part.totalPrice && (
                      <div className="bg-[#f6d55c]/10 rounded-lg p-2 border border-[#f6d55c]/20">
                        <div className="text-[10px] text-slate-600 font-semibold mb-0.5">PRICE</div>
                        <div className="text-sm font-bold text-[#2b2b2b]">
                          {fmtMoney(part.totalPrice)}
                        </div>
                        {part.gst && (
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            incl. {part.gst}% GST
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-200">
                      <button
                        onClick={() => setDetailModal({ open: true, row: part })}
                        className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 transition text-xs flex items-center justify-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setFormModal({ open: true, initial: part })}
                        className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 transition text-xs flex items-center justify-center gap-1"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(part._id || '')}
                        className="p-2 hover:bg-red-50 rounded-lg text-red-600 transition text-xs flex items-center justify-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-white/60 ring-1 ring-white/80 rounded-2xl overflow-hidden"
        >
          <div className="overflow-x-auto">
            {/* min-width keeps columns readable on phones — the wrapper scrolls instead of cramming */}
            <table className="erp-mobile-table w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/40">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Image</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Part Name</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Base Price</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Total Price</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">GST</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">Status</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      {rows.length === 0 ? 'No parts found' : 'No matches for your search'}
                    </td>
                  </tr>
                ) : (
                  pageRows.map((part) => (
                    <motion.tr
                      key={part._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="border-b border-slate-100 hover:bg-slate-50/40 transition"
                    >
                      <td data-label="Image" className="px-4 py-3"><div className="erp-mobile-value">
                        <div className="h-10 w-10 rounded-lg bg-slate-50 flex items-center justify-center overflow-hidden">
                          {part.imageUrl ? (
                            <img loading="lazy" decoding="async" src={part.imageUrl} alt={part.partName} className="h-full w-full object-contain" />
                          ) : (
                            <Package className="w-5 h-5 text-slate-300" />
                          )}
                        </div>
                      </div></td>
                      <td data-label="Part" className="px-4 py-3"><div className="erp-mobile-value">
                        <div>
                          <p className="font-medium text-slate-900">{part.partName}</p>
                          {part.description && <p className="text-[11px] text-slate-500 line-clamp-1">{part.description}</p>}
                        </div>
                      </div></td>
                      <td data-label="Base price" className="px-4 py-3 text-slate-700 font-medium"><div className="erp-mobile-value">{fmtMoney(part.price || 0)}</div></td>
                      <td data-label="Total price" className="px-4 py-3"><div className="erp-mobile-value">
                        <div className="font-bold text-[#2b2b2b]">{fmtMoney(part.totalPrice || 0)}</div>
                      </div></td>
                      <td data-label="GST" className="px-4 py-3 text-slate-700"><div className="erp-mobile-value">{part.gst || 0}%</div></td>
                      <td data-label="Status" className="px-4 py-3"><div className="erp-mobile-value">
                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-medium ${
                          part.status === 'active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-700'
                        }`}>
                          {part.status === 'active' ? 'Active' : 'Inactive'}
                        </span>
                      </div></td>
                      <td data-label="Actions" className="px-4 py-3"><div className="erp-mobile-value">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => setDetailModal({ open: true, row: part })}
                            className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-600 transition"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setFormModal({ open: true, initial: part })}
                            className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-600 transition"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(part._id || '')}
                            className="p-1.5 hover:bg-red-100 rounded-lg text-red-600 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div></td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">{(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} parts</p>
          <div className="flex items-center gap-2">
            <button disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} className="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold disabled:opacity-40">Previous</button>
            <span className="text-xs text-slate-600">{currentPage} / {totalPages}</span>
            <button disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)} className="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold disabled:opacity-40">Next</button>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      <AnimatePresence>
        {detailModal.open && detailModal.row && (
          <PartDetailModal
            part={detailModal.row}
            onClose={() => setDetailModal({ open: false })}
          />
        )}
      </AnimatePresence>

      {/* Form Modal */}
      <AnimatePresence>
        {formModal.open && (
          <PartFormModal
            initial={formModal.initial}
            onSave={handleSave}
            onClose={() => setFormModal({ open: false })}
            loading={formLoading}
          />
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="erp-form-theme bg-white rounded-2xl p-8 max-w-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-xl font-bold text-slate-900 mb-2">Delete this part?</h3>
              <p className="text-slate-600 mb-6 text-sm">This action cannot be undone.</p>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="px-6 py-2.5 border-2 border-slate-300 rounded-lg hover:bg-slate-50 transition font-medium text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  className="px-6 py-2.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition font-medium text-sm"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PartDetailModal({ part, onClose }: { part: Part; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-40 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.9 }}
        className="erp-form-theme bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image Section */}
        <div className="h-80 bg-slate-50 flex items-center justify-center overflow-hidden">
          {part.imageUrl ? (
            <img
              loading="lazy" decoding="async" src={part.imageUrl}
              alt={part.partName}
              className="w-full h-full object-contain p-6"
            />
          ) : (
            <Package className="w-32 h-32 text-slate-300" />
          )}
        </div>

        {/* Content */}
        <div className="erp-form-header p-6 space-y-6">
          <div>
            <h2 className="text-3xl font-light text-slate-900">{part.partName}</h2>
          </div>

          {/* Pricing */}
          {part.totalPrice && (
            <div className="bg-gradient-to-br from-[#2b2b2b] to-black text-white rounded-xl p-6">
              <div className="text-sm font-semibold opacity-90">TOTAL PRICE</div>
              <div className="text-4xl font-light mt-2">{fmtMoney(part.totalPrice)}</div>
              {part.price && (
                <div className="text-sm opacity-80 mt-3">
                  Base: {fmtMoney(part.price)} {part.gst && `+ ${part.gst}% GST`}
                </div>
              )}
            </div>
          )}

          {part.description && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2 uppercase">Description</label>
              <p className="text-sm text-slate-700">{part.description}</p>
            </div>
          )}

          {part.status && (
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
              part.status === 'active'
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-slate-200 text-slate-700'
            }`}>
              {part.status === 'active' ? 'Active' : 'Inactive'}
            </span>
          )}

          {part.createdAt && (
            <div className="text-xs text-slate-500 pt-4 border-t border-slate-200">
              Added: {fmtDate(part.createdAt)}
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 text-right">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-[#2b2b2b] text-white rounded-lg hover:bg-black transition font-medium"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function PartFormModal({
  initial,
  onSave,
  onClose,
  loading,
}: {
  initial?: Part;
  onSave: (data: Part) => Promise<void>;
  onClose: () => void;
  loading: boolean;
}) {
  const [form, setForm] = useState<Part>(initial || {});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(form);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-40 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.96, y: 16 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: 16 }}
        className="erp-form-theme flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-[#faf8f3] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="erp-form-header relative shrink-0 overflow-hidden bg-gradient-to-br from-[#2b2b2b] to-black px-6 py-5 text-white">
          <div className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-[#f6d55c]/20 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f6d55c] to-[#ffc700] text-[#2b2b2b] shadow-lg">
              <Package className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold leading-tight">{initial ? 'Edit Part' : 'Add New Part'}</h2>
              <p className="mt-0.5 text-xs text-white/60">Spare part details and pricing</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white/70 transition-colors hover:bg-white/15 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="erp-form-theme flex min-h-0 flex-1 flex-col">
          <div data-lenis-prevent className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
            <div>
              <label className={lbl}>Part Name <span className="text-rose-500">*</span></label>
              <input
                type="text"
                value={form.partName || ''}
                onChange={(e) => setForm({ ...form, partName: e.target.value })}
                placeholder="e.g. Volux Hall Sensor"
                className={fld}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={lbl}>Price</label>
                <div className="relative">
                  <IndianRupee className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="number"
                    step="0.01"
                    value={form.price ?? ''}
                    onChange={(e) => setForm({ ...form, price: e.target.value ? Number(e.target.value) : undefined })}
                    placeholder="0.00"
                    className={`${fld} pl-8`}
                  />
                </div>
              </div>
              <div>
                <label className={lbl}>GST (%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.gst ?? ''}
                  onChange={(e) => setForm({ ...form, gst: e.target.value ? Number(e.target.value) : undefined })}
                  placeholder="18"
                  className={fld}
                />
              </div>
            </div>

            <div>
              <label className={lbl}>Total Price</label>
              <div className="relative">
                <IndianRupee className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="number"
                  step="0.01"
                  value={form.totalPrice ?? ''}
                  onChange={(e) => setForm({ ...form, totalPrice: e.target.value ? Number(e.target.value) : undefined })}
                  placeholder="0.00"
                  className={`${fld} pl-8`}
                />
              </div>
            </div>

            <div>
              <label className={lbl}>Description</label>
              <textarea
                value={form.description || ''}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Optional notes about this part…"
                className={`${fld} resize-none`}
                rows={3}
              />
            </div>

            <div>
              <label className={lbl}>Status</label>
              <CustomSelect
                value={form.status || 'active'}
                onChange={(val) => setForm({ ...form, status: val })}
                options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]}
              />
            </div>
          </div>

          <div className="flex shrink-0 justify-end gap-3 border-t border-white/80 bg-white/40 px-6 py-4 backdrop-blur-sm">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-white/60 px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-white/80 backdrop-blur-sm transition-all hover:bg-white disabled:opacity-50"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2b2b2b] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-black/20 transition-all hover:bg-black disabled:opacity-50"
              disabled={loading || !form.partName}
            >
              {loading && <Loader className="h-4 w-4 animate-spin" />}
              {loading ? <LoadingSkeleton layout="cards" rows={6} label="Loading parts" /> : initial ? 'Update Part' : 'Save Part'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
