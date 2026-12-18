import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { finalize, Observable, tap } from 'rxjs';
import { Reference } from '../references/reference.models';
import {
  FundingSource,
  FundingSourcePayload,
  FundingSourcesPageData,
  FundingSourceUpdate
} from './funding-source.models';
import { FundingSourceService } from './funding-source.service';

@Injectable({ providedIn: 'root' })
export class FundingSourceFacade {
  private readonly service = inject(FundingSourceService);
  private readonly fundingSourcesState = signal<FundingSource[]>([]);
  private readonly sourceTypesState = signal<Reference[]>([]);

  readonly fundingSources = this.fundingSourcesState.asReadonly();
  readonly sourceTypes = this.sourceTypesState.asReadonly();
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly activeCount = computed(() =>
    this.fundingSourcesState().filter((fundingSource) => fundingSource.is_active).length
  );

  initialize(data: FundingSourcesPageData): void {
    this.fundingSourcesState.set(data.fundingSources);
    this.sourceTypesState.set(data.sourceTypes);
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

  create(fundingSource: FundingSourcePayload): Observable<FundingSource> {
    return this.mutate(
      this.service.create(fundingSource),
      'La fuente de financiación se creó correctamente.',
      (savedFundingSource) => this.fundingSourcesState.update((items) => [...items, savedFundingSource])
    );
  }

  update(id: number, changes: FundingSourceUpdate): Observable<FundingSource> {
    return this.mutate(
      this.service.update(id, changes),
      'Los cambios se guardaron correctamente.',
      (savedFundingSource) => this.fundingSourcesState.update((items) =>
        items.map((item) => item.id === savedFundingSource.id ? savedFundingSource : item)
      )
    );
  }

  delete(id: number): Observable<void> {
    this.isSaving.set(true);
    this.clearMessages();

    return this.service.delete(id).pipe(
      tap(() => this.fundingSourcesState.update((items) => items.filter((item) => item.id !== id))),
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
    request: Observable<FundingSource>,
    successMessage: string,
    updateFundingSources: (fundingSource: FundingSource) => void
  ): Observable<FundingSource> {
    this.isSaving.set(true);
    this.clearMessages();

    return request.pipe(
      tap((fundingSource) => {
        updateFundingSources(fundingSource);
        this.successMessage.set(successMessage);
      }),
      finalize(() => this.isSaving.set(false))
    );
  }
}
