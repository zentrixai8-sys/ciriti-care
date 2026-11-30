import { ObjectId } from 'mongodb';
import { saveUploadedBuffer } from './fileStorage.js';

const MAX_BYTES = 200 * 1024;

// Only small, raster PNG snapshots are accepted, never URLs or SVG markup.
export function validateQuotationSignature(input) {
  if (input == null) return null;
  const image = input.imageData;
  if (typeof image !== 'string' || image.length > Math.ceil(MAX_BYTES * 4 / 3) + 24 ||
      !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(image)) {
    throw new Error('Please draw a signature or upload a valid signature image.');
  }
  const bytes = Buffer.from(image.slice('data:image/png;base64,'.length), 'base64');
  if (bytes.length < 45 || bytes.length > MAX_BYTES ||
      !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
      bytes.readUInt32BE(8) !== 13 || bytes.toString('ascii', 12, 16) !== 'IHDR' ||
      bytes.readUInt32BE(16) < 1 || bytes.readUInt32BE(16) > 1200 ||
      bytes.readUInt32BE(20) < 1 || bytes.readUInt32BE(20) > 600 ||
      bytes.toString('ascii', bytes.length - 8, bytes.length - 4) !== 'IEND') {
    throw new Error('Signature must be a PNG image up to 1200 x 600 pixels and 200 KB.');
  }
  return { imageData: image, method: input.method === 'drawn' ? 'drawn' : 'uploaded' };
}

export async function resolveQuotationSalesperson(db, collection, employeeId, actor, role) {
  const isSalesUser = ['employee', 'user', 'sales'].includes(role);
  const id = String(employeeId || (isSalesUser ? actor.id : '') || '');
  const reject = (message, status = 400) => { const error = new Error(message); error.status = status; throw error; };
  if (!ObjectId.isValid(id)) reject('Select a salesperson before adding their signature.');
  if (isSalesUser && id !== String(actor.id)) reject('You can only add your own salesperson signature.', 403);
  const employee = await db.collection(collection).findOne({ _id: new ObjectId(id) }, { projection: { username: 1, name: 1, fullName: 1, empCode: 1 } });
  if (!employee) reject('The selected salesperson could not be found. Please select a salesperson again.');
  return { id, name: String(employee.username || employee.name || employee.fullName || employee.empCode || 'Salesperson') };
}

export async function quotationSignatureSnapshot(validated, salesperson, now = new Date(), recordedBy = salesperson, upload = saveUploadedBuffer) {
  if (!validated) return null;
  if (!salesperson?.id || !salesperson?.name) throw new Error('Select a salesperson before adding their signature.');
  const { url: imageUrl } = await upload({
    buffer: Buffer.from(validated.imageData.split(',')[1], 'base64'),
    folder: 'quotation-signatures', originalName: 'signature.png', contentType: 'image/png',
  });
  // The signature belongs to the assigned salesperson. Record the authenticated
  // uploader separately when an administrator adds it on the salesperson's behalf.
  return {
    imageUrl, method: validated.method, signedById: String(salesperson.id), signedBy: String(salesperson.name), signedAt: now,
    recordedById: String(recordedBy.id), recordedBy: String(recordedBy.name),
  };
}

export function canSignQuotation(quotation, role, userId) {
  if (['admin', 'superadmin'].includes(role)) return true;
  if (!userId) return false;
  const owner = quotation.employeeId || quotation.createdBy?.id;
  return !!owner && String(owner) === String(userId);
}
