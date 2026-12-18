import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { environment } from '../../../environments/environment';
import { ManagedUser, ManagedUsersPageData } from '../../core/users/managed-user.models';
import { UsersComponent } from './users.component';

const usersUrl = `${environment.backendUrl.replace(/\/$/, '')}/api/users`;

const managedUser: ManagedUser = {
  id: 12,
  name: 'Ana Investigadora',
  email: 'ana@example.com',
  email_verified_at: null,
  is_active: true,
  is_admin: false,
  created_at: '2026-01-01T00:00:00.000000Z',
  updated_at: '2026-01-01T00:00:00.000000Z'
};

const resolverData: ManagedUsersPageData = {
  users: [managedUser],
  currentPage: 1,
  lastPage: 1,
  total: 1,
  loadError: null
};

describe('UsersComponent', () => {
  let fixture: ComponentFixture<UsersComponent>;
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UsersComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { managedUsers: resolverData } } }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UsersComponent);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('renders resolver-loaded users and their status', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Ana Investigadora');
    expect(fixture.nativeElement.textContent).toContain('ana@example.com');
    expect(fixture.nativeElement.textContent).toContain('Activa');
  });

  it('creates a standard user with a confirmed initial password', () => {
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.page-heading .primary-button') as HTMLButtonElement).click();
    fixture.detectChanges();

    const setValue = (selector: string, value: string): void => {
      const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };

    setValue('[formcontrolname="name"]', 'Nuevo Investigador');
    setValue('[formcontrolname="email"]', 'new@example.com');
    setValue('[formcontrolname="password"]', 'secure-password');
    setValue('[formcontrolname="password_confirmation"]', 'secure-password');
    (fixture.nativeElement.querySelector('.editor-dialog form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    const request = httpTestingController.expectOne(usersUrl);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      name: 'Nuevo Investigador',
      email: 'new@example.com',
      password: 'secure-password',
      password_confirmation: 'secure-password'
    });
    request.flush({ data: { ...managedUser, id: 13, name: 'Nuevo Investigador', email: 'new@example.com' } });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('La cuenta se creó correctamente.');
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();

    const reload = httpTestingController.expectOne((testRequest) =>
      testRequest.url === usersUrl && testRequest.method === 'GET'
    );
    reload.flush({
      data: [managedUser],
      meta: { current_page: 1, last_page: 1, total: 1 }
    });
  });

  it('confirms status changes before sending the update', () => {
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('[aria-label="Desactivar Ana Investigadora"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).not.toBeNull();
    httpTestingController.expectNone(`${usersUrl}/${managedUser.id}`);

    (fixture.nativeElement.querySelector('.confirm-dialog .primary-button') as HTMLButtonElement).click();
    const request = httpTestingController.expectOne(`${usersUrl}/${managedUser.id}`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ is_active: false });
    request.flush({ data: { ...managedUser, is_active: false } });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Desactivada');
    expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).toBeNull();
  });
});
