import { useId, useRef, useState, type PointerEvent } from 'react';
import { Eraser } from 'lucide-react';
import { ModuleDialog } from './ModuleDialog';

export function ServiceSignatureDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: (signature: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const instructionsId = useId();
  const pointer = useRef<number | null>(null);
  const [hasSignature, setHasSignature] = useState(false);

  const point = (event: PointerEvent<HTMLCanvasElement>) => {
    const pad = event.currentTarget;
    const bounds = pad.getBoundingClientRect();
    return [(event.clientX - bounds.left) * pad.width / bounds.width, (event.clientY - bounds.top) * pad.height / bounds.height] as const;
  };
  const start = (event: PointerEvent<HTMLCanvasElement>) => {
    if (pointer.current !== null || event.button !== 0) return;
    const pad = event.currentTarget;
    if (!hasSignature) {
      const bounds = pad.getBoundingClientRect();
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      pad.width = Math.round(bounds.width * scale);
      pad.height = Math.round(bounds.height * scale);
    }
    const ctx = pad.getContext('2d');
    if (!ctx) return;
    pointer.current = event.pointerId;
    pad.setPointerCapture(event.pointerId);
    ctx.strokeStyle = '#0f172a';
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = 2.5 * pad.width / pad.getBoundingClientRect().width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const [x, y] = point(event);
    ctx.beginPath();
    ctx.arc(x, y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y);
    setHasSignature(true);
  };
  const draw = (event: PointerEvent<HTMLCanvasElement>) => {
    if (pointer.current !== event.pointerId) return;
    const ctx = event.currentTarget.getContext('2d');
    if (!ctx) return;
    const [x, y] = point(event);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };
  const stop = (event: PointerEvent<HTMLCanvasElement>) => {
    if (pointer.current === event.pointerId) pointer.current = null;
  };
  const clear = () => {
    const pad = canvas.current;
    if (pad) pad.getContext('2d')?.clearRect(0, 0, pad.width, pad.height);
    pointer.current = null;
    setHasSignature(false);
  };

  return <ModuleDialog title="Customer signature" onClose={onCancel} footer={
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button type="button" disabled={!hasSignature} onClick={clear} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50">
        <Eraser aria-hidden="true" className="h-4 w-4" /> Clear
      </button>
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm font-semibold">Cancel</button>
        <button type="button" disabled={!hasSignature} onClick={() => { if (canvas.current) onConfirm(canvas.current.toDataURL('image/png')); }} className="min-h-11 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white disabled:opacity-50">OK</button>
      </div>
    </div>
  }>
    <p id={instructionsId} className="mb-2 text-sm text-slate-600">Sign below using your finger, stylus, or mouse.</p>
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">
      <canvas ref={canvas} aria-label="Customer signature drawing area"
        aria-describedby={instructionsId}
        className="block h-[52dvh] max-h-[28rem] w-full touch-none cursor-crosshair select-none"
        onPointerDown={start} onPointerMove={draw} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} />
    </div>
  </ModuleDialog>;
}
