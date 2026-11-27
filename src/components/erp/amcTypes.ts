export type AmcTab = 'expired' | 'near_expiry' | 'all';
export type AmcOutcome = 'contacted' | 'callback' | 'no_answer' | 'not_interested' | 'other';
export interface AmcRecord {
  _id: string; hospitalName?: string; equipmentName?: string; serialNumber?: string; brand?: string;
  contactPerson?: string; contactNumber?: string; contractType?: string; startDate: string; endDate: string;
  status: 'expired' | 'near_expiry' | 'active' | 'missing_dates'; amcRevision: number;
  amcStage?: AmcOutcome | 'renewed'; amcFollowUpOn?: string; amcLastContactAt?: string;
}
export interface AmcList {
  ok: boolean; rows: AmcRecord[]; total: number; page: number; limit: number; today: string;
  summary: { all: number; expired: number; near_expiry: number; due: number };
}
export interface AmcEvent {
  requestId: string; type: 'activity' | 'renew'; at: string; actorName: string; notes: string;
  outcome?: AmcOutcome; followUpOn?: string; contactNumber?: string;
  previousStartDate?: string; previousEndDate?: string; startDate?: string; endDate?: string; years?: number;
}
export interface AmcHistory { ok: boolean; events: AmcEvent[]; total: number; page: number; initialContract: { startDate: string; endDate: string; recordedAt?: string } }
export interface AmcActivityInput { requestId: string; revision: number; outcome: AmcOutcome; notes: string; followUpOn: string; contactNumber: string }
export interface AmcCreateInput { hospitalName: string; contactPerson: string; contactNumber: string; equipmentName: string; brand: string; serialNumber: string; startDate: string; years: number }
export interface AmcRenewalInput { requestId: string; revision: number; startDate: string; years: number; notes: string }
