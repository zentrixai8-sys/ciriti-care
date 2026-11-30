import React, { useRef, useState } from 'react';
import { PenLine, Upload, Eraser, Loader2 } from 'lucide-react';
import { signaturePng, type QuotationSignatureInput } from '../../utils/quotationSignature';

export function QuotationSignatureField({ value, savedImage, onChange, signerName, disabled, onBusyChange }: {
  value: QuotationSignatureInput | null;
  savedImage?: string;
  onChange: (value: QuotationSignatureInput | null) => void;
  signerName?: string;
  disabled?: boolean;
  onBusyChange?: (busy: boolean) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef<number | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [drawingMode, setDrawingMode] = useState(false);
  const [hasInk, setHasInk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const locked = disabled || busy;
  const preview = value?.imageData || savedImage;
  const clear = () => {
    const element = canvas.current;
    if (element) element.getContext('2d')?.clearRect(0, 0, element.width, element.height);
    drawing.current = null; setHasInk(false); setError(''); onChange(null);
  };
  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return [(event.clientX - rect.left) * 900 / rect.width, (event.clientY - rect.top) * 280 / rect.height];
  };
  const finish = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (drawing.current !== event.pointerId) return;
    drawing.current = null;
    try { onChange({ imageData: signaturePng(event.currentTarget, 900, 280), method: 'drawn' }); setError(''); }
    catch (err) { setError(err instanceof Error ? err.message : 'Please draw your signature.'); }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  const upload = async (file?: File) => {
    if (!file) return;
    setError('');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('Choose a PNG, JPG or WebP image smaller than 5 MB.'); return;
    }
    setBusy(true); onBusyChange?.(true);
    const url = URL.createObjectURL(file);
    try {
      const image = new Image(); image.src = url; await image.decode();
      const imageData = signaturePng(image, image.naturalWidth, image.naturalHeight);
      onChange({ imageData, method: 'uploaded' }); setDrawingMode(false);
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not load the signature image.'); }
    finally { URL.revokeObjectURL(url); setBusy(false); onBusyChange?.(false); }
  };
  return (
    <section className="rounded-2xl border border-slate-300 bg-slate-50 p-3 sm:p-4" aria-label="Salesperson signature">
      <p className="text-sm font-bold text-slate-900">Salesperson signature <span className="text-xs font-medium text-slate-600">(optional)</span></p>
      <p className="mt-1 text-xs leading-5 text-slate-600">{signerName ? `Draw or upload the signature of ${signerName} for this quotation.` : 'Select a salesperson first, then draw or upload their signature.'}</p>
      <div className="my-3 flex flex-wrap gap-2">
        <button type="button" disabled={locked} onClick={() => { clear(); setDrawingMode(true); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 disabled:opacity-50"><PenLine className="h-4 w-4" /> Draw signature</button>
        <button type="button" disabled={locked} onClick={() => fileInput.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Upload image</button>
        {(preview || hasInk) && <button type="button" disabled={locked} onClick={clear} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold text-red-700 disabled:opacity-50"><Eraser className="h-4 w-4" /> Clear</button>}
      </div>
      <input ref={fileInput} aria-label="Upload signature image" type="file" accept="image/png,image/jpeg,image/webp" className="hidden" disabled={locked} onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
      {drawingMode ? <div className="relative overflow-hidden rounded-xl border border-dashed border-slate-400 bg-white">
        {!hasInk && <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-500">Draw here with your finger or mouse</span>}
        <canvas ref={canvas} width={900} height={280} aria-label="Draw salesperson signature" className={`block h-36 w-full touch-none ${locked ? 'pointer-events-none' : 'cursor-crosshair'}`}
          onPointerDown={(e) => {
            if (locked || drawing.current != null || (e.pointerType === 'mouse' && e.button !== 0)) return;
            e.preventDefault(); drawing.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId);
            const ctx = e.currentTarget.getContext('2d'); if (!ctx) return;
            const [x, y] = point(e); ctx.beginPath(); ctx.moveTo(x, y); ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          }}
          onPointerMove={(e) => { if (drawing.current !== e.pointerId) return; const ctx = e.currentTarget.getContext('2d'); const [x, y] = point(e); ctx?.lineTo(x, y); ctx?.stroke(); setHasInk(true); }}
          onPointerUp={finish} onPointerCancel={finish} />
      </div> : preview ? <div className="rounded-xl border border-slate-200 bg-white p-3"><img src={preview} alt="Signature preview" className="mx-auto h-24 max-w-full object-contain" /></div> : null}
      {value && <p className="mt-2 text-xs font-semibold text-emerald-700">Signature ready for the PDF.</p>}
      {error && <p role="alert" className="mt-2 text-xs font-medium text-red-700">{error}</p>}
    </section>
  );
}
