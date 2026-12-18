import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, of } from 'rxjs';
import { ResearchGroupsPageData } from './research-group.models';
import { ResearchGroupService } from './research-group.service';

export const researchGroupsResolver: ResolveFn<ResearchGroupsPageData> = () => {
  const service = inject(ResearchGroupService);

  return service.loadPage().pipe(
    catchError((error: unknown) => of({
      groups: [],
      groupTypes: [],
      loadError: getLoadErrorMessage(error)
    }))
  );
};

function getLoadErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'No pudimos cargar los grupos de investigación. Inténtalo de nuevo.';
  }

  if (error.status === 0) {
    return 'No pudimos conectar con el servidor. Revisa la conexión e inténtalo de nuevo.';
  }

  return error.error?.message ?? 'No pudimos cargar los grupos de investigación. Inténtalo de nuevo.';
}
