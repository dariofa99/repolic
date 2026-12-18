import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthPageComponent } from './auth-page.component';

const authApiUrl = `${environment.backendUrl}/api/auth`;

@Component({
  standalone: true,
  template: ''
})
class TestLandingComponent {}

describe('AuthPageComponent', () => {
  let fixture: ComponentFixture<AuthPageComponent>;
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [AuthPageComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([{
          path: 'dashboard',
          component: TestLandingComponent,
          children: [{ path: 'referencias', component: TestLandingComponent }]
        }, {
          path: 'estudiantes',
          children: [{ path: 'productos', component: TestLandingComponent }]
        }]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AuthPageComponent);
    httpTestingController = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTestingController.verify();
    sessionStorage.clear();
  });

  it('submits valid login credentials and stores the returned session token', async () => {
    const email = fixture.nativeElement.querySelector('input[type="email"]') as HTMLInputElement;
    const password = fixture.nativeElement.querySelector('input[autocomplete="current-password"]') as HTMLInputElement;

    email.value = 'researcher@example.com';
    email.dispatchEvent(new Event('input'));
    password.value = 'secure-password';
    password.dispatchEvent(new Event('input'));
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    const request = httpTestingController.expectOne(`${authApiUrl}/token`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      email: 'researcher@example.com',
      password: 'secure-password',
      device_name: 'repositoriolic-web'
    });

    request.flush({
      access_token: 'test-access-token',
      token_type: 'Bearer',
      user: {
        id: 1,
        name: 'Researcher',
        email: 'researcher@example.com',
        email_verified_at: null,
        is_active: true,
        is_admin: false,
        created_at: '2026-01-01T00:00:00.000000Z',
        updated_at: '2026-01-01T00:00:00.000000Z'
      }
    });
    await fixture.whenStable();

    expect(sessionStorage.getItem('repositoriolic_access_token')).toBe('test-access-token');
  });

  it('shows validation messages without sending invalid credentials', () => {
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('El correo electrónico es obligatorio.');
    expect(fixture.nativeElement.textContent).toContain('La contraseña es obligatoria.');
    httpTestingController.expectNone(`${authApiUrl}/token`);
  });
});

describe('AuthPageComponent registration', () => {
  let fixture: ComponentFixture<AuthPageComponent>;
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      imports: [AuthPageComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([{
          path: 'dashboard',
          component: TestLandingComponent,
          children: [{ path: 'referencias', component: TestLandingComponent }]
        }, {
          path: 'estudiantes',
          children: [{ path: 'productos', component: TestLandingComponent }]
        }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { mode: 'register' } } }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AuthPageComponent);
    httpTestingController = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTestingController.verify();
    sessionStorage.clear();
  });

  it('blocks registration when the confirmation does not match', () => {
    const name = fixture.nativeElement.querySelector('input[autocomplete="name"]') as HTMLInputElement;
    name.dispatchEvent(new Event('input'));

    const email = fixture.nativeElement.querySelector('input[type="email"]') as HTMLInputElement;
    email.value = 'ana@example.com';
    email.dispatchEvent(new Event('input'));

    const password = fixture.nativeElement.querySelector('input[autocomplete="new-password"]') as HTMLInputElement;
    password.value = 'first-password';
    password.dispatchEvent(new Event('input'));

    const confirmation = fixture.nativeElement.querySelectorAll('input[autocomplete="new-password"]')[1] as HTMLInputElement;
    confirmation.value = 'different-password';
    confirmation.dispatchEvent(new Event('input'));

    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Las contraseñas no coinciden.');
    httpTestingController.expectNone(`${authApiUrl}/register`);
  });

  it('sends only supported registration fields to the Laravel API', async () => {
    const name = fixture.nativeElement.querySelector('input[autocomplete="name"]') as HTMLInputElement;
    name.value = 'Ana Investigadora';
    name.dispatchEvent(new Event('input'));

    const email = fixture.nativeElement.querySelector('input[type="email"]') as HTMLInputElement;
    email.value = 'ana@example.com';
    email.dispatchEvent(new Event('input'));

    const passwords = fixture.nativeElement.querySelectorAll('input[autocomplete="new-password"]');
    (passwords[0] as HTMLInputElement).value = 'secure-password';
    passwords[0].dispatchEvent(new Event('input'));
    (passwords[1] as HTMLInputElement).value = 'secure-password';
    passwords[1].dispatchEvent(new Event('input'));

    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    const request = httpTestingController.expectOne(`${authApiUrl}/register`);
    expect(request.request.body).toEqual({
      name: 'Ana Investigadora',
      email: 'ana@example.com',
      password: 'secure-password',
      password_confirmation: 'secure-password'
    });

    request.flush({
      access_token: 'registration-access-token',
      token_type: 'Bearer',
      user: {
        id: 1,
        name: 'Ana Investigadora',
        email: 'ana@example.com',
        email_verified_at: null,
        is_active: true,
        is_admin: false,
        created_at: '2026-01-01T00:00:00.000000Z',
        updated_at: '2026-01-01T00:00:00.000000Z'
      }
    });
    await fixture.whenStable();

    expect(sessionStorage.getItem('repositoriolic_access_token')).toBe('registration-access-token');
  });
});
