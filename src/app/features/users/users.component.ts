import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthFacade } from '../../core/auth/auth.facade';
import { ManagedUserFacade } from '../../core/users/managed-user.facade';
import {
  ManagedUser,
  ManagedUserCreate,
  ManagedUsersPageData,
  ManagedUsersQuery
} from '../../core/users/managed-user.models';

@Component({
  selector: 'app-users',
  imports: [ReactiveFormsModule],
  templateUrl: './users.component.html',
  styleUrl: './users.component.css'
})
export class UsersComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  protected readonly auth = inject(AuthFacade);
  protected readonly facade = inject(ManagedUserFacade);
  protected readonly searchTerm = signal('');
  protected readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  protected readonly editorOpen = signal(false);
  protected readonly editingUser = signal<ManagedUser | null>(null);
  protected readonly pendingStatusChange = signal<ManagedUser | null>(null);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    password: ['', [Validators.minLength(8)]],
    password_confirmation: ['']
  }, { validators: [this.passwordsMatch] });

  ngOnInit(): void {
    this.facade.initialize(this.route.snapshot.data['managedUsers'] as ManagedUsersPageData);
  }

  protected openCreateForm(): void {
    this.facade.clearMessages();
    this.formError.set(null);
    this.editingUser.set(null);
    this.form.reset({ name: '', email: '', password: '', password_confirmation: '' });
    this.form.controls.password.setValidators([Validators.required, Validators.minLength(8)]);
    this.form.controls.password_confirmation.setValidators([Validators.required]);
    this.form.controls.password.updateValueAndValidity();
    this.form.controls.password_confirmation.updateValueAndValidity();
    this.editorOpen.set(true);
  }

  protected openEditForm(user: ManagedUser): void {
    this.facade.clearMessages();
    this.formError.set(null);
    this.editingUser.set(user);
    this.form.reset({ name: user.name, email: user.email, password: '', password_confirmation: '' });
    this.form.controls.password.clearValidators();
    this.form.controls.password_confirmation.clearValidators();
    this.form.controls.password.updateValueAndValidity();
    this.form.controls.password_confirmation.updateValueAndValidity();
    this.editorOpen.set(true);
  }

  protected closeEditor(): void {
    if (!this.facade.isSaving()) {
      this.editorOpen.set(false);
    }
  }

  protected saveUser(): void {
    this.formError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const editing = this.editingUser();

    if (editing) {
      this.facade.update(editing.id, {
        name: values.name.trim(),
        email: values.email.trim()
      }).subscribe({
        next: () => this.editorOpen.set(false),
        error: (error: unknown) => this.formError.set(this.errorMessage(error))
      });
      return;
    }

    const user: ManagedUserCreate = {
      name: values.name.trim(),
      email: values.email.trim(),
      password: values.password,
      password_confirmation: values.password_confirmation
    };

    this.facade.create(user).subscribe({
      next: () => {
        this.editorOpen.set(false);
        this.facade.load(this.facade.query());
      },
      error: (error: unknown) => this.formError.set(this.errorMessage(error))
    });
  }

  protected requestStatusChange(user: ManagedUser): void {
    this.facade.clearMessages();
    this.pendingStatusChange.set(user);
  }

  protected confirmStatusChange(): void {
    const user = this.pendingStatusChange();

    if (!user) {
      return;
    }

    this.facade.update(user.id, { is_active: !user.is_active }).subscribe({
      next: () => {
        this.pendingStatusChange.set(null);
        if (this.facade.query().status !== 'all') {
          this.facade.load(this.facade.query());
        }
      },
      error: (error: unknown) => {
        this.pendingStatusChange.set(null);
        this.facade.reportError(error);
      }
    });
  }

  protected handleSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  protected applyFilters(): void {
    this.loadPage(1);
  }

  protected handleStatusFilter(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value as 'all' | 'active' | 'inactive');
    this.loadPage(1);
  }

  protected changePage(page: number): void {
    this.loadPage(page);
  }

  protected loadPage(page: number): void {
    const query: ManagedUsersQuery = {
      search: this.searchTerm().trim(),
      status: this.statusFilter(),
      page
    };
    this.facade.load(query);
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
    return new Intl.DateTimeFormat('es-CO', { year: 'numeric', month: 'short' }).format(new Date(date));
  }

  protected canChangeStatus(user: ManagedUser): boolean {
    return !user.is_admin && user.id !== this.auth.user()?.id;
  }

  protected clearFilters(): void {
    this.searchTerm.set('');
    this.statusFilter.set('all');
    this.loadPage(1);
  }

  private passwordsMatch(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const confirmation = control.get('password_confirmation')?.value;

    if (!password && !confirmation) {
      return null;
    }

    return password === confirmation ? null : { passwordMismatch: true };
  }

  private errorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Ocurrió un error inesperado. Inténtalo de nuevo.';
    }

    const validationErrors = error.error?.errors as Record<string, string[]> | undefined;
    const firstValidationMessage = validationErrors ? Object.values(validationErrors)[0]?.[0] : null;

    if (firstValidationMessage) {
      return firstValidationMessage;
    }

    if (error.status === 0) {
      return 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
    }

    return error.error?.message ?? 'No se pudo completar la operación. Inténtalo de nuevo.';
  }
}
