import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { catchError, of } from 'rxjs';
import { ProductsPageData } from './product.models';
import { ProductService } from './product.service';

export const productsResolver: ResolveFn<ProductsPageData> = () => {
  const service = inject(ProductService);

  return service.loadPage().pipe(
    catchError((error: unknown) => of({
      products: [],
      productTypes: [],
      publicationStatuses: [],
      registrationStatuses: [],
      fileCategories: [],
      researchGroups: [],
      loadError: getLoadErrorMessage(error)
    }))
  );
};

function getLoadErrorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) {
    return 'No pudimos cargar los productos. Inténtalo de nuevo.';
  }

  if (error.status === 0) {
    return 'No pudimos conectar con el servidor. Revisa la conexión e inténtalo de nuevo.';
  }

  return error.error?.message ?? 'No pudimos cargar los productos. Inténtalo de nuevo.';
}
