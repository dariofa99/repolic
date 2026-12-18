import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthRepository } from './auth.repository';
import {
  AuthResponse,
  AuthUser,
  LoginCredentials,
  PasswordUpdate,
  ProfileUpdate,
  RegistrationData
} from './auth.models';
import { TokenStorageService } from './token-storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly repository = inject(AuthRepository);
  private readonly tokenStorage = inject(TokenStorageService);

  login(email: string, password: string): Observable<AuthResponse> {
    return this.repository.login({
      email,
      password,
      device_name: 'repositoriolic-web'
    });
  }

  register(data: RegistrationData): Observable<AuthResponse> {
    return this.repository.register(data);
  }

  currentUser(): Observable<AuthUser> {
    return this.repository.currentUser();
  }

  updateProfile(profile: ProfileUpdate): Observable<AuthUser> {
    return this.repository.updateProfile(profile);
  }

  updatePassword(password: PasswordUpdate): Observable<void> {
    return this.repository.updatePassword(password);
  }

  logout(): Observable<void> {
    return this.repository.logout();
  }

  storeToken(token: string): void {
    this.tokenStorage.setToken(token);
  }

  clearToken(): void {
    this.tokenStorage.clear();
  }

  hasToken(): boolean {
    return this.tokenStorage.getToken() !== null;
  }
}
