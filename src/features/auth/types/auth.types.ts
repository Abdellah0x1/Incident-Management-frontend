export type Role = 'VIEWER' | 'INCIDENT_MANAGER' | 'ADMIN';

export interface AuthResponse {
  id: number;
  username: string;
  email: string;
  role: Role;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}
