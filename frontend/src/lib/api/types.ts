export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errorCode?: string;
  errors?: Record<string, string>;
  timestamp: string;
}

export interface ApiErrorDetails {
  status: number;
  errorCode?: string;
  errors?: Record<string, string>;
}
