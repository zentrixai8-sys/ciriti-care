import { useState, useMemo, useCallback, useEffect } from 'react';
import { Package, Search, Plus, Eye, Edit2, Trash2, AlertCircle, Loader, Upload, TrendingUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { erpApi, fmtMoney, fmtDate } from './erpApi';
import { uploadToCloudinary } from '../../utils/cloudinary';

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

export default function PartsPage() {
  const [rows, setRows] = useState<Part[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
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
        alert(res.error || 'Failed to save');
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
        alert(res.error || 'Failed to delete');
      }
    } catch (err) {
      alert(String(err));
    }
  };

  const handleImageUpload = async (partId: string, file: File) => {
    try {
      setUploadingId(partId);
      const url = await uploadToCloudinary(file, { folder: 'criticare/parts' });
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
        <Loader className="w-8 h-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-400 via-indigo-300 to-purple-500 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white rounded-lg">
                <Package className="w-6 h-6 text-indigo-600" />
              </div>
              <div>
                <h1 className="text-4xl font-black text-white">Parts Inventory</h1>
                <p className="text-indigo-100 text-sm mt-1">{filtered.length} of {rows.length} items available</p>
              </div>
            </div>
            <button
              onClick={() => setFormModal({ open: true })}
              className="bg-white hover:bg-gray-50 text-indigo-600 px-6 py-3 rounded-full flex items-center gap-2 font-bold transition shadow-lg hover:shadow-xl"
            >
              <Plus className="w-5 h-5" />
              Add Part
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-4 top-3.5 w-5 h-5 text-indigo-300" />
            <input
              type="text"
              placeholder="Search parts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-6 py-3 bg-white/95 backdrop-blur text-gray-800 placeholder-indigo-300 rounded-2xl focus:ring-2 focus:ring-white focus:outline-none shadow-lg"
            />
          </div>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-100 border border-red-300 text-red-700 px-6 py-4 rounded-2xl mb-6 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-semibold">{error}</p>
          </motion.div>
        )}

        {/* Parts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <AnimatePresence>
            {filtered.length === 0 ? (
              <motion.div className="col-span-full text-center py-20">
                <Package className="w-20 h-20 text-white/40 mx-auto mb-4" />
                <p className="text-white/60 text-lg font-semibold">
                  {rows.length === 0 ? 'No parts found' : 'No matches for your search'}
                </p>
              </motion.div>
            ) : (
              filtered.map((part, idx) => (
                <motion.div
                  key={part._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="bg-white rounded-3xl shadow-xl hover:shadow-2xl transition overflow-hidden group"
                >
                  {/* Image Section */}
                  <div className="relative aspect-square bg-gradient-to-br from-indigo-50 to-purple-50 overflow-hidden">
                    {part.imageUrl ? (
                      <>
                        <img
                          src={part.imageUrl}
                          alt={part.partName}
                          className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition" />
                      </>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="w-16 h-16 text-indigo-200" />
                      </div>
                    )}

                    {/* Upload Overlay */}
                    <motion.label
                      initial={{ opacity: 0 }}
                      whileHover={{ opacity: 1 }}
                      className="absolute inset-0 flex items-center justify-center bg-black/60 cursor-pointer"
                    >
                      <div className="flex flex-col items-center gap-2">
                        <Upload className="w-6 h-6 text-white" />
                        <span className="text-xs text-white font-bold">Upload</span>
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
                        <Loader className="w-6 h-6 text-indigo-600 animate-spin" />
                      </div>
                    )}

                    {/* Status Badge */}
                    {part.status && (
                      <div className="absolute top-3 right-3">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                          part.status === 'active'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {part.status === 'active' ? '✓ Active' : 'Inactive'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Content Section */}
                  <div className="p-5 space-y-4">
                    {/* Part Name */}
                    <h3 className="font-black text-gray-900 text-base line-clamp-2 group-hover:text-indigo-600 transition">
                      {part.partName}
                    </h3>

                    {/* Price Section */}
                    {part.totalPrice && (
                      <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl p-3 border-2 border-indigo-100">
                        <div className="text-xs text-indigo-600 font-bold mb-1">PRICE</div>
                        <div className="text-2xl font-black text-indigo-600">
                          {fmtMoney(part.totalPrice)}
                        </div>
                        {part.gst && (
                          <div className="text-xs text-indigo-500 mt-1">
                            incl. {part.gst}% GST
                          </div>
                        )}
                      </div>
                    )}

                    {/* Description */}
                    {part.description && (
                      <p className="text-xs text-gray-600 line-clamp-2">
                        {part.description}
                      </p>
                    )}

                    {/* Action Buttons */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t">
                      <button
                        onClick={() => setDetailModal({ open: true, row: part })}
                        className="p-2.5 hover:bg-blue-50 rounded-xl text-blue-600 transition font-bold text-xs flex items-center justify-center gap-1"
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </button>
                      <button
                        onClick={() => setFormModal({ open: true, initial: part })}
                        className="p-2.5 hover:bg-green-50 rounded-xl text-green-600 transition font-bold text-xs flex items-center justify-center gap-1"
                      >
                        <Edit2 className="w-4 h-4" />
                        Edit
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(part._id || '')}
                        className="p-2.5 hover:bg-red-50 rounded-xl text-red-600 transition font-bold text-xs flex items-center justify-center gap-1"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </div>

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
              className="bg-white rounded-3xl p-8 max-w-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-xl font-black text-gray-900 mb-2">Delete this part?</h3>
              <p className="text-gray-600 mb-6 text-sm">This action cannot be undone.</p>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="px-6 py-2.5 border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition font-bold text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  className="px-6 py-2.5 bg-red-500 text-white rounded-xl hover:bg-red-600 transition font-bold text-sm"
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
        className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image Section */}
        <div className="h-80 bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center overflow-hidden">
          {part.imageUrl ? (
            <img
              src={part.imageUrl}
              alt={part.partName}
              className="w-full h-full object-contain p-8"
            />
          ) : (
            <Package className="w-32 h-32 text-indigo-200" />
          )}
        </div>

        {/* Content */}
        <div className="p-8 space-y-6">
          <div>
            <h2 className="text-3xl font-black text-gray-900">{part.partName}</h2>
          </div>

          {/* Pricing */}
          {part.totalPrice && (
            <div className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-2xl p-6">
              <div className="text-sm font-bold opacity-90">TOTAL PRICE</div>
              <div className="text-4xl font-black mt-2">{fmtMoney(part.totalPrice)}</div>
              {part.price && (
                <div className="text-sm opacity-80 mt-3">
                  Base: {fmtMoney(part.price)} {part.gst && `+ ${part.gst}% GST`}
                </div>
              )}
            </div>
          )}

          {part.description && (
            <div>
              <label className="block text-xs font-black text-gray-700 mb-2 uppercase">Description</label>
              <p className="text-sm text-gray-700">{part.description}</p>
            </div>
          )}

          {part.status && (
            <span className={`inline-block px-4 py-2 rounded-full text-xs font-bold ${
              part.status === 'active'
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-700'
            }`}>
              {part.status === 'active' ? '✓ Active' : 'Inactive'}
            </span>
          )}

          {part.createdAt && (
            <div className="text-xs text-gray-500 pt-4 border-t">
              Added: {fmtDate(part.createdAt)}
            </div>
          )}
        </div>

        <div className="px-8 py-4 bg-gray-50 border-t text-right">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition font-bold"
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
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-40 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.9 }}
        className="bg-white rounded-3xl max-w-lg w-full shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-8 py-6 text-white">
          <h2 className="text-2xl font-black">{initial ? 'Edit Part' : 'Add New Part'}</h2>
        </div>
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Part Name *</label>
            <input
              type="text"
              value={form.partName || ''}
              onChange={(e) => setForm({ ...form, partName: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Price</label>
              <input
                type="number"
                step="0.01"
                value={form.price || ''}
                onChange={(e) => setForm({ ...form, price: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">GST (%)</label>
              <input
                type="number"
                step="0.01"
                value={form.gst || ''}
                onChange={(e) => setForm({ ...form, gst: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Total Price</label>
            <input
              type="number"
              step="0.01"
              value={form.totalPrice || ''}
              onChange={(e) => setForm({ ...form, totalPrice: e.target.value ? Number(e.target.value) : undefined })}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Description</label>
            <textarea
              value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
              rows={3}
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Status</label>
            <select
              value={form.status || 'active'}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </form>
        <div className="px-8 py-4 bg-gray-50 rounded-b-3xl flex gap-3 justify-end border-t">
          <button
            onClick={onClose}
            className="px-6 py-2.5 border-2 border-gray-300 rounded-xl hover:bg-gray-100 transition font-bold"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={(e) => {
              e.preventDefault();
              handleSubmit(e as any);
            }}
            className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition font-bold disabled:opacity-50"
            disabled={loading || !form.partName}
          >
            {loading ? 'Saving...' : 'Save'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
