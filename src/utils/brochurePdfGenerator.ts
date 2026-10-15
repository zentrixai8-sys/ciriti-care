import type jsPDFType from 'jspdf';
import { Instrument } from '../data/instrumentsData';

// jsPDF (~350 KB) is only needed when someone downloads a brochure, so it is loaded on demand
// instead of shipping with every page view.
let jsPDFModule: Promise<typeof jsPDFType> | null = null;
const loadJsPDF = () => (jsPDFModule ??= import('jspdf').then((m) => m.default));

export interface LeadCustomerInfo {
  fullName: string;
  phone: string;
  hospitalName: string;
  email: string;
  city: string;
  designation?: string;
}

export function generateProductBrochurePDF(product: Instrument, customer: LeadCustomerInfo): void {
  Promise.all([loadJsPDF(), loadProductImage(product).catch(() => null)])
    .then(([jsPDF, image]) => buildBrochurePDF(jsPDF, product, customer, image))
    .catch((err) => console.error('Brochure PDF could not be generated', err));
}

interface BrochureImage {
  data: string;
  w: number;
  h: number;
}

/**
 * Loads the product photo for the brochure. Prefers the background-free cutout
 * (/products/cutouts/<name>.webp) and falls back to the regular product photo.
 * Drawn onto a white canvas and exported as JPEG, which jsPDF supports everywhere.
 */
function loadProductImage(product: Instrument): Promise<BrochureImage | null> {
  if (typeof document === 'undefined' || !product.imageUrl) return Promise.resolve(null);
  const base = (product.imageUrl.split('/').pop() ?? '').replace(/\.[^.]+$/, '');
  const candidates = [base ? `/products/cutouts/${base}.webp` : '', product.imageUrl].filter(Boolean);

  const load = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });

  return (async () => {
    for (const src of candidates) {
      try {
        const img = await load(src);
        const scale = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        return { data: canvas.toDataURL('image/jpeg', 0.9), w: canvas.width, h: canvas.height };
      } catch {
        // try the next candidate
      }
    }
    return null;
  })();
}

function buildBrochurePDF(
  jsPDF: typeof jsPDFType,
  product: Instrument,
  customer: LeadCustomerInfo,
  image: BrochureImage | null = null
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Top Dark Executive Header Bar
  doc.setFillColor(7, 19, 38);
  doc.rect(0, 0, 210, 38, 'F');

  // Red Precision Accent Divider
  doc.setFillColor(220, 38, 38);
  doc.rect(0, 38, 210, 2.5, 'F');

  // Company Logo & Typography
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(255, 255, 255);
  doc.text('CRITI CARE', 14, 16);

  doc.setTextColor(239, 68, 68);
  doc.setFontSize(11);
  doc.text('MEDICAL EQUIPMENTS', 14, 23);

  doc.setTextColor(56, 189, 248);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9.5);
  doc.text('A Complete Healthcare Solutions', 14, 29);

  // Header Right: Authorized Dealer Contact Info
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text('Hospital Hotline: +91 94255 04049', 196, 14, { align: 'right' });
  doc.text('Email: criticaremed@gmail.com', 196, 19, { align: 'right' });
  doc.text('Web: criticaremedicals.com', 196, 24, { align: 'right' });
  doc.text('HQ: Sarona, Raipur, Chhattisgarh', 196, 29, { align: 'right' });

  // Document Badge
  let y = 47;
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(14, y, 182, 11, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(2, 132, 199);
  doc.text('OFFICIAL CLINICAL SPECIFICATION & PRODUCT BROCHURE', 18, y + 7);

  const refCode = `CCM-${Math.floor(100000 + Math.random() * 900000)}`;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text(`Ref: ${refCode} | ${new Date().toLocaleDateString('en-IN')}`, 192, y + 7, { align: 'right' });

  // Registered Customer Lead Info Box
  y += 15;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, 182, 16, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('REGISTERED RECIPIENT:', 18, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(
    `${customer.fullName} (${customer.designation || 'Medical Professional'}) — ${customer.hospitalName}`,
    58,
    y + 6
  );

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(71, 85, 105);
  doc.text('CONTACT & LOCATION:', 18, y + 12);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Mobile: ${customer.phone} | Email: ${customer.email || 'N/A'} | Location: ${customer.city}`,
    58,
    y + 12
  );

  // Product Name
  y += 24;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(7, 19, 38);
  const splitTitle = doc.splitTextToSize(product.name, 182);
  doc.text(splitTitle, 14, y);
  y += splitTitle.length * 6.5;

  // Category & Certification
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(220, 38, 38);
  doc.text(`Category: ${product.category.toUpperCase()}`, 14, y);
  // Plain ASCII only: the built-in PDF font has no star glyph (it garbled the spacing before)
  y += 4.5;
  doc.setTextColor(16, 185, 129);
  doc.text('ISO 13485 CERTIFIED  |  CE / AERB APPROVED  |  HOSPITAL PROVEN', 14, y);

  // Clinical Overview
  y += 6;
  doc.setDrawColor(203, 213, 225);
  doc.line(14, y, 196, y);
  y += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(7, 19, 38);
  doc.text('CLINICAL OVERVIEW & SYSTEM ARCHITECTURE', 14, y);

  // Product photo panel on the right of the overview
  const photoBox = { x: 140, y: y - 4, w: 56, h: 56 };
  if (image) {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(photoBox.x, photoBox.y, photoBox.w, photoBox.h, 2.5, 2.5, 'FD');
    const pad = 3;
    const fit = Math.min((photoBox.w - pad * 2) / image.w, (photoBox.h - pad * 2) / image.h);
    const iw = image.w * fit;
    const ih = image.h * fit;
    doc.addImage(
      image.data,
      'JPEG',
      photoBox.x + (photoBox.w - iw) / 2,
      photoBox.y + (photoBox.h - ih) / 2,
      iw,
      ih
    );
  }

  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  const splitDesc = doc.splitTextToSize(product.fullDescription || product.shortDescription, image ? 120 : 182);
  doc.text(splitDesc, 14, y);
  y += splitDesc.length * 4 + 3;
  if (image) y = Math.max(y, photoBox.y + photoBox.h + 5);

  // Key Features
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(7, 19, 38);
  doc.text('KEY CLINICAL & ENGINEERING FEATURES', 14, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  (product.features || []).slice(0, 6).forEach((feat) => {
    const splitFeat = doc.splitTextToSize(`•  ${feat}`, 178);
    // Leave room for the specification table and footer
    if (y + splitFeat.length * 3.7 > 222) return;
    doc.text(splitFeat, 16, y);
    y += splitFeat.length * 3.7;
  });

  // Technical Specifications Table
  y += 3;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(7, 19, 38);
  doc.text('TECHNICAL & COMPLIANCE SPECIFICATIONS', 14, y);
  y += 4.5;

  const specs = [
    ['Material / Chassis', product.specifications.material],
    ['Surface Finish', product.specifications.finish],
    ['Sterilization / Infection Control', product.specifications.sterilization],
    ['Compliance & Standards', product.specifications.grade],
    ['Dimensions & Architecture', product.specifications.length],
  ];

  specs.forEach(([label, val], idx) => {
    doc.setFillColor(idx % 2 === 0 ? 248 : 255, idx % 2 === 0 ? 250 : 255, idx % 2 === 0 ? 252 : 255);
    doc.rect(14, y, 182, 6.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(71, 85, 105);
    doc.text(label, 17, y + 4.3);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    const splitVal = doc.splitTextToSize(val, 115);
    doc.text(splitVal[0] || val, 75, y + 4.3);
    y += 6.2;
  });

  // Suitable For
  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(7, 19, 38);
  doc.text('SUITABLE HOSPITAL DEPARTMENTS:', 14, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(2, 132, 199);
  const splitSuitable = doc.splitTextToSize((product.suitableFor || []).join('  •  '), 128);
  doc.text(splitSuitable, 68, y);

  // Footer Institutional Supply Bar
  doc.setFillColor(7, 19, 38);
  doc.rect(0, 275, 210, 22, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text('CRITI CARE MEDICAL EQUIPMENTS — AUTHORISED HEALTHCARE SOLUTIONS', 14, 282);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    'Offices: Raipur & Bilaspur, Chhattisgarh | Central India Hospital Supply Network | AMC & CMC Available',
    14,
    287
  );
  doc.text(
    'For institutional tenders, direct hospital quotations and demonstration requests, contact: +91 94255 04049',
    14,
    292
  );

  const cleanName = product.name.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 32);
  doc.save(`Criti_Care_${cleanName}_Brochure.pdf`);
}

/**
 * Instant 1-Click Brochure Download helper
 * Uses stored customer profile if available, or official hospital requisition default
 */
export function downloadInstantBrochure(product: Instrument): void {
  let customer: LeadCustomerInfo = {
    fullName: 'Doctor / Medical Professional',
    phone: '+91 94255 04049',
    hospitalName: 'Hospital / Healthcare Institution',
    email: 'criticaremed@gmail.com',
    city: 'Raipur, Chhattisgarh',
    designation: 'Clinical Specialist',
  };

  try {
    const saved = localStorage.getItem('criti_care_customer_details');
    if (saved) {
      const p = JSON.parse(saved);
      if (p.fullName) customer.fullName = p.fullName;
      if (p.phone) customer.phone = p.phone;
      if (p.hospitalName) customer.hospitalName = p.hospitalName;
      if (p.email) customer.email = p.email;
      if (p.city) customer.city = p.city;
      if (p.designation) customer.designation = p.designation;
    }
  } catch {
    // fallback to default
  }

  generateProductBrochurePDF(product, customer);
}

