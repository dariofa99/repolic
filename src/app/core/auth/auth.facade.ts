import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { finalize, Observable, of, tap } from 'rxjs';
import { AuthService } from './auth.service';
import { AuthUser, PasswordUpdate, ProfileUpdate, RegistrationData } from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthFacade {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly userState = signal<AuthUser | null>(null);
  private readonly authenticatedState = signal(this.authService.hasToken());

  readonly user = this.userState.asReadonly();
  readonly isAuthenticated = computed(() => this.authenticatedState());
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  resolveUser(): Observable<AuthUser> {
    const currentUser = this.userState();

    if (currentUser) {
      return of(currentUser);
    }

    return this.authService.currentUser().pipe(
      tap((user) => this.userState.set(user)),
      tap(() => this.authenticatedState.set(true)),
      tap({
        error: () => this.clearSession()
      })
    );
  }

  login(email: string, password: string): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.authService
      .login(email, password)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (response) => this.startSession(response.access_token, response.user),
        error: (error: HttpErrorResponse) => this.errorMessage.set(this.getErrorMessage(error))
      });
  }

  register(data: RegistrationData): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.authService
      .register(data)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (response) => this.startSession(response.access_token, response.user),
        error: (error: HttpErrorResponse) => this.errorMessage.set(this.getErrorMessage(error))
      });
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => this.clearSession(),
      error: () => this.clearSession(
        'Cerramos esta sesión en el navegador, pero no pudimos revocar el token en el servidor.'
      )
    });
  }

  updateProfile(profile: ProfileUpdate): Observable<AuthUser> {
    return this.authService.updateProfile(profile).pipe(
      tap((user) => this.userState.set(user))
    );
  }

  updatePassword(password: PasswordUpdate): Observable<void> {
    return this.authService.updatePassword(password).pipe(
      tap(() => {
        this.authService.clearToken();
        this.authenticatedState.set(false);
        this.userState.set(null);
        void this.router.navigate(['/login'], {
          queryParams: { 'password-updated': '1' }
        });
      })
    );
  }

  private startSession(token: string, user: AuthUser): void {
    this.authService.storeToken(token);
    this.userState.set(user);
    this.authenticatedState.set(true);
    void this.router.navigateByUrl(user.is_admin ? '/dashboard/referencias' : '/estudiantes/productos');
  }

  private clearSession(message: string | null = null): void {
    this.authService.clearToken();
    this.authenticatedState.set(false);
    this.userState.set(null);
    this.errorMessage.set(message);
    void this.router.navigateByUrl('/login');
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    const validationErrors = error.error?.errors as Record<string, string[]> | undefined;
    const firstValidationMessage = validationErrors ? Object.values(validationErrors)[0]?.[0] : null;

    if (firstValidationMessage) {
      return firstValidationMessage;
    }

    if (error.status === 0) {
      return 'No pudimos conectar con el servidor. Inténtalo de nuevo en un momento.';
    }

    return error.error?.message ?? 'Ocurrió un error inesperado. Inténtalo de nuevo.';
  }
}
