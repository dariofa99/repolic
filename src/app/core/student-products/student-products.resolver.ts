import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { StudentProductFormData, StudentProductsPageData } from './student-product.models';
import { StudentProductService } from './student-product.service';

export const studentProductsResolver: ResolveFn<StudentProductsPageData> = () =>
  inject(StudentProductService).loadProductsPage();

export const studentProductFormResolver: ResolveFn<StudentProductFormData> = (route) => {
  const rawId = route.paramMap.get('id') ?? route.parent?.paramMap.get('id') ?? null;
  const productId = rawId === null ? null : Number(rawId);

  return inject(StudentProductService).loadFormData(
    productId !== null && Number.isSafeInteger(productId) && productId > 0 ? productId : null
  );
};
