import { useState, useMemo, useCallback, useEffect } from 'react';
import { Package, Search, Plus, Eye, Edit2, Trash2, AlertCircle, Loader, Upload } from 'lucide-react';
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
      <div className="border-b pb-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-gradient-to-br from-sky-600 to-blue-600 rounded-xl">
            <Package className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Product Parts</h1>
            <p className="text-sm text-gray-600 mt-1">Premium spare parts & components inventory</p>
          </div>
        </div>
        <div className="bg-gradient-to-r from-sky-600 via-blue-600 to-cyan-600 px-4 py-3 rounded-xl text-white font-semibold">
          {filtered.length} of {rows.length} parts available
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
            placeholder="Search parts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-transparent"
          />
        </div>
        <button
          onClick={() => setFormModal({ open: true })}
          className="bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 text-white px-5 py-2.5 rounded-lg flex items-center gap-2 font-semibold transition shadow-lg"
        >
          <Plus className="w-5 h-5" />
          Add Part
        </button>
      </div>

      {/* Gallery Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        <AnimatePresence>
          {filtered.length === 0 ? (
            <motion.div className="col-span-full text-center py-16">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 text-lg">
                {rows.length === 0 ? 'No parts yet' : 'No parts match your search'}
              </p>
            </motion.div>
          ) : (
            filtered.map((part, idx) => (
              <motion.div
                key={part._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.03 }}
                exit={{ opacity: 0, y: 20 }}
                className="group rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-300 bg-white border border-gray-100"
              >
                {/* Image Container - Main Focus */}
                <div className="relative aspect-square bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 overflow-hidden">
                  {part.imageUrl ? (
                    <>
                      <img
                        src={part.imageUrl}
                        alt={part.partName}
                        className="w-full h-full object-contain p-4 group-hover:scale-110 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition duration-300" />
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="w-16 h-16 text-gray-600" />
                    </div>
                  )}

                  {/* Upload Overlay */}
                  <motion.label
                    initial={{ opacity: 0 }}
                    whileHover={{ opacity: 1 }}
                    className="absolute inset-0 flex items-center justify-center bg-black/70 cursor-pointer transition-all"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="w-7 h-7 text-white" />
                      <span className="text-xs text-white font-bold">Upload Photo</span>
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
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <Loader className="w-7 h-7 text-white animate-spin" />
                    </div>
                  )}
                </div>

                {/* Content Section */}
                <div className="p-4 space-y-3">
                  {/* Part Name */}
                  <div>
                    <h3 className="font-bold text-gray-900 text-sm line-clamp-2 group-hover:text-sky-600 transition">
                      {part.partName}
                    </h3>
                  </div>

                  {/* Pricing Section - Premium Style */}
                  {part.totalPrice && (
                    <div className="bg-gradient-to-r from-sky-50 to-blue-50 rounded-xl p-3 border border-sky-100">
                      <div className="text-xs text-gray-600 mb-1">Price</div>
                      <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-sky-600 to-blue-600">
                        {fmtMoney(part.totalPrice)}
                      </div>
                      {part.gst && (
                        <div className="text-xs text-gray-500 mt-1">
                          incl. {part.gst}% GST
                        </div>
                      )}
                    </div>
                  )}

                  {/* Status Badge */}
                  {part.status && (
                    <div>
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        part.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {part.status}
                      </span>
                    </div>
                  )}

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
                    className="p-2 hover:bg-blue-100 rounded-lg text-blue-600 transition font-semibold text-xs flex items-center justify-center gap-1"
                    title="View Details"
                  >
                    <Eye className="w-4 h-4" />
                    <span className="hidden sm:inline">View</span>
                  </button>
                  <button
                    onClick={() => setFormModal({ open: true, initial: part })}
                    className="p-2 hover:bg-green-100 rounded-lg text-green-600 transition font-semibold text-xs flex items-center justify-center gap-1"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Edit</span>
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(part._id || '')}
                    className="p-2 hover:bg-red-100 rounded-lg text-red-600 transition font-semibold text-xs flex items-center justify-center gap-1"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Delete</span>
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
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-2xl p-6 max-w-sm shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-bold mb-2">Delete this part?</h3>
              <p className="text-gray-600 mb-6">This action cannot be undone.</p>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50 transition font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-semibold"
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
        className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image Section */}
        <div className="h-72 bg-gradient-to-br from-gray-900 to-black flex items-center justify-center overflow-hidden">
          {part.imageUrl ? (
            <img
              src={part.imageUrl}
              alt={part.partName}
              className="w-full h-full object-contain p-6"
            />
          ) : (
            <Package className="w-32 h-32 text-gray-700" />
          )}
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{part.partName}</h2>
          </div>

          {/* Pricing */}
          {part.totalPrice && (
            <div className="bg-gradient-to-r from-sky-600 to-blue-600 text-white rounded-xl p-4 space-y-2">
              <div className="text-sm opacity-90">Total Price</div>
              <div className="text-4xl font-black">{fmtMoney(part.totalPrice)}</div>
              {part.price && (
                <div className="text-xs opacity-75 pt-2 border-t border-white/20">
                  Base: {fmtMoney(part.price)} {part.gst && `+ ${part.gst}% GST`}
                </div>
              )}
            </div>
          )}

          {part.description && (
            <div>
              <label className="block text-xs font-bold text-gray-600 mb-2 uppercase">Description</label>
              <p className="text-sm text-gray-700">{part.description}</p>
            </div>
          )}

          {part.status && (
            <div>
              <span className={`inline-block px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider ${
                part.status === 'active'
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-700'
              }`}>
                {part.status}
              </span>
            </div>
          )}

          {part.createdAt && (
            <div className="text-xs text-gray-500 pt-2 border-t">
              Added: {fmtDate(part.createdAt)}
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t text-right">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700 transition font-semibold"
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
        className="bg-white rounded-2xl max-w-lg w-full shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-sky-600 to-blue-600 px-6 py-4 text-white">
          <h2 className="text-xl font-bold">{initial ? 'Edit Part' : 'Add New Part'}</h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Part Name *</label>
            <input
              type="text"
              value={form.partName || ''}
              onChange={(e) => setForm({ ...form, partName: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-transparent"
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
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">GST (%)</label>
              <input
                type="number"
                step="0.01"
                value={form.gst || ''}
                onChange={(e) => setForm({ ...form, gst: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sky-500"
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
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Description</label>
            <textarea
              value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sky-500"
              rows={3}
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Status</label>
            <select
              value={form.status || 'active'}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sky-500"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </form>
        <div className="px-6 py-4 bg-gray-50 rounded-b-2xl flex gap-3 justify-end border-t">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 transition font-semibold"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={(e) => {
              e.preventDefault();
              handleSubmit(e as any);
            }}
            className="px-6 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700 transition font-semibold disabled:opacity-50"
            disabled={loading || !form.partName}
          >
            {loading ? 'Saving...' : 'Save'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
