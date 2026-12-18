import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, of } from 'rxjs';
import { FundingSourcesPageData } from './funding-source.models';
import { FundingSourceService } from './funding-source.service';

export const fundingSourcesResolver: ResolveFn<FundingSourcesPageData> = () => {
  const service = inject(FundingSourceService);

  return service.loadPage().pipe(
    catchError((error: unknown) => of({
      fundingSources: [],
      sourceTypes: [],
      loadError: getLoadErrorMessage(error)
    }))
  );
};

function getLoadErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'No pudimos cargar las fuentes de financiación. Inténtalo de nuevo.';
  }

  if (error.status === 0) {
    return 'No pudimos conectar con el servidor. Revisa la conexión e inténtalo de nuevo.';
  }

  return error.error?.message ?? 'No pudimos cargar las fuentes de financiación. Inténtalo de nuevo.';
}
