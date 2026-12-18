import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { ManagedUsersPageData } from './managed-user.models';
import { ManagedUserService } from './managed-user.service';

export const managedUsersResolver: ResolveFn<ManagedUsersPageData> = () => {
  const service = inject(ManagedUserService);

  return service.list({ search: '', status: 'all', page: 1 }).pipe(
    map((page) => ({ ...page, loadError: null })),
    catchError((error: unknown) => of({
      users: [],
      currentPage: 1,
      lastPage: 1,
      total: 0,
      loadError: getLoadErrorMessage(error)
    }))
  );
};

function getLoadErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'No pudimos cargar las cuentas. Inténtalo de nuevo.';
  }

  if (error.status === 0) {
    return 'No pudimos conectar con el servidor. Revisa la conexión e inténtalo de nuevo.';
  }

  return error.error?.message ?? 'No pudimos cargar las cuentas. Inténtalo de nuevo.';
}
