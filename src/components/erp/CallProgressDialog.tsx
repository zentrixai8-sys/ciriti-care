import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowLeft, Camera, Check, CheckCircle2, ChevronDown, Download, Eraser, FileText, Loader2, MapPin, Package,
  Hospital, PenLine, Phone, Plus, Receipt, Share2, Trash2, Upload,
} from 'lucide-react';
import { erpApi, fmtDate, fmtMoney, type CallRecord } from './erpApi';
import { ModuleDialog, moduleField } from './ModuleDialog';
import { AddSerialInline } from './AddSerialInline';
import { CallLookup } from './CallLookup';
import { ServiceSignatureDialog } from './ServiceSignatureDialog';
import { CallEquipmentDetails } from './CallEquipmentDetails';
import { resolveServerFileUrl, uploadToCloudinary } from '../../utils/cloudinary';
import { createServiceClosurePdf, downloadServiceEstimatePdf, type EstimateLineItem } from './serviceEstimatePdf';

type Mode = 'choose' | 'phone' | 'schedule' | 'visit_planned' | 'onsite' | 'close_onsite' | 'material';
// Matches the cap the server applies to workflow.proof.extraPhotoUrls.
const MAX_EQUIPMENT_PHOTOS = 8;
const estimateFieldLabel = 'truncate text-[10px] font-bold uppercase tracking-wide text-slate-500';
const serviceStatusOptions = [
  { value: 'phone', label: 'Closed Over the Call', icon: Phone },
  { value: 'schedule', label: 'Plan Onsite Visit', icon: MapPin },
] as const;
const reportChargeFields = [
  { key: 'charges', label: 'Spare charges' },
  { key: 'labourCharges', label: 'Service charges' },
  { key: 'otherCharges', label: 'Other charges' },
] as const;

export function CallProgressDialog({ call, userId, inline = false, standalone = false, onClose, onSaved }: { call: CallRecord; userId?: string; inline?: boolean; standalone?: boolean; onClose: () => void; onSaved: (acceptedCall?: CallRecord) => void }) {
  const canUpdate = !!call.canUpdate && call.assignmentStatus !== 'pending_acceptance';
  const dialNumber = call.phone?.trim().replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
  const isPendingAcceptance = call.assignmentStatus === 'pending_acceptance' && (!userId || String(call.pendingAssigneeId || '') === String(userId));
  const wf = call.workflow || {};
  const materialStatus = wf.materialRequest?.status;
  const waitingForMaterial = materialStatus === 'Pending' || materialStatus === 'Requested';
  const awaitingReceipt = materialStatus === 'Issued';
  const materialInProgress = waitingForMaterial || awaitingReceipt;
  const readyToClose = Boolean(wf.estimate?.preparedAt || materialStatus === 'Received' || wf.proof || wf.signature);
  const initialMode: Mode = call.status === 'Resolved' ? 'close_onsite'
    : materialInProgress || (!materialStatus && wf.estimate?.materialRequired) ? 'material'
    : readyToClose ? 'close_onsite'
      : wf.observation?.problemObserved ? 'onsite'
        : wf.onsite?.visitDate ? 'visit_planned' : 'choose';

  const [mode, setMode] = useState<Mode>(initialMode);
  const [statusOpen, setStatusOpen] = useState(false);
  const statusOptionsId = useId();
  const statusTrigger = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingMedia, setEditingMedia] = useState(false);
  const [error, setError] = useState('');
  const inlineHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (inline || standalone) inlineHeading.current?.focus(); }, [inline, standalone]);

  // Phone closure state
  const [phoneNote, setPhoneNote] = useState(wf.phone?.resolutionNote || call.notes || '');

  // Onsite + Estimate state
  const [visitDate, setVisitDate] = useState(wf.onsite?.visitDate || call.scheduledDate || new Date().toISOString().slice(0, 10));
  const [visitTime, setVisitTime] = useState(wf.onsite?.visitTime || call.taskTime || '10:00');
  const [plannedVisit, setPlannedVisit] = useState(wf.onsite);
  const [problemObserved, setProblemObserved] = useState(wf.observation?.problemObserved || '');
  const [estimateItems, setEstimateItems] = useState<(Omit<EstimateLineItem, 'rate'> & { rate: string })[]>(
    wf.estimate?.items?.length ? wf.estimate.items.map(item => ({ ...item, rate: item.rate ? String(item.rate) : '' })) : [{ name: '', qty: 1, rate: '', gstPercent: 18 }]
  );
  const [estimateNotes, setEstimateNotes] = useState(wf.estimate?.details || '');

  // Material request state
  const [materialItems, setMaterialItems] = useState(() =>
    (wf.materialRequest?.items?.length ? wf.materialRequest.items : [{ name: '', qty: 1, note: '' }])
      .map(item => ({ ...item, rowId: crypto.randomUUID() }))
  );
  const [materialNote, setMaterialNote] = useState(wf.materialRequest?.note || '');

  // Onsite closure state (Photo + Signature + Report)
  const [photoProofUrl, setPhotoProofUrl] = useState(wf.proof?.photoUrl || '');
  const [extraPhotoUrls, setExtraPhotoUrls] = useState<string[]>(wf.proof?.extraPhotoUrls || []);
  const [signatureUrl, setSignatureUrl] = useState(wf.signature?.signatureUrl || '');
  const [signedByName, setSignedByName] = useState(wf.signature?.signedByName || call.contactPerson || call.customerName || '');
  const [closureNote, setClosureNote] = useState(wf.report?.closureNote || '');
  const [defectiveComponents, setDefectiveComponents] = useState(wf.report?.defectiveComponents || '');
  const [replacedComponents, setReplacedComponents] = useState(wf.report?.replacedComponents || '');
  const [engineerRemarks, setEngineerRemarks] = useState(wf.report?.engineerRemarks || '');
  const [reportCharges, setReportCharges] = useState(() => ({
    charges: String(wf.report?.charges ?? wf.estimate?.spareCharges ?? call.charges ?? ''),
    labourCharges: String(wf.report?.labourCharges ?? wf.estimate?.labourCharges ?? call.labourCharges ?? ''),
    otherCharges: String(wf.report?.otherCharges ?? wf.estimate?.otherCharges ?? call.otherCharges ?? ''),
  }));
  const reportDetails = {
    defectiveComponents, replacedComponents, engineerRemarks,
    charges: reportCharges.charges === '' ? undefined : Number(reportCharges.charges),
    labourCharges: reportCharges.labourCharges === '' ? undefined : Number(reportCharges.labourCharges),
    otherCharges: reportCharges.otherCharges === '' ? undefined : Number(reportCharges.otherCharges),
  };
  const [signaturePadOpen, setSignaturePadOpen] = useState(false);

  const namedEstimateItems = estimateItems.filter(item => item.name.trim()).map(item => ({
    ...item,
    rate: Math.max(0, Number(item.rate) || 0),
  }));
  const spareCharges = Math.round(namedEstimateItems.reduce(
    (sum, it) => sum + it.qty * it.rate * (1 + it.gstPercent / 100),
    0
  ) * 100) / 100;
  const estimateCharges = {
    labourCharges: Number(reportCharges.labourCharges),
    otherCharges: Number(reportCharges.otherCharges),
  };
  const estimateTotal = spareCharges + Object.values(estimateCharges).reduce((total, amount) => total + Math.round(amount * 100) / 100, 0);
  const invalidEstimateCharges = Object.values(estimateCharges).some(amount => !Number.isFinite(amount) || amount < 0 || amount > 999999999);

  const uploadPhoto = async (file?: File) => {
    if (!file) return;
    setUploading(true); setError('');
    try {
      const up = await uploadToCloudinary(file, { folder: 'service-proof' });
      if (up.url) setPhotoProofUrl(up.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  // Several shots at once: the engineer picks or takes them in one go, and the batch is
  // uploaded together so a slow connection does not make them wait photo by photo.
  const uploadExtraPhotos = async (files?: FileList | null) => {
    const picked = [...(files || [])];
    if (!picked.length) return;
    const room = MAX_EQUIPMENT_PHOTOS - extraPhotoUrls.length;
    if (room <= 0) {
      setError(`You can attach up to ${MAX_EQUIPMENT_PHOTOS} equipment photos.`);
      return;
    }
    setUploading(true); setError('');
    try {
      const uploaded = await Promise.all(picked.slice(0, room).map((file) => uploadToCloudinary(file, { folder: 'service-proof' })));
      const urls = uploaded.map((up) => up.url).filter(Boolean) as string[];
      if (urls.length) setExtraPhotoUrls((current) => [...current, ...urls].slice(0, MAX_EQUIPMENT_PHOTOS));
      if (picked.length > room) setError(`Only ${room} more photo${room === 1 ? '' : 's'} could be attached.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const uploadSignature = async (signature: string) => {
    if (!signature.startsWith('data:image/')) return signature;
    const response = await fetch(signature);
    const file = new File([await response.blob()], 'customer-signature.png', { type: 'image/png' });
    return (await uploadToCloudinary(file, { folder: 'service-signatures' })).url;
  };

  const saveReportMedia = async () => {
    if (!call._id || busy || uploading) return;
    const photo = photoProofUrl !== wf.proof?.photoUrl ? photoProofUrl : '';
    const signature = signatureUrl !== (wf.signature?.signatureUrl || '') ? signatureUrl : '';
    const extrasChanged = extraPhotoUrls.join() !== (wf.proof?.extraPhotoUrls || []).join();
    if (!photo && !signature && !extrasChanged) {
      setError('Upload a new machine photo, add equipment photos or draw the customer signature.');
      return;
    }
    setBusy(true); setError('');
    try {
      const { row } = await erpApi.updateServiceReportMedia(call._id, {
        photoProofUrl: photo || undefined,
        extraPhotoUrls: extrasChanged ? extraPhotoUrls : undefined,
        signatureUrl: signature ? await uploadSignature(signature) : undefined,
        signedByName,
      });
      setPhotoProofUrl(row.workflow?.proof?.photoUrl || '');
      setExtraPhotoUrls(row.workflow?.proof?.extraPhotoUrls || []);
      setSignatureUrl(row.workflow?.signature?.signatureUrl || '');
      setEditingMedia(false);
      onSaved(row);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the report attachments.');
    } finally {
      setBusy(false);
    }
  };

  const closeOverPhone = async () => {
    if (!call._id || busy || uploading) return;
    setBusy(true); setError('');
    try {
      await erpApi.updateServiceCallStage(call._id, {
        stage: 'closed_remote',
        resolutionNote: phoneNote || 'Resolved over phone call',
      });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to close call.');
    } finally {
      setBusy(false);
    }
  };

  const scheduleVisit = async () => {
    if (!call._id || busy) return;
    if (!visitDate || !visitTime) {
      setError('Select a visit date and time.');
      return;
    }
    setBusy(true); setError('');
    try {
      const { row } = await erpApi.updateServiceCallStage(call._id, {
        stage: 'onsite_planned',
        visitDate,
        visitTime,
      });
      setPlannedVisit(row.workflow?.onsite);
      setMode('visit_planned');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not schedule the visit.');
    } finally {
      setBusy(false);
    }
  };

  const saveOnsiteAndEstimate = async (next: 'close_onsite' | 'material' = 'close_onsite') => {
    if (!call._id || busy) return;
    if (!problemObserved.trim()) {
      setError('Describe the problem identified onsite.');
      return;
    }
    if (invalidEstimateCharges) {
      setError('Enter valid non-negative estimate charges.');
      return;
    }
    setBusy(true); setError('');
    try {
      await erpApi.updateServiceCallStage(call._id, {
        stage: 'estimate',
        problemObserved,
        estimateRequired: namedEstimateItems.length > 0 || estimateTotal > 0,
        estimateItems: namedEstimateItems,
        estimateCharges,
        estimateDetails: estimateNotes,
        materialRequired: next === 'material',
      });
      setReportCharges(current => ({ ...current, charges: String(spareCharges) }));
      setMode(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save onsite visit & estimate.');
    } finally {
      setBusy(false);
    }
  };

  const confirmMaterialReceipt = async () => {
    if (!call._id || busy) return;
    setBusy(true); setError('');
    try {
      const { row } = await erpApi.updateServiceCallStage(call._id, { stage: 'material_received' });
      setMode('close_onsite');
      onSaved(row);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not confirm material receipt.');
    } finally {
      setBusy(false);
    }
  };

  const submitMaterialRequest = async () => {
    if (!call._id || busy) return;
    const cleanMats = materialItems.filter(item => item.name.trim()).map(({ name, qty, note }) => ({ name, qty, note }));
    if (!cleanMats.length) {
      setError('Add at least one required material / spare part.');
      return;
    }
    setBusy(true); setError('');
    try {
      await erpApi.updateServiceCallStage(call._id, {
        stage: 'pending',
        pendingReason: 'Material Required',
        materialItems: cleanMats,
        pendingNote: materialNote,
      });
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send material request to Store.');
    } finally {
      setBusy(false);
    }
  };

  const closeWithProofAndSignature = async () => {
    if (!call._id || busy || uploading) return;
    if (reportChargeFields.some(({ key }) => {
      const amount = reportDetails[key];
      return amount !== undefined && (!Number.isFinite(amount) || amount < 0 || amount > 999999999);
    })) {
      setError('Enter valid non-negative report charges.');
      return;
    }
    const sig = signatureUrl;
    if (!photoProofUrl) {
      setError('Please capture/upload job photo proof before closing.');
      return;
    }
    if (!sig) {
      setError('Please capture customer signature before closing.');
      return;
    }
    setBusy(true); setError('');
    try {
      const uploadedSig = await uploadSignature(sig);
      const { row } = await erpApi.updateServiceCallStage(call._id, {
        stage: 'closed',
        photoProofUrl,
        extraPhotoUrls,
        signatureUrl: uploadedSig,
        signedByName,
        ...reportDetails,
        closureNote: closureNote || 'Service completed onsite with photo & signature.',
      });
      setSignatureUrl(row.workflow?.signature?.signatureUrl || uploadedSig);
      onSaved(row);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not close call.');
    } finally {
      setBusy(false);
    }
  };

  const savedPdfUrl = call.servicePdf ? resolveServerFileUrl(call.servicePdf.includes('/') ? call.servicePdf : `servicePdf/${call.servicePdf}`) : '';
  const shareReportToClient = async (action: 'preview' | 'download' | 'share' = 'share') => {
    if (busy || uploading) return;
    const useSavedPdf = !!savedPdfUrl && !wf.report?.closedAt && !wf.phone?.closedAt
      && wf.estimate?.spareCharges === undefined && action !== 'share';
    if (useSavedPdf && action === 'preview') {
      window.open(savedPdfUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const preview = action === 'preview' ? window.open('about:blank', '_blank') : null;
    if (preview) preview.opener = null;
    const sig = signatureUrl;
    setBusy(true); setError('');
    try {
      const pdf = useSavedPdf ? await fetch(savedPdfUrl).then(async response => {
        if (!response.ok) throw new Error('Could not download the saved report PDF.');
        return { blob: await response.blob(), filename: `Service-Report-${call._id?.slice(-4) || 'saved'}.pdf` };
      }) : await createServiceClosurePdf(call, {
        ...(call.status === 'Resolved' ? {} : reportDetails),
        problemObserved,
        closureNote,
        photoUrl: photoProofUrl,
        extraPhotoUrls,
        signatureUrl: sig,
        signedByName,
      });
      const url = URL.createObjectURL(pdf.blob);
      if (preview) preview.location.replace(url);
      else {
        const link = document.createElement('a');
        link.href = url;
        link.download = pdf.filename;
        link.click();
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      preview?.close();
      setError(err instanceof Error ? err.message : 'Could not generate the service report.');
      return;
    } finally {
      setBusy(false);
    }
    if (action !== 'share') return;
    const text = `Criti Care Service Report - ${call.customerName}\nEquipment: ${call.equipmentName} (${call.serialNumber || 'N/A'})\nStatus: ${call.status}\nSummary: ${closureNote || wf.phone?.resolutionNote || call.notes || call.description}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Criti Care Service Report', text }); } catch { /* ignore */ }
    } else if (call.phone) {
      const digits = call.phone.replace(/\D/g, '');
      if (digits.length >= 10) {
        window.open(`https://wa.me/${digits.length === 10 ? '91' + digits : digits}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
      }
    }
  };

  const title = call.status === 'Resolved' ? 'Closed Service Call' : canUpdate ? 'Update progress' : 'Service Request Details';
  const closedAt = wf.report?.closedAt || wf.phone?.closedAt;
  const closedDetails = [
    ['Ticket ID', call._id],
    ['Raised by', call.createdByName],
    ['Raised on', call.ticketRaisedAt || (call.source === 'servicetasks' ? undefined : call.createdAt)],
    ['Assigned to', call.assignedTo],
    ['Closed by', wf.report?.closedBy || wf.phone?.closedBy],
    ['Scheduled visit', [fmtDate(wf.onsite?.visitDate || call.scheduledDate), wf.onsite?.visitTime || call.taskTime].filter(Boolean).join(' ')],
    ['Closed on', closedAt],
    ['Priority', call.priority],
    ['Category', call.category],
    ['Customer address', call.customerAddress],
    ['Customer email', call.customerEmail],
    ...reportChargeFields.map(({ key, label }) => {
      const amount = wf.report?.[key] ?? call[key];
      return [label, amount == null ? undefined : fmtMoney(amount)];
    }),
    ['Defective components', wf.report?.defectiveComponents],
    ['Replaced components', wf.report?.replacedComponents],
    ['Engineer remarks', wf.report?.engineerRemarks],
  ].map(([label, value]) => ({
    label,
    value: value && (label === 'Raised on' || label === 'Closed on')
      ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
      : value,
  })).filter(detail => detail.value && detail.value !== '—');
  const footer = (
    <>
      {error && <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-800">{error}</p>}
      <div className="flex justify-end">
        <button type="button" disabled={busy || uploading} onClick={onClose} className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold disabled:opacity-50">
          {inline ? 'Back to details' : 'Close'}
        </button>
      </div>
    </>
  );
  const content = (
      <div className={standalone ? 'space-y-5 text-sm' : 'space-y-4 text-xs'}>
        {/* Call Info */}
        <section className={standalone ? 'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6' : inline ? 'rounded-xl bg-slate-50 px-3 py-2' : 'rounded-2xl border border-slate-200 bg-white p-3.5'}>
          <div className="flex items-start justify-between gap-2">
            <div className={standalone ? 'flex min-w-0 items-start gap-3 sm:gap-4' : undefined}>
              {standalone && <span className="hidden shrink-0 rounded-xl bg-slate-100 p-3 text-slate-700 sm:inline-flex">
                <Hospital aria-hidden="true" className="h-5 w-5" />
              </span>}
              <div className="min-w-0">
              {!inline && <>
                <h3 className={standalone ? 'break-words text-xl font-bold tracking-tight text-slate-900 sm:text-2xl' : 'text-sm font-bold text-slate-900'}>{call.customerName}</h3>
                <p className="mt-0.5 font-semibold text-slate-700">{call.equipmentName} {call.serialNumber ? `· S/N: ${call.serialNumber}` : ''}</p>
                {!call.serialNumber && canUpdate && call._id && (
                  <div className="mt-1.5">
                    <AddSerialInline
                      label="Add missing S/N"
                      onSave={async (sn) => {
                        const { row } = await erpApi.updateServiceCallSerialNumber(call._id!, sn);
                        onSaved(row);
                      }}
                    />
                  </div>
                )}
              </>}
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-slate-500">
                {call.contactPerson && <span>{call.contactPerson}</span>}
                {dialNumber && /\d/.test(dialNumber) ? (
                  <a
                    href={`tel:${dialNumber}`}
                    aria-label={`Call ${call.phone}`}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-1.5 font-medium text-emerald-700 hover:bg-emerald-50 hover:underline focus-visible:outline-2 focus-visible:outline-emerald-600"
                  >
                    <Phone aria-hidden="true" className="h-4 w-4 shrink-0" />
                    {call.phone}
                  </a>
                ) : call.phone && <span>{call.phone}</span>}
              </p>
              </div>
            </div>
            {!inline && <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full font-bold ${standalone ? 'px-3 py-1.5 text-xs' : 'px-2.5 py-0.5 text-[10px]'} ${call.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
              {standalone && call.status === 'Resolved' && <CheckCircle2 aria-hidden="true" className="h-4 w-4" />}
              {call.status}
            </span>}
          </div>
          {standalone ? <div className="mt-3 border-t border-slate-200 pt-4">
            <h4 className="text-xs font-semibold text-slate-600">Reported issue</h4>
            <p className="mt-1 whitespace-pre-wrap break-words text-slate-900">{call.description}</p>
          </div> : <p className="mt-2 rounded-lg bg-slate-50 p-2 text-slate-700"><b>Issue:</b> {call.description}</p>}
        </section>

        {/* Pending Acceptance Banner */}
        {isPendingAcceptance && !canUpdate && (
          <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-3">
            <div>
              <p className="text-xs font-bold text-amber-950">Assignment Pending Your Acceptance</p>
              <p className="mt-1 text-xs text-amber-900">Admin has assigned this service call to you. Accept to start working on it or decline if unavailable.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  if (!call._id || busy) return;
                  setBusy(true); setError('');
                  try { const { row } = await erpApi.acceptServiceAssignment(call._id, 'accepted'); onSaved(row); }
                  catch (e) { setError(e instanceof Error ? e.message : 'Could not accept assignment.'); }
                  finally { setBusy(false); }
                }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                Accept Call
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  if (!call._id || busy) return;
                  setBusy(true); setError('');
                  try { await erpApi.acceptServiceAssignment(call._id, 'declined'); onSaved(); }
                  catch (e) { setError(e instanceof Error ? e.message : 'Could not decline assignment.'); }
                  finally { setBusy(false); }
                }}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
              >
                Decline
              </button>
            </div>
          </section>
        )}

        {/* Store Material Status Banner */}
        {materialStatus && (
          <div className={`rounded-xl border p-3 ${materialStatus === 'Received' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
            <p className="font-bold">
              {awaitingReceipt
                ? 'Store has issued the material. Confirm receipt after you receive it.'
                : waitingForMaterial ? 'Material request sent. Waiting for Store to issue the items.' : 'Material received.'}
            </p>
            {awaitingReceipt && canUpdate && userId && String(call.assignedToId) === String(userId) && call.status !== 'Resolved' && (
              <button type="button" disabled={busy} onClick={() => void confirmMaterialReceipt()}
                className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 font-bold text-white disabled:opacity-50">
                <CheckCircle2 aria-hidden="true" className="h-4 w-4" /> Material Received
              </button>
            )}
            {wf.materialRequest?.items?.length ? (
              <p className="mt-1 text-[11px]">
                Items: {wf.materialRequest.items.map((i) => `${i.name} (x${i.qty})`).join(', ')}
              </p>
            ) : null}
          </div>
        )}

        {canUpdate && (!materialInProgress || editingMedia) && (call.status !== 'Resolved' || editingMedia) && (
          <>
            {(mode === 'choose' || mode === 'phone' || (mode === 'schedule' && !plannedVisit)) && (
              <section className="min-w-0 space-y-2" onKeyDown={event => {
                if (event.key !== 'Escape' || !statusOpen) return;
                event.preventDefault();
                event.stopPropagation();
                setStatusOpen(false);
                statusTrigger.current?.focus({ preventScroll: true });
              }}>
                <h4 className="text-sm font-bold text-slate-900">Service Status</h4>
                <button
                  ref={statusTrigger}
                  type="button"
                  disabled={busy}
                  aria-expanded={statusOpen}
                  aria-controls={statusOptionsId}
                  onClick={() => setStatusOpen(open => !open)}
                  className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-slate-300 bg-white px-3 py-2 text-left text-sm font-semibold text-slate-900 focus-visible:outline-2 focus-visible:outline-amber-600 disabled:opacity-50"
                >
                  {serviceStatusOptions.find(option => option.value === mode)?.label || 'Select service status'}
                  <ChevronDown aria-hidden="true" className={'h-4 w-4 shrink-0 text-slate-600' + (statusOpen ? ' rotate-180' : '')} />
                </button>
                <div id={statusOptionsId} hidden={!statusOpen} role="group" aria-label="Service status options" className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
                  {serviceStatusOptions.map(({ value, label, icon: Icon }) => (
                    <button
                      key={value}
                      type="button"
                      disabled={busy}
                      aria-pressed={mode === value}
                      onClick={() => {
                        setError('');
                        setMode(value);
                        setStatusOpen(false);
                        statusTrigger.current?.focus({ preventScroll: true });
                      }}
                      className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-600 aria-pressed:bg-amber-50"
                    >
                      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                      <span className="min-w-0 flex-1">{label}</span>
                      {mode === value && <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-700" />}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {mode === 'schedule' && (
              <form onSubmit={(e) => { e.preventDefault(); void scheduleVisit(); }} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <h4 className="font-bold text-slate-900">Schedule Onsite Visit</h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="min-w-0 font-semibold text-slate-700">Visit Date<input required type="date" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} className={moduleField} /></label>
                  <label className="min-w-0 font-semibold text-slate-700">Visit Time<input required type="time" value={visitTime} onChange={(e) => setVisitTime(e.target.value)} className={moduleField} /></label>
                </div>
                {plannedVisit && <button type="button" disabled={busy} onClick={() => { setError(''); setMode('visit_planned'); }} className="mr-2 min-h-11 rounded-xl border border-slate-300 px-4 font-bold text-slate-800">Cancel</button>}
                <button type="submit" disabled={busy} className="min-h-11 w-full rounded-xl bg-slate-900 px-4 font-bold text-white disabled:opacity-50 sm:w-auto">
                  {busy ? 'Saving...' : 'Save Visit Schedule'}
                </button>
              </form>
            )}

            {mode === 'visit_planned' && (
              <div className="space-y-3 rounded-2xl border border-sky-200 bg-white p-4">
                <h4 className="flex items-center gap-2 font-bold text-slate-900"><MapPin className="h-4 w-4" /> Onsite Visit Scheduled</h4>
                <p className="text-slate-700">{fmtDate(plannedVisit?.visitDate)} {plannedVisit?.visitTime}</p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button type="button" onClick={() => setMode('onsite')} className="min-h-11 rounded-xl bg-slate-900 px-4 font-bold text-white">Identify Problem &amp; Prepare Estimate</button>
                  <button type="button" onClick={() => setMode('schedule')} className="min-h-11 rounded-xl border border-slate-300 px-4 font-bold text-slate-800">Reschedule</button>
                </div>
              </div>
            )}

            {mode === 'phone' && (
              <div className="space-y-3 rounded-2xl border border-emerald-200 bg-white p-4">
                <h4 className="font-bold text-slate-900">Close Over Phone</h4>
                <textarea
                  rows={3}
                  value={phoneNote}
                  onChange={(e) => setPhoneNote(e.target.value)}
                  aria-label="Phone resolution details"
                  placeholder="Enter phone resolution details..."
                  className={moduleField}
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void closeOverPhone()}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 font-bold text-white hover:bg-emerald-800 disabled:opacity-50 sm:w-auto"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  Close Ticket Over Phone
                </button>
              </div>
            )}

            {mode === 'onsite' && (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <h4 className="font-bold text-slate-900">Identify Problem &amp; Prepare Estimate</h4>
                {plannedVisit?.visitDate && <p className="text-slate-600">Visit scheduled for {fmtDate(plannedVisit.visitDate)} {plannedVisit.visitTime}</p>}
                <label className="block font-semibold text-slate-700">
                  Problem Observed Onsite *
                  <textarea rows={2} value={problemObserved} onChange={(e) => setProblemObserved(e.target.value)} placeholder="Describe fault / observation..." className={moduleField} />
                </label>

                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">Estimate Items (Optional)</span>
                    <button
                      type="button"
                      onClick={() => setEstimateItems([...estimateItems, { name: '', qty: 1, rate: '', gstPercent: 18 }])}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white"
                    >
                      <Plus className="h-3 w-3" /> Add Item
                    </button>
                  </div>
                  {/* Each box is captioned, because the numbers typed here become the
                      quotation and a bare row of inputs does not say which is which. */}
                  {estimateItems.map((it, idx) => (
                    <div key={idx} className="grid grid-cols-6 items-end gap-2 sm:grid-cols-12">
                      <label className="col-span-6 grid min-w-0 gap-0.5 sm:col-span-5">
                        <span className={estimateFieldLabel}>Part / Service</span>
                        <input value={it.name} onChange={(e) => { const n = [...estimateItems]; n[idx].name = e.target.value; setEstimateItems(n); }} placeholder="Part / Service" className="min-w-0 min-h-11 rounded-lg border border-slate-200 bg-white px-2" />
                      </label>
                      <label className="col-span-2 grid min-w-0 gap-0.5">
                        <span className={estimateFieldLabel}>Qty</span>
                        <input type="number" inputMode="numeric" min={1} value={it.qty} onChange={(e) => { const n = [...estimateItems]; n[idx].qty = Math.max(1, Number(e.target.value) || 1); setEstimateItems(n); }} placeholder="1" className="min-w-0 min-h-11 rounded-lg border border-slate-200 bg-white px-2 text-center" />
                      </label>
                      <label className="col-span-2 grid min-w-0 gap-0.5">
                        <span className={estimateFieldLabel}>Amount ₹</span>
                        <input type="number" inputMode="decimal" min={0} step="any" value={it.rate} onChange={(e) => { const n = [...estimateItems]; n[idx].rate = e.target.value; setEstimateItems(n); }} placeholder="0" className="min-w-0 min-h-11 rounded-lg border border-slate-200 bg-white px-2" />
                      </label>
                      <label className="col-span-2 grid min-w-0 gap-0.5">
                        <span className={estimateFieldLabel}>GST %</span>
                        <input type="number" inputMode="decimal" min={0} max={28} value={it.gstPercent} onChange={(e) => { const n = [...estimateItems]; n[idx].gstPercent = Math.max(0, Number(e.target.value) || 0); setEstimateItems(n); }} placeholder="18" className="min-w-0 min-h-11 rounded-lg border border-slate-200 bg-white px-2" />
                      </label>
                      <button type="button" aria-label="Remove estimate item" onClick={() => setEstimateItems(estimateItems.filter((_, i) => i !== idx))} className="col-span-6 flex min-h-11 sm:col-span-1 items-center justify-center rounded-lg bg-rose-50 text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  ))}
                  <div className="grid gap-2 border-t border-slate-200 pt-2 sm:grid-cols-3">
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-2 py-2 sm:block">
                      <p className="font-semibold text-slate-700">Spare Charges</p>
                      <p className="font-bold text-slate-900 sm:mt-1">{fmtMoney(spareCharges)}</p>
                    </div>
                    {reportChargeFields.slice(1).map(({ key, label }) => (
                      <label key={key} className="grid gap-1 font-semibold text-slate-700">
                        {label} (₹)
                        <input type="number" min={0} step="0.01" inputMode="decimal" placeholder="0" value={reportCharges[key]}
                          onChange={event => setReportCharges(current => ({ ...current, [key]: event.target.value }))}
                          className="min-h-11 min-w-0 rounded-lg border border-slate-300 bg-white px-2 font-normal text-slate-900" />
                      </label>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="font-bold text-slate-800">Estimated Total: {fmtMoney(estimateTotal)}</span>
                    <button
                      type="button"
                      disabled={invalidEstimateCharges}
                      onClick={() => void downloadServiceEstimatePdf(call, { problemObserved, items: namedEstimateItems, notes: estimateNotes, ...estimateCharges })}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
                    >
                      <Receipt className="h-3.5 w-3.5" /> Download Estimate PDF
                    </button>
                  </div>
                  <input value={estimateNotes} onChange={(e) => setEstimateNotes(e.target.value)} placeholder="Estimate remarks / terms..." className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2" />
                </div>

                <div className="grid gap-2 sm:flex sm:flex-wrap sm:justify-between">
                  <button type="button" disabled={busy} onClick={() => void saveOnsiteAndEstimate('material')} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 font-bold text-amber-800">
                    <Package className="h-3.5 w-3.5" /> Material Required (Store)
                  </button>
                  <button type="button" disabled={busy} onClick={() => void saveOnsiteAndEstimate()} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-slate-900 px-4 font-bold text-white hover:bg-black disabled:opacity-50">
                    {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                    Save Estimate & Continue
                  </button>
                </div>
              </div>
            )}

            {mode === 'material' && (
              <div className="space-y-3 rounded-2xl border border-amber-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900">Request Material from Store</h4>
                    <p className="text-[11px] text-slate-500">Store will receive this request. Confirm receipt after Store issues the material to continue.</p>
                  </div>
                  <button type="button" onClick={() => setMaterialItems([...materialItems, { rowId: crypto.randomUUID(), name: '', qty: 1, note: '' }])} className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white">
                    <Plus className="h-3 w-3" /> Add Item
                  </button>
                </div>
                {materialItems.map((m, idx) => (
                    <div key={m.rowId} className="grid grid-cols-6 items-end gap-2 sm:grid-cols-12">
                    <div className="col-span-6 min-w-0">
                      <CallLookup label="Spare part / material" value={m.name} disabled={busy} maxLength={200} allowManualEntry
                        load={erpApi.callMaterials}
                        onChange={name => setMaterialItems(items => items.map(item => item.rowId === m.rowId ? { ...item, name } : item))}
                        onSelect={part => setMaterialItems(items => items.map(item => item.rowId === m.rowId ? { ...item, name: part.name } : item))}
                        placeholder="Search or type a material name"
                        emptyText="No matching Store material. You can keep the name you typed."
                        optionLabel={part => [part.name, part.sku].filter(Boolean).join(', ')}
                        renderOption={part => <>
                          <span className="block break-words text-sm font-semibold text-slate-900">{part.name}</span>
                          <span className="block text-xs text-slate-600">{[part.sku, part.unit].filter(Boolean).join(' · ')}</span>
                        </>} />
                    </div>
                    <input type="number" aria-label="Material quantity" inputMode="numeric" min={1} value={m.qty} onChange={(e) => { const n = [...materialItems]; n[idx].qty = Math.max(1, Number(e.target.value) || 1); setMaterialItems(n); }} placeholder="Qty" className="col-span-2 min-w-0 min-h-11 rounded-lg border border-slate-200 px-2 text-center" />
                    <input value={m.note || ''} onChange={(e) => { const n = [...materialItems]; n[idx].note = e.target.value; setMaterialItems(n); }} placeholder="Spec / note" className="col-span-4 min-w-0 min-h-11 sm:col-span-3 rounded-lg border border-slate-200 px-2" />
                    <button type="button" aria-label="Remove material item" onClick={() => setMaterialItems(materialItems.filter((_, i) => i !== idx))} className="col-span-6 flex min-h-11 sm:col-span-1 items-center justify-center rounded-lg bg-rose-50 text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
                <input value={materialNote} onChange={(e) => setMaterialNote(e.target.value)} placeholder="Urgency / store remark..." className={moduleField} />
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" disabled={busy} onClick={() => { setError(''); setMode('onsite'); }} className="min-h-11 rounded-xl border border-slate-300 px-4 font-bold">Back</button>
                  <button type="button" disabled={busy} onClick={() => void submitMaterialRequest()} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-amber-600 px-4 font-bold text-white hover:bg-amber-700 disabled:opacity-50">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />}
                    Send Material Request to Store
                  </button>
                </div>
              </div>
            )}

            {(mode === 'close_onsite' || editingMedia) && (
              <div className="space-y-3 rounded-2xl border border-teal-200 bg-white p-4">
                {!editingMedia && !materialStatus && wf.estimate?.preparedAt && (
                  <button type="button" disabled={busy || uploading} onClick={() => { setError(''); setMode('onsite'); }}
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 px-3 font-semibold text-slate-700 hover:bg-slate-50">
                    <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Back to Estimate
                  </button>
                )}
                <h4 className="font-bold text-slate-900">{editingMedia ? 'Report Attachments' : 'Final Closure: Photo Proof, Signature & Report'}</h4>
                {!editingMedia && (namedEstimateItems.length > 0 || estimateTotal > 0) && (
                  <button type="button" onClick={() => void downloadServiceEstimatePdf(call, { estimateNo: wf.estimate?.estimateNo, problemObserved, items: namedEstimateItems, notes: estimateNotes, ...estimateCharges })} className="min-h-11 rounded-xl border border-slate-300 px-3 font-bold text-slate-800">Download Estimate PDF</button>
                )}
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">1. Job Photo Proof *</label>
                  {/* Two separate pickers: the camera one opens the phone camera straight away,
                      the other reaches photos already taken on site. */}
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3 font-bold text-white hover:bg-black">
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                      {photoProofUrl ? 'Retake' : 'Take Photo'}
                      <input type="file" accept="image/*" capture="environment" disabled={busy || uploading} className="hidden" onChange={(e) => { void uploadPhoto(e.target.files?.[0]); e.currentTarget.value = ''; }} />
                    </label>
                    <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 font-bold text-slate-800 hover:bg-slate-100">
                      <Upload className="h-4 w-4" />
                      {photoProofUrl ? 'Change Photo' : 'Upload Photo'}
                      <input type="file" accept="image/*" disabled={busy || uploading} className="hidden" onChange={(e) => { void uploadPhoto(e.target.files?.[0]); e.currentTarget.value = ''; }} />
                    </label>
                    {photoProofUrl && <img src={resolveServerFileUrl(photoProofUrl)} alt="Job proof" className="h-14 w-20 rounded-lg border border-slate-200 object-cover" />}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <label className="font-semibold text-slate-700">Equipment Photos (Optional)</label>
                    <span className="text-[11px] font-semibold text-slate-500">{extraPhotoUrls.length}/{MAX_EQUIPMENT_PHOTOS}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 font-bold text-slate-800 hover:bg-slate-100 ${extraPhotoUrls.length >= MAX_EQUIPMENT_PHOTOS ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
                      <Camera className="h-4 w-4" /> Take
                      <input type="file" accept="image/*" capture="environment" disabled={busy || uploading || extraPhotoUrls.length >= MAX_EQUIPMENT_PHOTOS} className="hidden" onChange={(e) => { void uploadExtraPhotos(e.target.files); e.currentTarget.value = ''; }} />
                    </label>
                    <label className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 font-bold text-slate-800 hover:bg-slate-100 ${extraPhotoUrls.length >= MAX_EQUIPMENT_PHOTOS ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
                      <Upload className="h-4 w-4" /> Add Photos
                      <input type="file" accept="image/*" multiple disabled={busy || uploading || extraPhotoUrls.length >= MAX_EQUIPMENT_PHOTOS} className="hidden" onChange={(e) => { void uploadExtraPhotos(e.target.files); e.currentTarget.value = ''; }} />
                    </label>
                    {uploading && <Loader2 aria-label="Uploading photos" className="h-4 w-4 animate-spin text-slate-600" />}
                  </div>
                  {extraPhotoUrls.length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {extraPhotoUrls.map((url, idx) => (
                        <li key={url} className="relative">
                          <a href={resolveServerFileUrl(url)} target="_blank" rel="noopener noreferrer">
                            <img src={resolveServerFileUrl(url)} alt={`Equipment photo ${idx + 1}`} className="h-16 w-20 rounded-lg border border-slate-200 object-cover" />
                          </a>
                          <button type="button" disabled={busy || uploading} aria-label={`Remove equipment photo ${idx + 1}`}
                            onClick={() => setExtraPhotoUrls(extraPhotoUrls.filter((_, i) => i !== idx))}
                            className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-rose-600 shadow-sm disabled:opacity-50">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <p className="font-semibold text-slate-700">2. Customer Signature *</p>
                    {signatureUrl && <button type="button" disabled={busy || uploading} onClick={() => setSignatureUrl('')} className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600"><Eraser className="h-3 w-3" /> Clear</button>}
                  </div>
                  <input value={signedByName} onChange={(e) => setSignedByName(e.target.value)} placeholder="Customer / Hospital Signer Name" className="mb-2 h-8 w-full rounded-lg border border-slate-200 px-2.5" />
                  <button type="button" disabled={busy || uploading} aria-haspopup="dialog"
                    onClick={event => { event.currentTarget.focus(); setSignaturePadOpen(true); }}
                    className="flex min-h-20 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-400 bg-slate-50 p-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-slate-700 disabled:opacity-50">
                    {signatureUrl
                      ? <img src={resolveServerFileUrl(signatureUrl)} alt="Customer signature preview" className="h-20 w-full object-contain" />
                      : <PenLine aria-hidden="true" className="h-5 w-5" />}
                    {signatureUrl ? 'Replace signature' : 'Open signature pad'}
                  </button>
                </div>

                {!editingMedia && <>
                <label className="block font-semibold text-slate-700">
                  Action Taken
                  <textarea rows={2} value={closureNote} onChange={(e) => setClosureNote(e.target.value)} placeholder="Work completed summary..." className={moduleField} />
                </label>

                <details className="rounded-xl border border-slate-200 bg-slate-50">
                  <summary className="flex min-h-11 cursor-pointer items-center px-3 font-bold text-slate-800">Report Details &amp; Charges</summary>
                  <div className="space-y-3 px-3 pb-3">
                    <label className="block font-semibold text-slate-700">Defective Components<textarea rows={2} maxLength={500} value={defectiveComponents} onChange={e => setDefectiveComponents(e.target.value)} className={moduleField} /></label>
                    <label className="block font-semibold text-slate-700">Replaced Components<textarea rows={2} maxLength={500} value={replacedComponents} onChange={e => setReplacedComponents(e.target.value)} className={moduleField} /></label>
                    <label className="block font-semibold text-slate-700">Engineer Remarks<textarea rows={2} maxLength={500} value={engineerRemarks} onChange={e => setEngineerRemarks(e.target.value)} className={moduleField} /></label>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {reportChargeFields.map(({ key, label }) => (
                        <label key={key} className="min-w-0 font-semibold text-slate-700">{label} (Rs.)
                          <input type="number" inputMode="decimal" min={0} max={999999999} step="0.01" value={reportCharges[key]} onChange={e => setReportCharges(current => ({ ...current, [key]: e.target.value }))} className={moduleField} />
                        </label>
                      ))}
                    </div>
                  </div>
                </details>

                <div className="grid gap-2 sm:flex sm:flex-wrap sm:justify-between pt-1">
                  <button type="button" disabled={busy || uploading} onClick={() => void shareReportToClient('download')} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50">
                    <Download className="h-4 w-4" /> Download Draft PDF
                  </button>
                  <button type="button" disabled={busy || uploading} onClick={() => void closeWithProofAndSignature()} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-teal-600 px-4 font-bold text-white shadow hover:bg-teal-700 disabled:opacity-50">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    Close Call
                  </button>
                </div>
                </>}
                {editingMedia && (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={busy || uploading} onClick={() => {
                      setSignatureUrl(wf.signature?.signatureUrl || '');
                      setPhotoProofUrl(wf.proof?.photoUrl || '');
                      setExtraPhotoUrls(wf.proof?.extraPhotoUrls || []);
                      setSignedByName(wf.signature?.signedByName || call.contactPerson || call.customerName);
                      setError('');
                      setEditingMedia(false);
                    }} className="min-h-11 rounded-xl border border-slate-300 px-4 font-bold disabled:opacity-50">Cancel</button>
                    <button type="button" disabled={busy || uploading} onClick={() => void saveReportMedia()} className="min-h-11 rounded-xl bg-teal-700 px-4 font-bold text-white disabled:opacity-50">Save Attachments</button>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {call.status === 'Resolved' && !editingMedia && (
          <section className={standalone ? 'space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6' : 'space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4'}>
            {standalone ? <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">Ticket details</h3>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{wf.phone?.canClosePhone ? 'Closed over phone' : 'Closed onsite'}</span>
            </div> : <p className="font-bold text-emerald-900">Call Resolved ({wf.phone?.canClosePhone ? 'Closed Over Phone' : 'Closed Onsite'})</p>}
            <dl className={standalone ? 'grid grid-cols-2 gap-x-4 gap-y-5 rounded-xl bg-slate-50 p-4 sm:grid-cols-3 lg:grid-cols-4' : 'grid grid-cols-2 gap-2 rounded-xl bg-white p-3'}>
              {closedDetails.map(({ label, value }) => (
                <div key={label} className="min-w-0">
                  <dt className={standalone ? 'text-xs font-medium text-slate-600' : 'text-slate-600'}>{label}</dt>
                  <dd className="mt-0.5 break-words font-semibold text-slate-900" title={label === 'Ticket ID' ? value : undefined}>
                    {label === 'Ticket ID' && value ? `#${value.slice(-8).toUpperCase()}` : value}
                  </dd>
                </div>
              ))}
            </dl>
            <div className={standalone ? 'space-y-3 border-t border-slate-200 pt-4' : 'space-y-2'}>
              {standalone && <h4 className="font-bold text-slate-900">Resolution</h4>}
              {wf.observation?.problemObserved && <p className="whitespace-pre-wrap break-words text-slate-700"><b>Observation:</b> {wf.observation.problemObserved}</p>}
              <p className="whitespace-pre-wrap break-words text-slate-700">{wf.report?.closureNote || wf.phone?.resolutionNote || call.notes || 'Completed'}</p>
            </div>
            {!wf.phone?.canClosePhone && (
              <div className={standalone ? 'grid gap-3 sm:grid-cols-2' : 'grid grid-cols-2 gap-2'}>
                <div className={standalone ? 'min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-4' : 'min-w-0 rounded-lg bg-white p-2'}>
                  <p className="mb-1 font-semibold">Machine photo</p>
                  {photoProofUrl ? <a href={resolveServerFileUrl(photoProofUrl)} target="_blank" rel="noopener noreferrer" aria-label="Open machine photo"><img src={resolveServerFileUrl(photoProofUrl)} alt="Machine photo" className={standalone ? 'max-h-72 w-full rounded-lg object-contain' : 'h-20 w-full object-contain'} /></a> : <p className="text-slate-600">Not attached</p>}
                  {extraPhotoUrls.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {extraPhotoUrls.map((url, idx) => (
                        <a key={url} href={resolveServerFileUrl(url)} target="_blank" rel="noopener noreferrer">
                          <img src={resolveServerFileUrl(url)} alt={`Equipment photo ${idx + 1}`} className="h-12 w-16 rounded border border-slate-200 object-cover" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
                <div className={standalone ? 'min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-4' : 'min-w-0 rounded-lg bg-white p-2'}>
                  <p className="mb-1 font-semibold">Customer signature</p>
                  {signatureUrl ? <a href={resolveServerFileUrl(signatureUrl)} target="_blank" rel="noopener noreferrer" aria-label="Open customer signature"><img src={resolveServerFileUrl(signatureUrl)} alt="Customer signature" className={standalone ? 'max-h-44 w-full rounded-lg object-contain' : 'h-20 w-full object-contain'} /></a> : <p className="text-slate-600">Not attached</p>}
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {savedPdfUrl && (
                <a href={savedPdfUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 font-bold text-slate-800">
                  <Download aria-hidden="true" className="h-4 w-4" /> Saved Report PDF
                </a>
              )}
              {wf.estimate?.required || wf.estimate?.items?.length ? (
                <button type="button" onClick={() => void downloadServiceEstimatePdf(call, { estimateNo: wf.estimate?.estimateNo, problemObserved: wf.observation?.problemObserved, items: wf.estimate?.items || [], notes: wf.estimate?.details })} className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-800">
                  <Download className="h-3.5 w-3.5" /> Estimate PDF
                </button>
              ) : null}
              {canUpdate && wf.report?.closedAt && !wf.phone?.canClosePhone && (
                <button type="button" disabled={busy} onClick={() => { setError(''); setEditingMedia(true); }} className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 font-bold text-slate-800 disabled:opacity-50">
                  Add / replace report attachments
                </button>
              )}
              {!standalone && <button type="button" disabled={busy} onClick={() => void shareReportToClient()} className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-slate-900 px-3 font-bold text-white disabled:opacity-50">
                <Share2 className="h-3.5 w-3.5" /> Share / Download Report
              </button>}
            </div>
          </section>
        )}
        {call.equipmentDetails && (
          <details open={standalone || undefined} className="group rounded-xl border border-slate-200 bg-white">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
              Registered equipment
              <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 group-open:rotate-180" />
            </summary>
            <div className="px-2 pb-2"><CallEquipmentDetails equipment={call.equipmentDetails} /></div>
          </details>
        )}
      </div>
  );
  return <>{standalone ? (
    <section aria-label={title} aria-busy={busy || uploading} className="mx-auto w-full min-w-0 max-w-6xl space-y-5 px-1 pb-6 sm:px-3">
      <header className="space-y-2 border-b border-slate-300/70 pb-4">
      <button type="button" onClick={onClose} disabled={busy || uploading} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-slate-700 hover:bg-white/80 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-slate-700 disabled:opacity-50">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Back to Service Calls
      </button>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 ref={inlineHeading} tabIndex={-1} className="scroll-mt-24 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy || uploading} onClick={() => void shareReportToClient('preview')} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50">
            <FileText aria-hidden="true" className="h-4 w-4" /> View PDF
          </button>
          <button type="button" disabled={busy || uploading} onClick={() => void shareReportToClient('download')} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-3 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50">
            <Download aria-hidden="true" className="h-4 w-4" /> Download PDF
          </button>
        </div>
      </div>
      </header>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {content}
    </section>
  ) : inline ? (
    <section aria-label={title} aria-busy={busy || uploading} className="space-y-3">
      <h3 ref={inlineHeading} tabIndex={-1} className="scroll-mt-24 text-sm font-bold text-slate-900">{title}</h3>
      {content}
      {footer}
    </section>
  ) : (
    <ModuleDialog title={title} busy={busy || uploading} onClose={onClose} footer={footer}>
      {content}
    </ModuleDialog>
  )}
    {signaturePadOpen && <ServiceSignatureDialog onCancel={() => setSignaturePadOpen(false)}
      onConfirm={signature => { setSignatureUrl(signature); setSignaturePadOpen(false); }} />}
  </>;
}
