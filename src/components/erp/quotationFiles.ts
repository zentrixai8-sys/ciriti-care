import { uploadToCloudinary } from '../../utils/cloudinary';
import { erpApi } from './erpApi';

export async function storeQuotationPdf(id: string, quotationNo: string | undefined, pdf: Blob) {
  const file = new File([pdf], (quotationNo || 'quotation') + '.pdf', { type: 'application/pdf' });
  const { url } = await uploadToCloudinary(file, { folder: 'criticare/quotations' });
  await erpApi.saveQuotationPdf(id, url);
  return url;
}
