// Cloudinary unsigned upload helper — works for images, PDFs and any file.
//
// Uses an UNSIGNED upload preset (no API secret needed in the browser). Configure:
//   VITE_CLOUDINARY_CLOUD_NAME   (e.g. r1xgztjm)
//   VITE_CLOUDINARY_UPLOAD_PRESET (e.g. criticare_file)
//
// Usage:
//   const { url } = await uploadToCloudinary(file);

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined;

export interface CloudinaryUploadResult {
  url: string;          // secure https URL to the stored file
  publicId: string;
  resourceType: string; // 'image' | 'raw' | 'video'
  format?: string;
  bytes?: number;
  originalName: string;
}

export const cloudinaryConfigured = () => Boolean(CLOUD_NAME && UPLOAD_PRESET);

export async function uploadToCloudinary(
  file: File,
  opts: { folder?: string; onProgress?: (percent: number) => void } = {}
): Promise<CloudinaryUploadResult> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error('Cloudinary is not configured (set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET).');
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`;
  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', UPLOAD_PRESET);
  if (opts.folder) form.append('folder', opts.folder);

  // Use XHR so we can report upload progress; falls back gracefully without it.
  const data = await new Promise<Record<string, unknown>>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint);
    xhr.upload.onprogress = (e) => {
      if (opts.onProgress && e.lengthComputable) opts.onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(json);
        else reject(new Error(json?.error?.message || `Upload failed (${xhr.status})`));
      } catch {
        reject(new Error('Upload failed: invalid response'));
      }
    };
    xhr.onerror = () => reject(new Error('Upload failed: network error'));
    xhr.send(form);
  });

  return {
    url: String(data.secure_url || data.url || ''),
    publicId: String(data.public_id || ''),
    resourceType: String(data.resource_type || ''),
    format: data.format ? String(data.format) : undefined,
    bytes: typeof data.bytes === 'number' ? data.bytes : undefined,
    originalName: file.name,
  };
}
