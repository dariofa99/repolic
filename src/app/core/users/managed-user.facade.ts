import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { finalize, Observable, tap } from 'rxjs';
import {
  ManagedUser,
  ManagedUserCreate,
  ManagedUsersPageData,
  ManagedUsersQuery,
  ManagedUserUpdate
} from './managed-user.models';
import { ManagedUserService } from './managed-user.service';

@Injectable({ providedIn: 'root' })
export class ManagedUserFacade {
  private readonly service = inject(ManagedUserService);
  private readonly usersState = signal<ManagedUser[]>([]);
  private readonly queryState = signal<ManagedUsersQuery>({ search: '', status: 'all', page: 1 });

  readonly users = this.usersState.asReadonly();
  readonly query = this.queryState.asReadonly();
  readonly currentPage = signal(1);
  readonly lastPage = signal(1);
  readonly total = signal(0);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly activeCount = computed(() => this.usersState().filter((user) => user.is_active).length);

  initialize(page: ManagedUsersPageData): void {
    this.setPage(page);
    this.errorMessage.set(page.loadError);
  }

  load(query: ManagedUsersQuery = this.queryState()): void {
    this.queryState.set(query);
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.service.list(query).pipe(
      finalize(() => this.isLoading.set(false))
    ).subscribe({
      next: (page) => this.setPage(page),
      error: (error: unknown) => this.reportError(error)
    });
  }

  create(user: ManagedUserCreate): Observable<ManagedUser> {
    return this.mutate(
      this.service.create(user),
      'La cuenta se creó correctamente.',
      (createdUser) => this.usersState.update((users) => [...users, createdUser])
    );
  }

  update(id: number, changes: ManagedUserUpdate): Observable<ManagedUser> {
    return this.mutate(
      this.service.update(id, changes),
      'Los cambios se guardaron correctamente.',
      (updatedUser) => this.usersState.update((users) =>
        users.map((user) => user.id === updatedUser.id ? updatedUser : user)
      )
    );
  }

  clearMessages(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }

  reportError(error: unknown): void {
    if (!(error instanceof HttpErrorResponse)) {
      this.errorMessage.set('Ocurrió un error inesperado. Inténtalo de nuevo.');
      return;
    }

    const validationErrors = error.error?.errors as Record<string, string[]> | undefined;
    const firstValidationMessage = validationErrors ? Object.values(validationErrors)[0]?.[0] : null;

    if (firstValidationMessage) {
      this.errorMessage.set(firstValidationMessage);
    } else if (error.status === 0) {
      this.errorMessage.set('No pudimos conectar con el servidor. Revisa la conexión e inténtalo de nuevo.');
    } else {
      this.errorMessage.set(error.error?.message ?? 'No se pudo completar la operación. Inténtalo de nuevo.');
    }
  }

  private setPage(page: Pick<ManagedUsersPageData, 'users' | 'currentPage' | 'lastPage' | 'total'>): void {
    this.usersState.set(page.users);
    this.currentPage.set(page.currentPage);
    this.lastPage.set(page.lastPage);
    this.total.set(page.total);
  }

  private mutate(
    request: Observable<ManagedUser>,
    successMessage: string,
    updateUsers: (user: ManagedUser) => void
  ): Observable<ManagedUser> {
    this.isSaving.set(true);
    this.clearMessages();

    return request.pipe(
      tap((user) => {
        updateUsers(user);
        this.successMessage.set(successMessage);
      }),
      finalize(() => this.isSaving.set(false))
    );
  }
}
