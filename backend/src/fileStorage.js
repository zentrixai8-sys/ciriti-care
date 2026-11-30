import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import { getDb } from './db.js';

// Legacy local files remain readable through the existing URLs.
// On KVM1, set UPLOAD_DIR=/path/to/your/uploads/root in backend/.env
// (the folder containing billImage, chalan, customerSignature, servicePdf, etc.).
export function getUploadDir() {
  const configured = String(process.env.UPLOAD_DIR || '').trim();
  return configured ? path.resolve(configured) : path.resolve(process.cwd(), 'uploads');
}

// Existing folders on KVM1 + ERP folders
export const KNOWN_UPLOAD_FOLDERS = [
  'general',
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
  'criticare/pms',
  'criticare/store',
  'criticare/training-manuals',
  'ortho-handover',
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

const UPLOAD_RECORDS = 'erp_upload_links';

export function isCloudinaryAssetUrl(value, resourceType, cloudName = process.env.CLOUDINARY_CLOUD_NAME) {
  try {
    const url = new URL(value);
    const [, account, type, delivery, ...asset] = url.pathname.split('/');
    return url.origin === 'https://res.cloudinary.com' && !url.username && !url.password &&
      !!cloudName && account === cloudName.trim() &&
      (!resourceType || resourceType === type) && delivery === 'upload' && asset.some(Boolean);
  } catch { return false; }
}

export async function saveUploadedBuffer({ buffer, folder, originalName, contentType, pdfOnly = false }, { request = fetch, env = process.env } = {}) {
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
  if (ext === '.pdf' && buffer.toString('ascii', 0, 5) !== '%PDF-') {
    throw new Error('The file is not a valid PDF.');
  }

  const safeFolder = resolveSafeFolder(folder);
  const safeName = buildSafeFilename(originalName, ext);
  const cloudName = String(env.CLOUDINARY_CLOUD_NAME || '').trim();
  const key = String(env.CLOUDINARY_API_KEY || '').trim();
  const secret = String(env.CLOUDINARY_API_SECRET || '').trim();
  const preset = String(env.CLOUDINARY_UPLOAD_PRESET || '').trim();
  if (!/^[a-z0-9_-]+$/i.test(cloudName) || (!(key && secret) && !preset)) {
    throw Object.assign(new Error('Cloudinary uploads are not configured.'), { status: 503 });
  }
  const resourceType = ext === '.pdf' ? 'raw' : 'image';
  const form = new FormData();
  form.set('file', new Blob([buffer], { type: resourceType === 'raw' ? 'application/pdf' : `image/${ext === '.jpg' ? 'jpeg' : ext.slice(1)}` }), safeName);
  form.set('folder', `criticare/${safeFolder.replace(/^criticare\//, '')}`);
  const headers = {};
  if (key && secret) {
    headers.Authorization = 'Basic ' + Buffer.from(`${key}:${secret}`).toString('base64');
  } else {
    form.set('upload_preset', preset);
  }

  let result;
  try {
    const response = await request(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`, {
      method: 'POST', body: form, headers, signal: AbortSignal.timeout(30000), redirect: 'error',
    });
    result = await response.json();
    if (!response.ok || !result?.public_id || !isCloudinaryAssetUrl(result.secure_url, resourceType, cloudName)) {
      throw new Error('Invalid Cloudinary response');
    }
  } catch {
    throw Object.assign(new Error('Could not upload the file to Cloudinary. Please try again.'), { status: 502 });
  }
  return {
    url: result.secure_url,
    publicId: result.public_id,
    folder: safeFolder,
    filename: safeName,
    bytes: buffer.length,
    format: result.format || ext.slice(1),
    resourceType,
  };
}

export async function listCloudinaryFiles(folder, limit = 200) {
  const db = await getDb();
  const files = await db.collection(UPLOAD_RECORDS).find({ folder: resolveSafeFolder(folder) }, { projection: { _id: 0 } })
    .sort({ modifiedAt: -1, _id: -1 }).limit(limit).toArray();
  return files.map(file => ({ ...file, relativePath: file.url }));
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

export function createUploadHandler({ defaultFolder = 'general', pdfOnly = false, database = getDb, upload = saveUploadedBuffer } = {}) {
  return async (req, res) => {
    try {
      const folder = pdfOnly ? defaultFolder : req.query.folder || defaultFolder;
      const originalName = req.query.filename || req.get('x-file-name') || 'upload';
      const contentType = req.get('content-type') || '';
      const db = await database();
      const saved = await upload({
        buffer: req.body,
        folder,
        originalName,
        contentType,
        pdfOnly,
      });
      try {
        await db.collection(UPLOAD_RECORDS).insertOne({
          url: saved.url, publicId: saved.publicId, folder: saved.folder, name: saved.filename,
          bytes: saved.bytes, isPdf: saved.resourceType === 'raw', modifiedAt: new Date(),
        });
      } catch {
        throw Object.assign(new Error('Could not save the file link. Please try again.'), { status: 500 });
      }
      res.status(201).json({ ok: true, ...saved });
    } catch (err) {
      res.status(err.status || 400).json({ ok: false, error: err.message || 'Upload failed.' });
    }
  };
}
