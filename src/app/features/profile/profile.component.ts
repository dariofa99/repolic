import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { AuthFacade } from '../../core/auth/auth.facade';
import { PasswordUpdate, ProfileUpdate } from '../../core/auth/auth.models';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent {
  private readonly formBuilder = inject(FormBuilder);
  protected readonly auth = inject(AuthFacade);
  protected readonly profileError = signal<string | null>(null);
  protected readonly profileSuccess = signal<string | null>(null);
  protected readonly passwordError = signal<string | null>(null);
  protected readonly isSavingProfile = signal(false);
  protected readonly isSavingPassword = signal(false);

  protected readonly profileForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]]
  });

  protected readonly passwordForm = this.formBuilder.nonNullable.group({
    current_password: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(8)]],
    password_confirmation: ['', Validators.required]
  }, { validators: [this.passwordsMatch] });

  constructor() {
    effect(() => {
      const user = this.auth.user();

      if (user && !this.profileForm.dirty) {
        this.profileForm.reset({ name: user.name, email: user.email });
      }
    });
  }

  protected saveProfile(): void {
    this.profileError.set(null);
    this.profileSuccess.set(null);

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const profile: ProfileUpdate = {
      name: this.profileForm.controls.name.value.trim(),
      email: this.profileForm.controls.email.value.trim()
    };
    this.isSavingProfile.set(true);

    this.auth.updateProfile(profile).pipe(
      finalize(() => this.isSavingProfile.set(false))
    ).subscribe({
      next: (user) => {
        this.profileForm.reset({ name: user.name, email: user.email });
        this.profileSuccess.set('Tus datos de perfil se guardaron correctamente.');
      },
      error: (error: unknown) => this.profileError.set(this.errorMessage(error)),
    });
  }

  protected changePassword(): void {
    this.passwordError.set(null);

    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const password: PasswordUpdate = this.passwordForm.getRawValue();
    this.isSavingPassword.set(true);

    this.auth.updatePassword(password).pipe(
      finalize(() => this.isSavingPassword.set(false))
    ).subscribe({
      error: (error: unknown) => this.passwordError.set(this.errorMessage(error))
    });
  }

  protected initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);

    if (parts.length === 0) {
      return 'U';
    }

    return parts.length === 1
      ? parts[0].charAt(0).toLocaleUpperCase()
      : `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toLocaleUpperCase();
  }

  protected memberSince(date: string): string {
    return new Intl.DateTimeFormat('es-CO', {
      year: 'numeric',
      month: 'long'
    }).format(new Date(date));
  }

  private passwordsMatch(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const confirmation = control.get('password_confirmation')?.value;

    return password === confirmation ? null : { passwordMismatch: true };
  }

  private errorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Ocurrió un error inesperado. Inténtalo de nuevo.';
    }

    const validationErrors = error.error?.errors as Record<string, string[]> | undefined;
    const firstValidationMessage = validationErrors
      ? Object.values(validationErrors)[0]?.[0]
      : null;

    if (firstValidationMessage) {
      return firstValidationMessage;
    }

    if (error.status === 0) {
      return 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
    }

    return error.error?.message ?? 'No se pudo completar la operación. Inténtalo de nuevo.';
  }
}
