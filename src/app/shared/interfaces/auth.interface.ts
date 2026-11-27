
export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  rePassword: string;
  phone: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthUser {
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  role?: string;
}

export interface AuthResponse {
  message?: string;
  token?: string;
  user?: AuthUser;
}
