export interface AuthUser {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  is_active: boolean;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: 'Bearer';
  user: AuthUser;
}

export interface LoginCredentials {
  email: string;
  password: string;
  device_name: string;
}

export interface RegistrationData {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface ProfileUpdate {
  name: string;
  email: string;
}

export interface PasswordUpdate {
  current_password: string;
  password: string;
  password_confirmation: string;
}
