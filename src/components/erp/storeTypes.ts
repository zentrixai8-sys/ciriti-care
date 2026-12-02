export type StockLevel = 'out' | 'low' | 'medium' | 'high';
export type StockMovementType = 'inward' | 'outward' | 'issue' | 'return' | 'consume' | 'damage' | 'supplier_return' | 'transfer' | 'reserve' | 'release' | 'adjust' | 'purchase_order' | 'purchase_cancel';
export interface StoreBucket { location: string; quantity: number; reserved: number; serialNumber?: string; batchNumber?: string; expiryDate?: string }
export interface StorePurchase { id: string; supplier: string; reference: string; quantity: number; received: number; expectedDate: string; status: 'ordered' | 'part_received' | 'received' | 'cancelled'; createdAt: string; createdByName?: string }
export interface StoreHolder { name: string; engineerId: string; buckets: Record<string, StoreBucket> }
export interface StoreItem {
  importWarning?: string;
  _id?: string; requestId?: string; name: string; sku: string; category: string; unit: string; location: string; minStock: number; quantity: number;
  targetStock?: number; brand?: string; purchasePrice?: number; supplierName?: string; supplierPhone?: string; imageUrl?: string; productId?: string; tracking?: 'quantity' | 'serial' | 'batch'; stockRevision?: number; hasStockActivity?: boolean;
  availableQuantity?: number; reservedQuantity?: number; engineerQuantity?: number; damagedQuantity?: number; expiredQuantity?: number; pendingQuantity?: number; stockStatus?: StockLevel; reorderQuantity?: number; stockValue?: number;
  buckets?: Record<string, StoreBucket>; holders?: Record<string, StoreHolder>; damaged?: Record<string, StoreBucket>;
  reservations?: Record<string, { orderId: string; reference: string; quantity: number; allocations: Record<string, number> }>; purchaseOrders?: StorePurchase[];
}
export interface StockMovement {
  requestId: string; type: StockMovementType | 'item_created' | 'item_updated'; quantity: number; reference: string; recipient: string; notes: string;
  engineerId?: string; location?: string; toLocation?: string; source?: string; batchNumber?: string; expiryDate?: string; serialNumbers?: string[];
  referenceKind?: string; referenceId?: string; referenceLabel?: string; purchaseOrderId?: string; expectedDate?: string; attachmentUrl?: string; expectedRevision?: number;
  workshopIndentAt?: string;
  serviceRequestKey?: string;
  createdAt?: string; createdBy?: string; createdByName?: string; delta?: number; beforeQuantity?: number; afterQuantity?: number; afterAvailable?: number;
  allocations?: Array<{ quantity: number; serialNumber: string; batchNumber: string; expiryDate: string; location: string }>;
  itemId?: string; itemName?: string; sku?: string; unit?: string;
  challan?: {
    customerName?: string; address?: string; customerPhone?: string; receiverName?: string; receiverPhone?: string;
    unitPrice?: number; itemName?: string; sku?: string; unit?: string;
  };
}
export interface StoreStats { items: number; units: number; available: number; reserved: number; engineer: number; damaged: number; expired: number; value: number; low: number; high: number; reorder: number }
export interface StoreFlow { inward: number; outward: number; consumed: number; issued: number; returned: number }
export interface StoreListResponse { ok: boolean; rows: StoreItem[]; total: number; page: number; limit: number; stats: StoreStats; flow: StoreFlow }
export interface StoreLookups { ok: boolean; employees: Array<{ _id: string; name: string; empCode?: string }>; products: Array<{ _id: string; productName: string; productCode?: string }>; categories: string[]; locations: string[]; suppliers?: string[] }
export interface StoreReference { _id: string; label: string; status: string }
export interface StoreHolderRow { _id: string; itemId: string; itemName: string; sku: string; unit: string; heldQuantity: number; engineerId: string; engineerName: string }
export interface StorePurchaseRow extends StorePurchase { itemId: string; itemName: string; sku: string; unit: string }
export interface StorePageResponse<T> { ok: boolean; rows: T[]; total: number; page: number; limit: number }
