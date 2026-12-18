import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { finalize, Observable, tap } from 'rxjs';
import { Reference } from '../references/reference.models';
import {
  ResearchGroup,
  ResearchGroupPayload,
  ResearchGroupsPageData,
  ResearchGroupUpdate
} from './research-group.models';
import { ResearchGroupService } from './research-group.service';

@Injectable({ providedIn: 'root' })
export class ResearchGroupFacade {
  private readonly service = inject(ResearchGroupService);
  private readonly groupsState = signal<ResearchGroup[]>([]);
  private readonly groupTypesState = signal<Reference[]>([]);

  readonly groups = this.groupsState.asReadonly();
  readonly groupTypes = this.groupTypesState.asReadonly();
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly activeCount = computed(() => this.groupsState().filter((group) => group.is_active).length);

  initialize(data: ResearchGroupsPageData): void {
    this.groupsState.set(data.groups);
    this.groupTypesState.set(data.groupTypes);
    this.errorMessage.set(data.loadError);
  }

  reload(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.service.loadPage()
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (data) => this.initialize(data),
        error: (error: unknown) => this.reportError(error)
      });
  }

  create(group: ResearchGroupPayload): Observable<ResearchGroup> {
    return this.mutate(this.service.create(group), 'El grupo se creó correctamente.', (savedGroup) => {
      this.groupsState.update((groups) => [...groups, savedGroup]);
    });
  }

  update(id: number, changes: ResearchGroupUpdate): Observable<ResearchGroup> {
    return this.mutate(this.service.update(id, changes), 'Los cambios se guardaron correctamente.', (savedGroup) => {
      this.groupsState.update((groups) =>
        groups.map((group) => group.id === savedGroup.id ? savedGroup : group)
      );
    });
  }

  delete(id: number): Observable<void> {
    this.isSaving.set(true);
    this.clearMessages();

    return this.service.delete(id).pipe(
      tap(() => this.groupsState.update((groups) => groups.filter((group) => group.id !== id))),
      finalize(() => this.isSaving.set(false))
    );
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

  clearMessages(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }

  private mutate(
    request: Observable<ResearchGroup>,
    successMessage: string,
    updateGroups: (group: ResearchGroup) => void
  ): Observable<ResearchGroup> {
    this.isSaving.set(true);
    this.clearMessages();

    return request.pipe(
      tap((group) => {
        updateGroups(group);
        this.successMessage.set(successMessage);
      }),
      finalize(() => this.isSaving.set(false))
    );
  }
}
