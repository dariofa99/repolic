import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { finalize, Observable, tap } from 'rxjs';
import { AuthorCandidate, Product, ProductAuthor, ProductFile } from '../products/product.models';
import {
  StudentProductFileUpload,
  StudentProductFormData,
  StudentProductPayload,
  StudentProductsPageData
} from './student-product.models';
import { StudentProductService } from './student-product.service';

@Injectable({ providedIn: 'root' })
export class StudentProductFacade {
  private readonly service = inject(StudentProductService);
  private readonly productsState = signal<Product[]>([]);
  private readonly referencesState = signal<StudentProductsPageData['references']>([]);
  private readonly formDataState = signal<StudentProductFormData | null>(null);

  readonly products = this.productsState.asReadonly();
  readonly references = this.referencesState.asReadonly();
  readonly formData = this.formDataState.asReadonly();
  readonly isSaving = signal(false);
  readonly isUploading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly draftCount = computed(() => this.productsState().filter((product) =>
    this.referencesState().some((reference) =>
      reference.id === product.registration_status_id && reference.ref_value === 'draft'
    )
  ).length);

  initializeProducts(data: StudentProductsPageData): void {
    this.productsState.set(data.products);
    this.referencesState.set(data.references);
  }

  initializeForm(data: StudentProductFormData): void {
    this.formDataState.set(data);
  }

  create(payload: StudentProductPayload): Observable<Product> {
    return this.save(this.service.create(payload), 'Tu producto quedó guardado como borrador.');
  }

  update(id: number, payload: StudentProductPayload): Observable<Product> {
    return this.save(this.service.update(id, payload), 'Los cambios se guardaron correctamente.');
  }

  searchAuthorCandidates(search: string, productId: number | null): Observable<AuthorCandidate[]> {
    return this.service.searchAuthorCandidates(search, productId);
  }

  addAuthor(productId: number, userId: number, authorRoleId: number): Observable<ProductAuthor> {
    return this.service.addAuthor(productId, userId, authorRoleId);
  }

  updateAuthorRole(productId: number, authorId: number, authorRoleId: number): Observable<ProductAuthor> {
    return this.service.updateAuthorRole(productId, authorId, authorRoleId);
  }

  removeAuthor(productId: number, authorId: number): Observable<void> {
    return this.service.removeAuthor(productId, authorId);
  }

  uploadFile(productId: number, upload: StudentProductFileUpload): Observable<ProductFile> {
    this.isUploading.set(true);
    this.errorMessage.set(null);

    return this.service.uploadFile(productId, upload).pipe(
      tap((file) => this.productsState.update((products) => products.map((product) =>
        product.id === productId ? { ...product, files: [...product.files, file] } : product
      ))),
      finalize(() => this.isUploading.set(false))
    );
  }

  downloadFile(id: number): Observable<Blob> {
    return this.service.downloadFile(id);
  }

  productTypeName(product: Product): string {
    return this.referencesState().find((reference) => reference.id === product.product_type_id)?.ref_name
      ?? 'Producto';
  }

  statusName(product: Product): string {
    return this.referencesState().find((reference) =>
      reference.id === product.registration_status_id
    )?.ref_name ?? 'Borrador';
  }

  isDraft(product: Product): boolean {
    return this.referencesState().some(
      (r) => r.id === product.registration_status_id && r.ref_value === 'draft'
    );
  }

  submitForReview(product: Product): Observable<Product> {
    const statusRef = this.referencesState().find((r) => r.ref_value === 'sent_for_review');

    if (!statusRef) {
      this.errorMessage.set('No se encontró el estado "Enviado a revisión" en el sistema.');
      return new Observable((obs) => obs.error('ref_not_found'));
    }

    return this.save(
      this.service.update(product.id, { registration_status_id: statusRef.id } as any),
      '¡Listo! Tu producto fue enviado a revisión.'
    );
  }

  reportError(error: unknown): void {
    if (error instanceof HttpErrorResponse) {
      const validationErrors = error.error?.errors as Record<string, string[]> | undefined;
      const firstError = validationErrors ? Object.values(validationErrors)[0]?.[0] : null;

      this.errorMessage.set(firstError
        ?? (error.status === 0
          ? 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'
          : error.error?.message ?? 'No se pudo completar la operación. Inténtalo de nuevo.'));
      return;
    }

    this.errorMessage.set('Ocurrió un error inesperado. Inténtalo de nuevo.');
  }

  clearMessages(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }

  private save(request: Observable<Product>, message: string): Observable<Product> {
    this.isSaving.set(true);
    this.clearMessages();

    return request.pipe(
      tap((product) => {
        this.productsState.update((products) => {
          const exists = products.some((item) => item.id === product.id);

          return exists
            ? products.map((item) => item.id === product.id ? product : item)
            : [product, ...products];
        });
        this.successMessage.set(message);
      }),
      finalize(() => this.isSaving.set(false))
    );
  }
}
