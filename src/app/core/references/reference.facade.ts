import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { finalize, Observable, tap } from 'rxjs';
import { Reference, ReferencePayload, ReferenceUpdate } from './reference.models';
import { ReferenceService } from './reference.service';

@Injectable({ providedIn: 'root' })
export class ReferenceFacade {
  private readonly service = inject(ReferenceService);
  private readonly referencesState = signal<Reference[]>([]);

  readonly references = this.referencesState.asReadonly();
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly activeCount = computed(() => this.referencesState().filter((item) => item.is_active).length);
  readonly catalogCount = computed(() => new Set(this.referencesState().map((item) => item.ref_table)).size);

  load(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.service.list()
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (references) => this.referencesState.set(references),
        error: (error: unknown) => this.reportError(error)
      });
  }

  create(reference: ReferencePayload): Observable<Reference> {
    return this.mutate(this.service.create(reference), 'La referencia se creó correctamente.', (savedReference) => {
      this.referencesState.update((references) => [...references, savedReference]);
    });
  }

  update(id: number, changes: ReferenceUpdate): Observable<Reference> {
    return this.mutate(this.service.update(id, changes), 'Los cambios se guardaron correctamente.', (savedReference) => {
      this.referencesState.update((references) =>
        references.map((reference) => reference.id === savedReference.id ? savedReference : reference)
      );
    });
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
    request: Observable<Reference>,
    successMessage: string,
    updateReferences: (reference: Reference) => void
  ): Observable<Reference> {
    this.isSaving.set(true);
    this.clearMessages();

    return request.pipe(
      tap((reference) => {
        updateReferences(reference);
        this.successMessage.set(successMessage);
      }),
      finalize(() => this.isSaving.set(false))
    );
  }
}
