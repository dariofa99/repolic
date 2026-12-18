import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { finalize, Observable, tap } from 'rxjs';
import { Reference } from '../references/reference.models';
import { ResearchGroup } from '../research-groups/research-group.models';
import {
  AuthorCandidate,
  Product,
  ProductAuthor,
  ProductFile,
  ProductFileUpload,
  ProductPayload,
  ProductsPageData,
  ProductUpdate
} from './product.models';
import { ProductService } from './product.service';

@Injectable({ providedIn: 'root' })
export class ProductFacade {
  private readonly service = inject(ProductService);
  private readonly productsState = signal<Product[]>([]);
  private readonly productTypesState = signal<Reference[]>([]);
  private readonly publicationStatusesState = signal<Reference[]>([]);
  private readonly registrationStatusesState = signal<Reference[]>([]);
  private readonly fileCategoriesState = signal<Reference[]>([]);
  private readonly researchGroupsState = signal<ResearchGroup[]>([]);

  readonly products = this.productsState.asReadonly();
  readonly productTypes = this.productTypesState.asReadonly();
  readonly publicationStatuses = this.publicationStatusesState.asReadonly();
  readonly registrationStatuses = this.registrationStatusesState.asReadonly();
  readonly fileCategories = this.fileCategoriesState.asReadonly();
  readonly researchGroups = this.researchGroupsState.asReadonly();
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isUploading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly repositoryCount = computed(() =>
    this.productsState().filter((product) => product.repository_url).length
  );
  readonly attachmentCount = computed(() =>
    this.productsState().reduce((total, product) => total + product.files.length, 0)
  );

  initialize(data: ProductsPageData): void {
    this.productsState.set(data.products);
    this.productTypesState.set(data.productTypes);
    this.publicationStatusesState.set(data.publicationStatuses);
    this.registrationStatusesState.set(data.registrationStatuses);
    this.fileCategoriesState.set(data.fileCategories);
    this.researchGroupsState.set(data.researchGroups);
    this.errorMessage.set(data.loadError);
  }

  reload(): void {
    this.isLoading.set(true);
    this.clearMessages();

    this.service.loadPage()
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (data) => this.initialize(data),
        error: (error: unknown) => this.reportError(error)
      });
  }

  create(product: ProductPayload): Observable<Product> {
    return this.mutate(
      this.service.create(product),
      'El producto se registró correctamente.',
      (savedProduct) => this.productsState.update((products) => [savedProduct, ...products])
    );
  }

  update(id: number, changes: ProductUpdate): Observable<Product> {
    return this.mutate(
      this.service.update(id, changes),
      'Los cambios se guardaron correctamente.',
      (savedProduct) => this.productsState.update((products) =>
        products.map((product) => product.id === savedProduct.id ? savedProduct : product)
      )
    );
  }

  delete(id: number): Observable<void> {
    this.isSaving.set(true);
    this.clearMessages();

    return this.service.delete(id).pipe(
      tap(() => this.productsState.update((products) =>
        products.filter((product) => product.id !== id)
      )),
      finalize(() => this.isSaving.set(false))
    );
  }

  searchAuthorCandidates(productId: number, search: string): Observable<AuthorCandidate[]> {
    return this.service.searchAuthorCandidates(productId, search);
  }

  addAuthor(productId: number, candidate: AuthorCandidate): Observable<ProductAuthor> {
    this.isSaving.set(true);
    this.clearMessages();

    return this.service.addAuthor(productId, candidate.id).pipe(
      tap((author) => {
        this.productsState.update((products) => products.map((product) =>
          product.id === productId
            ? { ...product, authors: [...product.authors, { ...author, user: candidate }] }
            : product
        ));
        this.successMessage.set('El autor se agregó al producto.');
      }),
      finalize(() => this.isSaving.set(false))
    );
  }

  removeAuthor(productId: number, authorId: number): Observable<void> {
    this.isSaving.set(true);
    this.clearMessages();

    return this.service.removeAuthor(authorId).pipe(
      tap(() => {
        this.productsState.update((products) => products.map((product) =>
          product.id === productId
            ? { ...product, authors: product.authors.filter((author) => author.id !== authorId) }
            : product
        ));
        this.successMessage.set('El autor se quitó del producto.');
      }),
      finalize(() => this.isSaving.set(false))
    );
  }

  uploadFile(productId: number, upload: ProductFileUpload): Observable<ProductFile> {
    this.isUploading.set(true);
    this.clearMessages();

    return this.service.uploadFile(productId, upload).pipe(
      tap((file) => {
        this.productsState.update((products) => products.map((product) =>
          product.id === productId
            ? { ...product, files: [...product.files, file] }
            : product
        ));
      }),
      finalize(() => this.isUploading.set(false))
    );
  }

  deleteFile(productId: number, productFileId: number): Observable<void> {
    this.isUploading.set(true);
    this.clearMessages();

    return this.service.deleteFile(productId, productFileId).pipe(
      tap(() => this.productsState.update((products) => products.map((product) =>
        product.id === productId
          ? { ...product, files: product.files.filter((file) => file.id !== productFileId) }
          : product
      ))),
      finalize(() => this.isUploading.set(false))
    );
  }

  downloadFile(productFileId: number): Observable<Blob> {
    return this.service.downloadFile(productFileId);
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
    request: Observable<Product>,
    successMessage: string,
    updateProducts: (product: Product) => void
  ): Observable<Product> {
    this.isSaving.set(true);
    this.clearMessages();

    return request.pipe(
      tap((product) => {
        updateProducts(product);
        this.successMessage.set(successMessage);
      }),
      finalize(() => this.isSaving.set(false))
    );
  }
}
