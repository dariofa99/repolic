import { provideZonelessChangeDetection, Signal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthUser } from '../../core/auth/auth.models';
import { AuthFacade } from '../../core/auth/auth.facade';
import { ProfileComponent } from './profile.component';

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

describe('ProfileComponent', () => {
  let fixture: ComponentFixture<ProfileComponent>;
  let facade: {
    user: Signal<AuthUser | null>;
    updateProfile: jasmine.Spy;
    updatePassword: jasmine.Spy;
  };

  beforeEach(async () => {
    const userState = signal<AuthUser | null>(user);
    facade = {
      user: userState.asReadonly(),
      updateProfile: jasmine.createSpy().and.returnValue(of({
        ...user,
        name: 'Ana María Investigadora',
        email: 'ana-maria@example.com'
      })),
      updatePassword: jasmine.createSpy().and.returnValue(of(undefined))
    };

    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: AuthFacade, useValue: facade }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProfileComponent);
    fixture.detectChanges();
  });

  it('saves the updated profile and reflects the saved details', () => {
    const name = fixture.nativeElement.querySelector('input[autocomplete="name"]') as HTMLInputElement;
    const email = fixture.nativeElement.querySelector('input[autocomplete="email"]') as HTMLInputElement;

    name.value = 'Ana María Investigadora';
    name.dispatchEvent(new Event('input'));
    email.value = 'ana-maria@example.com';
    email.dispatchEvent(new Event('input'));
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );
    fixture.detectChanges();

    expect(facade.updateProfile).toHaveBeenCalledWith({
      name: 'Ana María Investigadora',
      email: 'ana-maria@example.com'
    });
    expect(fixture.nativeElement.textContent).toContain('Tus datos de perfil se guardaron correctamente.');
  });

  it('does not submit a password when its confirmation does not match', () => {
    const passwordFields = fixture.nativeElement.querySelectorAll('input[autocomplete="new-password"]') as NodeListOf<HTMLInputElement>;

    passwordFields[0].value = 'new-secure-password';
    passwordFields[0].dispatchEvent(new Event('input'));
    passwordFields[1].value = 'different-password';
    passwordFields[1].dispatchEvent(new Event('input'));
    const forms = fixture.nativeElement.querySelectorAll('form') as NodeListOf<HTMLFormElement>;
    forms[1].dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    expect(facade.updatePassword).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Las contraseñas no coinciden.');
  });
});
