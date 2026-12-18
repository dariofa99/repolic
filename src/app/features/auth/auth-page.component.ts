import { Component, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MATERIAL_MODULES } from '../../shared/material/material';
import { AuthFacade } from '../../core/auth/auth.facade';

function matchingPasswords(control: AbstractControl): ValidationErrors | null {
  return control.get('password')?.value === control.get('passwordConfirmation')?.value
    ? null
    : { passwordMismatch: true };
}
 
@Component({
  selector: 'app-auth-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    ...MATERIAL_MODULES
  ],
  templateUrl: './auth-page.component.html',
  styleUrl: './auth-page.component.css'
})
export class AuthPageComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  protected readonly auth = inject(AuthFacade);
  protected readonly passwordUpdated = this.route.snapshot.queryParamMap?.get('password-updated') === '1';
  protected readonly isRegister = this.route.snapshot.data['mode'] === 'register';
  protected readonly title = this.isRegister
    ? 'Dale a tu creación el espacio que merece.'
    : 'Tus creaciones merecen el siguiente paso.';
  protected readonly subtitle = this.isRegister
    ? 'Crea tu cuenta de estudiante y empieza a organizar tus creaciones en un espacio propio.'
    : 'Inicia sesión para continuar organizando tus productos y materiales de autoría.';
  protected readonly passwordVisible = signal(false);
  protected readonly passwordInputType = computed(() => this.passwordVisible() ? 'text' : 'password');

  protected readonly form = this.formBuilder.nonNullable.group({
    name: ['', this.isRegister ? [Validators.required, Validators.maxLength(255)] : []],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    password: ['', this.isRegister ? [Validators.required, Validators.minLength(8)] : [Validators.required]],
    passwordConfirmation: ['', this.isRegister ? [Validators.required] : []]
  }, this.isRegister ? { validators: matchingPasswords } : {});

  protected togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  protected submit(): void {
    this.auth.errorMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { name, email, password, passwordConfirmation } = this.form.getRawValue();

    if (this.isRegister) {
      this.auth.register({
        name,
        email,
        password,
        password_confirmation: passwordConfirmation
      });
      return;
    }

    this.auth.login(email, password);
  }
}
