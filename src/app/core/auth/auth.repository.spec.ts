import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthRepository } from './auth.repository';

const userEndpoint = `${environment.backendUrl.replace(/\/$/, '')}/api/user`;

describe('AuthRepository profile operations', () => {
  let repository: AuthRepository;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    repository = TestBed.inject(AuthRepository);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('updates the authenticated user profile', (done) => {
    repository.updateProfile({
      name: 'Updated Researcher',
      email: 'updated@example.com'
    }).subscribe((user) => {
      expect(user.name).toBe('Updated Researcher');
      expect(user.email).toBe('updated@example.com');
      done();
    });

    const request = httpTestingController.expectOne(userEndpoint);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({
      name: 'Updated Researcher',
      email: 'updated@example.com'
    });
    request.flush({
      data: {
        id: 1,
        name: 'Updated Researcher',
        email: 'updated@example.com',
        email_verified_at: null,
        is_active: true,
        is_admin: false,
        created_at: '2026-01-01T00:00:00.000000Z',
        updated_at: '2026-01-02T00:00:00.000000Z'
      }
    });
  });

  it('sends the current password and confirmed replacement password', (done) => {
    repository.updatePassword({
      current_password: 'current-password',
      password: 'new-secure-password',
      password_confirmation: 'new-secure-password'
    }).subscribe(() => done());

    const request = httpTestingController.expectOne(`${userEndpoint}/password`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      current_password: 'current-password',
      password: 'new-secure-password',
      password_confirmation: 'new-secure-password'
    });
    request.flush(null);
  });
});
