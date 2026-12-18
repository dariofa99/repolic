import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthUser, PasswordUpdate } from './auth.models';
import { AuthFacade } from './auth.facade';
import { AuthService } from './auth.service';

describe('AuthFacade password update', () => {
  it('clears the local session and redirects to login after the password changes', () => {
    const user: AuthUser = {
      id: 5,
      name: 'Ana Investigadora',
      email: 'ana@example.com',
      email_verified_at: null,
      is_active: true,
      is_admin: false,
      created_at: '2026-01-01T00:00:00.000000Z',
      updated_at: '2026-01-01T00:00:00.000000Z'
    };
    const authService = {
      hasToken: () => true,
      currentUser: () => of(user),
      updatePassword: jasmine.createSpy().and.returnValue(of(undefined)),
      clearToken: jasmine.createSpy()
    };

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: AuthService, useValue: authService }
      ]
    });

    const router = TestBed.inject(Router);
    const navigate = spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));
    const facade = TestBed.inject(AuthFacade);
    const password: PasswordUpdate = {
      current_password: 'current-password',
      password: 'new-secure-password',
      password_confirmation: 'new-secure-password'
    };

    facade.updatePassword(password).subscribe();

    expect(authService.updatePassword).toHaveBeenCalledWith(password);
    expect(authService.clearToken).toHaveBeenCalled();
    expect(facade.isAuthenticated()).toBeFalse();
    expect(facade.user()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { 'password-updated': '1' }
    });
  });

  describe('AuthFacade session destination', () => {
    it('directs a registered standard user to the student product portal', () => {
      const user: AuthUser = {
        id: 7,
        name: 'Student User',
        email: 'student@example.com',
        email_verified_at: null,
        is_active: true,
        is_admin: false,
        created_at: '2026-01-01T00:00:00.000000Z',
        updated_at: '2026-01-01T00:00:00.000000Z'
      };
      const authService = {
        hasToken: () => false,
        register: jasmine.createSpy().and.returnValue(of({
          access_token: 'student-token',
          token_type: 'Bearer',
          user
        })),
        storeToken: jasmine.createSpy(),
        clearToken: jasmine.createSpy()
      };

      TestBed.configureTestingModule({
        providers: [
          provideZonelessChangeDetection(),
          provideRouter([]),
          { provide: AuthService, useValue: authService }
        ]
      });
      const router = TestBed.inject(Router);
      const navigateByUrl = spyOn(router, 'navigateByUrl').and.returnValue(Promise.resolve(true));
      const facade = TestBed.inject(AuthFacade);

      facade.register({
        name: user.name,
        email: user.email,
        password: 'secure-password',
        password_confirmation: 'secure-password'
      });

      expect(authService.storeToken).toHaveBeenCalledWith('student-token');
      expect(facade.user()).toEqual(user);
      expect(navigateByUrl).toHaveBeenCalledWith('/estudiantes/productos');
    });
  });
});
