// The backend uploads files to Cloudinary and returns the saved delivery URL.

import { getApiBaseUrl } from './apiBase';

const API_URL = getApiBaseUrl();

let authToken: string | undefined;
export function setUploadAuthToken(token?: string) {
  authToken = token;
}

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  resourceType: string; // 'image' | 'raw' | 'video'
  format?: string;
  bytes?: number;
  originalName: string;
}

export const cloudinaryConfigured = () => true;

/**
 * Normalize legacy relative file paths (e.g. "billImage/abc.jpg" or "/uploads/chalan/x.pdf")
 * into full server URLs pointing at VITE_API_URL.
 */
export function resolveServerFileUrl(value?: string | null): string {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^(https?:\/\/|data:|blob:)/i.test(raw)) return raw;
  const normalized = raw.startsWith('/') ? raw : `/uploads/${raw}`;
  return `${API_URL}${normalized}`;
}

export async function uploadToCloudinary(
  file: File,
  opts: { folder?: string; onProgress?: (percent: number) => void } = {},
): Promise<CloudinaryUploadResult> {
  const folder = (opts.folder || 'general').trim();
  const isPublicCareer = folder === 'career-resumes';
  const basePath = isPublicCareer ? '/api/career/resume-upload' : '/api/erp/upload';
  const params = new URLSearchParams({
    folder,
    filename: file.name || 'upload',
  });
  const endpoint = `${API_URL}${basePath}?${params.toString()}`;

  const data = await new Promise<Record<string, unknown>>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint);
    if (!isPublicCareer && authToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${authToken}`);
    }
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.upload.onprogress = (e) => {
      if (opts.onProgress && e.lengthComputable) {
        opts.onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && json?.ok) resolve(json);
        else reject(new Error(json?.error || `Upload failed (${xhr.status})`));
      } catch {
        reject(new Error('Upload failed: invalid response'));
      }
    };
    xhr.onerror = () => reject(new Error('Upload failed: network error'));
    xhr.send(file);
  });

  const url = String(data.url || '');
  if (!url.startsWith('https://res.cloudinary.com/')) throw new Error('The server did not return a Cloudinary file link.');
  return {
    url,
    publicId: String(data.publicId || ''),
    resourceType: String(data.resourceType || (file.type === 'application/pdf' ? 'raw' : 'image')),
    format: data.format ? String(data.format) : undefined,
    bytes: typeof data.bytes === 'number' ? data.bytes : file.size,
    originalName: file.name,
  };
}
