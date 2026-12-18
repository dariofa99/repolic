export interface ManagedUser {
  id: number;
  name: string;
  email: string;
  email_verified_at: string | null;
  is_active: boolean;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface ManagedUsersPage {
  users: ManagedUser[];
  currentPage: number;
  lastPage: number;
  total: number;
}

export interface ManagedUsersPageData extends ManagedUsersPage {
  loadError: string | null;
}

export interface ManagedUsersQuery {
  search: string;
  status: 'all' | 'active' | 'inactive';
  page: number;
}

export interface ManagedUserCreate {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface ManagedUserUpdate {
  name?: string;
  email?: string;
  is_active?: boolean;
}
