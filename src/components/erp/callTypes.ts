export type CallKind = 'service' | 'workshop';
export interface CallAssignee { _id: string; name: string; department: string; empCode: string }
export interface CallCustomerOption { _id: string; name: string; contactPerson: string; phone: string; city: string }
export interface CallEquipmentOption {
  _id: string; customerId: string; customerName: string; contactPerson: string; phone: string;
  equipmentName: string; brand: string; serialNumber: string; contractType: string;
  startDate: string; endDate: string;
  coverageStatus: 'active' | 'expired' | 'upcoming' | 'unknown';
  coverageLabel: string; coverageCheckedOn: string;
}
