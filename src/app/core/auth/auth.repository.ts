import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  AuthResponse,
  AuthUser,
  LoginCredentials,
  PasswordUpdate,
  ProfileUpdate,
  RegistrationData
} from './auth.models';
import { environment } from '../../../environments/environment';

interface UserResourceResponse {
  data: AuthUser;
}

@Injectable({ providedIn: 'root' })
export class AuthRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.backendUrl.replace(/\/$/, '')}/api`;

  login(credentials: LoginCredentials): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.endpoint}/auth/token`, credentials);
  }

  register(data: RegistrationData): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.endpoint}/auth/register`, data);
  }

  currentUser(): Observable<AuthUser> {
    return this.http
      .get<UserResourceResponse>(`${this.endpoint}/user`)
      .pipe(map((response) => response.data));
  }

  updateProfile(profile: ProfileUpdate): Observable<AuthUser> {
    return this.http
      .patch<UserResourceResponse>(`${this.endpoint}/user`, profile)
      .pipe(map((response) => response.data));
  }

  updatePassword(password: PasswordUpdate): Observable<void> {
    return this.http.put<void>(`${this.endpoint}/user/password`, password);
  }

  logout(): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/auth/token`);
  }
}
