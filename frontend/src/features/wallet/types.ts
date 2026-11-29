export interface DepositRequest {
  amount: number;
  phoneNumber: string;
}

export interface DepositResponse {
  checkoutRequestId: string;
  merchantRequestId: string;
  amount: number;
  currency: 'KES';
  /** Provider response code from STK initiation; not a deposit lifecycle status. */
  status: string;
}

export const WALLET_PAGE_SIZE = 10;
export const WALLET_SORT = 'createdAt,DESC';
