import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X, Loader2, AlertCircle, AlertTriangle, Info, Send } from 'lucide-react';
import { erpApi } from './erpApi';

const EASE = [0.2, 0.8, 0.25, 1] as const;

export const BroadcastNoticeModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}> = ({ isOpen, onClose, onSuccess }) => {
  const still = useReducedMotion();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<'urgent' | 'important' | 'info'>('info');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async () => {
    if (!title.trim() || !message.trim()) {
      setError('Title and message are required');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await erpApi.sendBroadcast({ title: title.trim(), message: message.trim(), type });
      setSuccess('Broadcast sent to all sales reps!');
      setTimeout(() => {
        setTitle('');
        setMessage('');
        setType('info');
        onSuccess?.();
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send broadcast');
    } finally {
      setLoading(false);
    }
  };

  const typeConfig = {
    urgent: { icon: AlertCircle, bg: 'bg-red-50', border: 'border-red-200', button: 'bg-red-600 hover:bg-red-500', label: 'Urgent (Red)' },
    important: { icon: AlertTriangle, bg: 'bg-amber-50', border: 'border-amber-200', button: 'bg-amber-500 hover:bg-amber-400', label: 'Important (Gold)' },
    info: { icon: Info, bg: 'bg-blue-50', border: 'border-blue-200', button: 'bg-blue-600 hover:bg-blue-500', label: 'Info / Update' },
  };

  const config = typeConfig[type];
  const Icon = config.icon;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <motion.div initial={still ? undefined : { y: 48 }} animate={{ y: 0 }} exit={still ? undefined : { y: 48 }}
            onClick={(e) => e.stopPropagation()}
            className="erp-form-theme flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl sm:max-h-[88vh] sm:rounded-3xl">

            {/* Header */}
            <div className="erp-form-header flex items-center justify-between border-b border-slate-100 p-4 sm:p-6">
              <div>
                <h2 className="text-xl font-black text-slate-900">Send Broadcast Notice</h2>
                <p className="text-xs text-slate-500 mt-1">Notice likhein jo sabhi sales rep ko Notification Bell aur top screen News Bar me realtime run ho</p>
              </div>
              <button onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-100">
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            {/* Content */}
            <div data-lenis-prevent className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {/* Title Input */}
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-2">Notice Title / Headline *</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. URGENT: Monthly Target Review Meeting at 5:00 PM"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                />
              </div>

              {/* Message Input */}
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-2">Notice Message / Announcement Details *</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Type your notice description here. All sales executives will see this running on their screen and inside their notification panel..."
                  rows={5}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100 resize-none"
                />
              </div>

              {/* Status Info */}
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3">
                <p className="text-xs text-slate-600">
                  <strong>Status:</strong> {isOpen ? 'No active broadcast notice currently running.' : ''} <span className="text-blue-600 font-semibold">Idle</span>
                </p>
              </div>

              {/* Type Selector */}
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-3">Priority Type</label>
                <div className="flex flex-wrap gap-3 sm:gap-4">
                  {(['urgent', 'important', 'info'] as const).map((t) => {
                    const cfg = typeConfig[t];
                    const TIcon = cfg.icon;
                    return (
                      <button
                        key={t}
                        onClick={() => setType(t)}
                        className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                          type === t ? `${cfg.button} text-white shadow-lg` : `border border-slate-200 bg-white text-slate-700 hover:border-slate-300`
                        }`}
                      >
                        <TIcon className="h-4 w-4" /> {cfg.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Messages */}
              {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}
              {success && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">{success}</div>}
            </div>

            {/* Actions */}
            <div className="border-t border-slate-100 p-4 sm:p-6">
              <button
                onClick={handleSubmit}
                disabled={loading || !title.trim() || !message.trim()}
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-3 text-base font-bold text-white shadow-lg shadow-blue-600/30 transition-all hover:shadow-xl disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" /> Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-5 w-5" /> Broadcast Notice To All Reps & Live News Bar
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
