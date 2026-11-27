import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';

// Root directory where all uploaded files live.
// On KVM1, set UPLOAD_DIR=/path/to/your/uploads/root in backend/.env
// (the folder containing billImage, chalan, customerSignature, servicePdf, etc.).
export function getUploadDir() {
  const configured = String(process.env.UPLOAD_DIR || '').trim();
  return configured ? path.resolve(configured) : path.resolve(process.cwd(), 'uploads');
}

// Existing folders on KVM1 + ERP folders
export const KNOWN_UPLOAD_FOLDERS = [
  'billImage',
  'chalan',
  'companySeal',
  'customerSignature',
  'deliveryTaskPdf',
  'employeeSignature',
  'logo',
  'machinePhotos',
  'products',
  'salesTaskPdf',
  'servicePdf',
  'userProfilePhoto',
  'parts',
  'quotations',
  'career-resumes',
];

const FOLDER_ALIASES = {
  'criticare/pod': 'chalan',
  'criticare/products': 'products',
  'criticare/profiles': 'userProfilePhoto',
  'criticare/installation-reports': 'deliveryTaskPdf',
  'criticare/quotations': 'quotations',
  'criticare/parts': 'parts',
  'career-resumes': 'career-resumes',
};

export function resolveSafeFolder(rawFolder) {
  const input = String(rawFolder || 'general').trim();
  const mapped = FOLDER_ALIASES[input] || input;
  // Take only the last safe segment or sanitize slashes, preventing '..' traversal
  const cleaned = mapped
    .replace(/\\/g, '/')
    .split('/')
    .filter((seg) => seg && seg !== '.' && seg !== '..')
    .map((seg) => seg.replace(/[^a-zA-Z0-9_-]/g, '_'))
    .filter(Boolean)
    .join('/');
  return cleaned || 'general';
}

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
};

const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.pdf']);

export function detectFileExt(filename, contentType) {
  const rawExt = path.extname(String(filename || '')).toLowerCase();
  if (ALLOWED_EXTS.has(rawExt)) return rawExt;
  const mime = String(contentType || '').split(';')[0].trim().toLowerCase();
  if (MIME_TO_EXT[mime]) return MIME_TO_EXT[mime];
  return null;
}

export function buildSafeFilename(originalName, ext) {
  const base = path
    .basename(String(originalName || 'file'), path.extname(String(originalName || '')))
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'file';
  const stamp = Date.now();
  const rand = crypto.randomBytes(4).toString('hex');
  return `${stamp}-${rand}-${base}${ext}`;
}

export function publicBaseUrl(req) {
  const configured = String(process.env.PUBLIC_API_URL || '').trim().replace(/\/$/, '');
  if (configured) return configured;
  const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'http').toString().split(',')[0].trim();
  const host = req.get('host');
  return host ? `${proto}://${host}` : '';
}

export async function saveUploadedBuffer({ buffer, folder, originalName, contentType, pdfOnly = false }) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error('Empty file received.');
  }
  if (buffer.length > 12 * 1024 * 1024) {
    throw new Error('File must be 12 MB or smaller.');
  }

  const ext = detectFileExt(originalName, contentType);
  if (!ext) {
    throw new Error('Only JPG, PNG, WEBP, GIF images and PDF files are allowed.');
  }
  if (pdfOnly && ext !== '.pdf') {
    throw new Error('Only PDF files are allowed.');
  }

  const safeFolder = resolveSafeFolder(folder);
  const safeName = buildSafeFilename(originalName, ext);
  const rootDir = getUploadDir();
  const targetDir = path.join(rootDir, safeFolder);
  await fs.mkdir(targetDir, { recursive: true });
  const fullPath = path.join(targetDir, safeName);
  await fs.writeFile(fullPath, buffer);

  const relativePath = `/uploads/${safeFolder}/${safeName}`;
  return {
    relativePath,
    folder: safeFolder,
    filename: safeName,
    bytes: buffer.length,
    format: ext.replace(/^\./, ''),
    resourceType: ext === '.pdf' ? 'raw' : 'image',
  };
}

export async function listFolderFiles(rawFolder, limit = 200) {
  const safeFolder = resolveSafeFolder(rawFolder);
  const targetDir = path.join(getUploadDir(), safeFolder);
  try {
    const entries = await fs.readdir(targetDir, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_EXTS.has(ext)) continue;
      // eslint-disable-next-line no-await-in-loop
      const stat = await fs.stat(path.join(targetDir, entry.name));
      files.push({
        name: entry.name,
        folder: safeFolder,
        relativePath: `/uploads/${safeFolder}/${entry.name}`,
        bytes: stat.size,
        modifiedAt: stat.mtime,
        isPdf: ext === '.pdf',
      });
    }
    files.sort((a, b) => new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime());
    return files.slice(0, limit);
  } catch (err) {
    if (err && err.code === 'ENOENT') return [];
    throw err;
  }
}

export const rawUploadParser = express.raw({
  type: ['image/*', 'application/pdf', 'application/octet-stream'],
  limit: '12mb',
});

export function createUploadHandler({ defaultFolder = 'general', pdfOnly = false } = {}) {
  return async (req, res) => {
    try {
      const folder = req.query.folder || defaultFolder;
      const originalName = req.query.filename || req.get('x-file-name') || 'upload';
      const contentType = req.get('content-type') || '';
      const saved = await saveUploadedBuffer({
        buffer: req.body,
        folder,
        originalName,
        contentType,
        pdfOnly,
      });
      const base = publicBaseUrl(req);
      res.status(201).json({
        ok: true,
        url: `${base}${saved.relativePath}`,
        path: saved.relativePath,
        publicId: `${saved.folder}/${saved.filename}`,
        folder: saved.folder,
        filename: saved.filename,
        bytes: saved.bytes,
        format: saved.format,
        resourceType: saved.resourceType,
      });
    } catch (err) {
      res.status(400).json({ ok: false, error: err.message || 'Upload failed.' });
    }
  };
}
