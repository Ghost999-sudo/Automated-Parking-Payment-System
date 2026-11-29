export interface InitiatePaymentRequest {
  sessionId: number;
  amount?: number;
  phoneNumber?: string;
}

export interface RecordCashPaymentRequest {
  sessionId: number;
  amount?: number;
}
