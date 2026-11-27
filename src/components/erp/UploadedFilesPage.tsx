import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  FolderOpen,
  FileText,
  Image as ImageIcon,
  Search,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  Upload,
  Loader2,
  X,
  Eye,
} from 'lucide-react';
import { erpApi, fmtDate, type UploadedFileItem } from './erpApi';
import { resolveServerFileUrl, uploadToCloudinary } from '../../utils/cloudinary';

const FOLDER_LABELS: Record<string, string> = {
  billImage: 'Bill Images',
  chalan: 'Challan / POD',
  companySeal: 'Company Seal',
  customerSignature: 'Customer Signatures',
  deliveryTaskPdf: 'Delivery & Install PDFs',
  employeeSignature: 'Employee Signatures',
  logo: 'Logos',
  machinePhotos: 'Machine Photos',
  products: 'Products',
  salesTaskPdf: 'Sales Task PDFs',
  servicePdf: 'Service PDFs',
  userProfilePhoto: 'Profile Photos',
  parts: 'Parts',
  quotations: 'Quotations',
  'career-resumes': 'Career Resumes',
};

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function UploadedFilesPage() {
  const [folders, setFolders] = useState<string[]>([]);
  const [activeFolder, setActiveFolder] = useState<string>('billImage');
  const [files, setFiles] = useState<UploadedFileItem[]>([]);
  const [loadingFolders, setLoadingFolders] = useState(true);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'image' | 'pdf'>('all');
  const [copiedUrl, setCopiedUrl] = useState('');
  const [preview, setPreview] = useState<UploadedFileItem | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoadingFolders(true);
    erpApi
      .uploadFolders()
      .then((res) => {
        if (!alive) return;
        const list = res.folders || [];
        setFolders(list);
        if (list.length && !list.includes(activeFolder)) {
          setActiveFolder(list[0]);
        }
      })
      .catch(() => {
        if (alive) setFolders(Object.keys(FOLDER_LABELS));
      })
      .finally(() => {
        if (alive) setLoadingFolders(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const loadFiles = useCallback((folder: string) => {
    setLoadingFiles(true);
    setError('');
    erpApi
      .uploadedFiles(folder)
      .then((res) => setFiles(res.files || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load uploaded files.'))
      .finally(() => setLoadingFiles(false));
  }, []);

  useEffect(() => {
    if (activeFolder) loadFiles(activeFolder);
  }, [activeFolder, loadFiles]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return files.filter((f) => {
      if (kindFilter === 'image' && f.isPdf) return false;
      if (kindFilter === 'pdf' && !f.isPdf) return false;
      if (!q) return true;
      return f.name.toLowerCase().includes(q);
    });
  }, [files, query, kindFilter]);

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => setCopiedUrl((cur) => (cur === url ? '' : cur)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleUpload = async (file?: File) => {
    if (!file || uploading) return;
    setUploading(true);
    setUploadPct(5);
    setError('');
    try {
      await uploadToCloudinary(file, {
        folder: activeFolder,
        onProgress: setUploadPct,
      });
      loadFiles(activeFolder);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-amber-300 shadow-sm">
            <FolderOpen className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Server Uploaded Files</h2>
            <p className="mt-0.5 text-xs font-medium text-slate-600">
              Browse, preview, and upload files directly in KVM1 storage folders
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadFiles(activeFolder)}
            disabled={loadingFiles}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingFiles ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <label
            className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#2b2b2b] px-4 text-xs font-semibold text-white shadow-sm hover:bg-black ${
              uploading ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            <input
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                handleUpload(file);
              }}
            />
            {uploading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-300" />
                <span>Uploading {uploadPct}%</span>
              </>
            ) : (
              <>
                <Upload className="h-3.5 w-3.5 text-amber-300" />
                <span>Upload to {FOLDER_LABELS[activeFolder] || activeFolder}</span>
              </>
            )}
          </label>
        </div>
      </div>

      {/* Folder Pills */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
        {loadingFolders ? (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading folders...
          </div>
        ) : (
          folders.map((folder) => {
            const active = activeFolder === folder;
            return (
              <button
                key={folder}
                type="button"
                onClick={() => {
                  setActiveFolder(folder);
                  setQuery('');
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                }`}
              >
                <FolderOpen className={`h-3.5 w-3.5 ${active ? 'text-amber-300' : 'text-slate-500'}`} />
                <span>{FOLDER_LABELS[folder] || folder}</span>
              </button>
            );
          })
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            aria-label="Search uploaded files"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search inside ${activeFolder}...`}
            className="min-h-10 w-full rounded-xl border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-amber-600"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-300 bg-white p-1">
            {([
              { id: 'all', label: 'All' },
              { id: 'image', label: 'Images' },
              { id: 'pdf', label: 'PDFs' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setKindFilter(opt.id)}
                className={`rounded-lg px-3 py-1 text-xs font-bold ${
                  kindFilter === opt.id ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <span className="text-xs font-semibold text-slate-600">
            {visible.length} {visible.length === 1 ? 'file' : 'files'}
          </span>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
          {error}
        </p>
      )}

      {/* Files Grid */}
      {loadingFiles ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="aspect-video bg-slate-200" />
              <div className="space-y-2 p-3">
                <div className="h-4 w-3/4 rounded bg-slate-200" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : !visible.length ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/80 p-12 text-center">
          <FolderOpen className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-sm font-bold text-slate-900">No files in {FOLDER_LABELS[activeFolder] || activeFolder}</h3>
          <p className="mt-1 text-xs text-slate-600">
            {query ? 'No files matched your search.' : 'Files uploaded to this folder on KVM1 will appear here automatically.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((file) => {
            const fullUrl = resolveServerFileUrl(file.url || file.relativePath);
            return (
              <article
                key={file.relativePath}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => setPreview(file)}
                  className="relative flex aspect-video w-full cursor-pointer items-center justify-center overflow-hidden bg-slate-100"
                >
                  {file.isPdf ? (
                    <div className="flex flex-col items-center gap-2 text-rose-600">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 ring-1 ring-rose-200">
                        <FileText className="h-6 w-6" />
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-wider">PDF Document</span>
                    </div>
                  ) : (
                    <img
                      src={fullUrl}
                      alt={file.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-slate-900/75 px-2 py-0.5 text-[10px] font-semibold text-white opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
                    <Eye className="h-3 w-3" /> Preview
                  </span>
                </button>

                <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
                  <div>
                    <p className="truncate text-xs font-bold text-slate-900" title={file.name}>
                      {file.name}
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        {file.isPdf ? <FileText className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
                        {formatBytes(file.bytes)}
                      </span>
                      <span>·</span>
                      <span>{fmtDate(file.modifiedAt)}</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                    <button
                      type="button"
                      onClick={() => copyLink(fullUrl)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 hover:text-slate-950"
                    >
                      {copiedUrl === fullUrl ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="text-emerald-700">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>

                    <a
                      href={fullUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-700 hover:underline"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Preview Lightbox */}
      {preview &&
        createPortal(
          <div
            className="fixed inset-0 z-[170] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
            onClick={() => setPreview(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={preview.name}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
            >
              <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{preview.name}</p>
                  <p className="text-xs text-slate-500">
                    {FOLDER_LABELS[preview.folder] || preview.folder} · {formatBytes(preview.bytes)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={resolveServerFileUrl(preview.url || preview.relativePath)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white hover:bg-black"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open Original
                  </a>
                  <button
                    type="button"
                    onClick={() => setPreview(null)}
                    aria-label="Close preview"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </header>
              <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-slate-100 p-4">
                {preview.isPdf ? (
                  <iframe
                    title={preview.name}
                    src={resolveServerFileUrl(preview.url || preview.relativePath)}
                    className="h-[72dvh] w-full rounded-xl border border-slate-300 bg-white"
                  />
                ) : (
                  <img
                    src={resolveServerFileUrl(preview.url || preview.relativePath)}
                    alt={preview.name}
                    className="max-h-[75dvh] rounded-xl object-contain shadow-md"
                  />
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
