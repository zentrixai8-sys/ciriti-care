import { useState, useMemo, useCallback, useEffect } from 'react';
import { Package, Search, Plus, Eye, Edit2, Trash2, AlertCircle, Loader, Download, Upload } from 'lucide-react';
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
        <Loader className="w-8 h-8 animate-spin text-sky-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b pb-4">
        <div className="flex items-center gap-3 mb-3">
          <Package className="w-8 h-8 text-sky-600" />
          <div>
            <h1 className="text-2xl font-bold">Product Parts & Components</h1>
            <p className="text-sm text-gray-600">Premium spare parts inventory with images and pricing</p>
          </div>
        </div>
        <div className="bg-gradient-to-r from-sky-50 to-blue-50 px-4 py-3 rounded-lg border border-sky-200">
          <p className="text-sm font-semibold text-sky-900">
            {filtered.length} of {rows.length} parts available
          </p>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </motion.div>
      )}

      {/* Toolbar */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex-1 min-w-64 relative">
          <Search className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search parts by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-transparent"
          />
        </div>
        <button
          onClick={() => setFormModal({ open: true })}
          className="bg-sky-600 hover:bg-sky-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium transition"
        >
          <Plus className="w-5 h-5" />
          Add Part
        </button>
      </div>

      {/* Premium Card Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        <AnimatePresence>
          {filtered.length === 0 ? (
            <motion.div className="col-span-full text-center py-12">
              <Package className="w-12 h-12 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500">
                {rows.length === 0 ? 'No parts yet' : 'No parts match your search'}
              </p>
            </motion.div>
          ) : (
            filtered.map((part) => (
              <motion.div
                key={part._id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-xl transition overflow-hidden group"
              >
                {/* Image Section */}
                <div className="relative aspect-[4/3] bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden">
                  {part.imageUrl ? (
                    <>
                      <img
                        src={part.imageUrl}
                        alt={part.partName}
                        className="w-full h-full object-contain p-2"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition" />
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="w-12 h-12 text-gray-300" />
                    </div>
                  )}

                  {/* Upload Button - Visible on Hover */}
                  <motion.label
                    initial={{ opacity: 0 }}
                    whileHover={{ opacity: 1 }}
                    className="absolute inset-0 flex items-center justify-center bg-black/50 cursor-pointer"
                  >
                    <div className="flex flex-col items-center gap-1">
                      <Upload className="w-6 h-6 text-white" />
                      <span className="text-xs text-white font-semibold">Upload Image</span>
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
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <Loader className="w-6 h-6 text-white animate-spin" />
                    </div>
                  )}

                  {/* Premium Badge */}
                  {part.price && (
                    <div className="absolute top-2 right-2 bg-gradient-to-r from-sky-600 to-blue-600 text-white px-2 py-1 rounded-full text-xs font-bold shadow-md">
                      ⭐ Premium
                    </div>
                  )}
                </div>

                {/* Content Section */}
                <div className="p-4 space-y-3">
                  {/* Part Name */}
                  <div>
                    <p className="text-xs uppercase tracking-wider text-sky-700 font-semibold mb-1">
                      Component
                    </p>
                    <h3 className="font-bold text-gray-900 line-clamp-2 text-sm">
                      {part.partName}
                    </h3>
                  </div>

                  {/* Pricing Section */}
                  <div className="bg-gradient-to-r from-sky-50 to-blue-50 rounded-lg p-3 space-y-2">
                    {part.price && (
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-semibold text-gray-700">Base Price</span>
                        <span className="text-lg font-bold text-sky-600">{fmtMoney(part.price)}</span>
                      </div>
                    )}
                    {part.gst && (
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-gray-600">GST ({part.gst}%)</span>
                        <span className="text-gray-700 font-semibold">
                          {fmtMoney((part.price || 0) * (part.gst / 100))}
                        </span>
                      </div>
                    )}
                    {part.totalPrice && (
                      <div className="border-t border-sky-200 pt-2 flex justify-between items-center">
                        <span className="text-xs font-bold text-gray-900">Total Price</span>
                        <span className="text-xl font-bold text-sky-700">{fmtMoney(part.totalPrice)}</span>
                      </div>
                    )}
                  </div>

                  {/* Status Badge */}
                  <div>
                    <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${
                      part.status === 'active'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {part.status?.toUpperCase() || 'ACTIVE'}
                    </span>
                  </div>

                  {/* Description */}
                  {part.description && (
                    <p className="text-xs text-gray-600 line-clamp-2">
                      {part.description}
                    </p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="px-4 py-3 bg-gray-50 border-t grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setDetailModal({ open: true, row: part })}
                    className="p-2 hover:bg-blue-100 rounded text-blue-600 transition flex items-center justify-center"
                    title="View"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setFormModal({ open: true, initial: part })}
                    className="p-2 hover:bg-green-100 rounded text-green-600 transition flex items-center justify-center"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(part._id || '')}
                    className="p-2 hover:bg-red-100 rounded text-red-600 transition flex items-center justify-center"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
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
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-lg p-6 max-w-sm shadow-lg"
            >
              <h3 className="text-lg font-bold mb-2">Delete Part?</h3>
              <p className="text-gray-600 mb-4">This action cannot be undone.</p>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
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
        className="bg-white rounded-lg max-w-lg w-full shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image Header */}
        {part.imageUrl ? (
          <div className="h-64 bg-gradient-to-br from-sky-50 to-gray-100 flex items-center justify-center overflow-hidden">
            <img
              src={part.imageUrl}
              alt={part.partName}
              className="w-full h-full object-contain p-4"
            />
          </div>
        ) : (
          <div className="h-64 bg-gradient-to-br from-sky-600 to-blue-600 flex items-center justify-center">
            <Package className="w-24 h-24 text-white/30" />
          </div>
        )}

        {/* Content */}
        <div className="p-6 space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{part.partName}</h2>
            <p className="text-sm text-sky-600 font-semibold mt-1">Premium Component</p>
          </div>

          {/* Pricing */}
          <div className="bg-gradient-to-r from-sky-50 to-blue-50 rounded-lg p-4 space-y-2">
            {part.price && (
              <div className="flex justify-between">
                <span className="text-gray-700">Base Price</span>
                <span className="text-lg font-bold text-sky-600">{fmtMoney(part.price)}</span>
              </div>
            )}
            {part.gst && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">GST ({part.gst}%)</span>
                <span>{fmtMoney((part.price || 0) * (part.gst / 100))}</span>
              </div>
            )}
            {part.totalPrice && (
              <div className="border-t border-sky-200 pt-2 flex justify-between">
                <span className="font-bold text-gray-900">Total Price</span>
                <span className="text-xl font-bold text-sky-700">{fmtMoney(part.totalPrice)}</span>
              </div>
            )}
          </div>

          {part.description && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
              <p className="text-sm text-gray-700">{part.description}</p>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Status</label>
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
              part.status === 'active'
                ? 'bg-green-100 text-green-800'
                : 'bg-gray-100 text-gray-800'
            }`}>
              {part.status?.toUpperCase() || 'ACTIVE'}
            </span>
          </div>

          {part.createdAt && (
            <div className="text-xs text-gray-500 pt-2 border-t">
              Created: {fmtDate(part.createdAt)}
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t text-right">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700 transition"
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
        className="bg-white rounded-lg max-w-lg w-full shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-sky-600 to-blue-600 px-6 py-4 text-white">
          <h2 className="text-xl font-bold">{initial ? 'Edit Part' : 'Add Part'}</h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Part Name *</label>
            <input
              type="text"
              value={form.partName || ''}
              onChange={(e) => setForm({ ...form, partName: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-sky-500"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Price</label>
              <input
                type="number"
                value={form.price || ''}
                onChange={(e) => setForm({ ...form, price: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">GST (%)</label>
              <input
                type="number"
                value={form.gst || ''}
                onChange={(e) => setForm({ ...form, gst: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Total Price</label>
            <input
              type="number"
              value={form.totalPrice || ''}
              onChange={(e) => setForm({ ...form, totalPrice: e.target.value ? Number(e.target.value) : undefined })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
            <textarea
              value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-sky-500"
              rows={3}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Status</label>
            <select
              value={form.status || 'active'}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-sky-500"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </form>
        <div className="px-6 py-4 bg-gray-50 rounded-b-lg flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 border rounded-lg hover:bg-gray-100 transition"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={(e) => {
              e.preventDefault();
              handleSubmit(e as any);
            }}
            className="px-4 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700 transition disabled:opacity-50"
            disabled={loading || !form.partName}
          >
            {loading ? 'Saving...' : 'Save'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
