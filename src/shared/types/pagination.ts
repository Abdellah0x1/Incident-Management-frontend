export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface PageParams {
  page?: number;
  size?: number;
  sort?: string;
}

export interface ApiError {
  status: number;
  error: string;
  message?: string;
  fields?: Record<string, string>;
  timestamp?: string;
}

export interface MessageResponse {
  message: string;
}
