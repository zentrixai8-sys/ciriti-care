export interface QuotationSignatureInput {
  imageData: string;
  method: 'drawn' | 'uploaded';
}

export interface QuotationSignature {
  imageUrl?: string;
  imageData?: string;
  method: QuotationSignatureInput['method'];
  signedBy: string;
  signedById: string;
  signedAt: string | Date;
  recordedById?: string;
  recordedBy?: string;
}

// Crop empty margins and export a bounded PNG, preserving the actual signature.
export function signaturePng(source: CanvasImageSource, width: number, height: number): string {
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 900 / width, 400 / height);
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not prepare the signature.');
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let left = canvas.width, right = -1, top = canvas.height, bottom = -1;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const i = (y * canvas.width + x) * 4;
      if (data[i + 3] > 30 && Math.min(data[i], data[i + 1], data[i + 2]) < 220) {
        left = Math.min(left, x); right = Math.max(right, x);
        top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
    }
  }
  if (right - left < 5 || bottom - top < 2) throw new Error('The signature is empty. Please draw or upload your signature.');
  left = Math.max(0, left - 12); top = Math.max(0, top - 12);
  right = Math.min(canvas.width - 1, right + 12); bottom = Math.min(canvas.height - 1, bottom + 12);
  const output = document.createElement('canvas');
  output.width = right - left + 1; output.height = bottom - top + 1;
  const out = output.getContext('2d');
  if (!out) throw new Error('Your browser could not prepare the signature.');
  out.fillStyle = '#fff'; out.fillRect(0, 0, output.width, output.height);
  out.drawImage(canvas, left, top, output.width, output.height, 0, 0, output.width, output.height);
  const imageData = output.toDataURL('image/png');
  if (imageData.length > 270000) throw new Error('Please upload a smaller signature image.');
  return imageData;
}
