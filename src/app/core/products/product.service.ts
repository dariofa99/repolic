import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { ReferenceService } from '../references/reference.service';
import { ResearchGroupRepository } from '../research-groups/research-group.repository';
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
import { ProductRepository } from './product.repository';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly repository = inject(ProductRepository);
  private readonly referenceService = inject(ReferenceService);
  private readonly researchGroupRepository = inject(ResearchGroupRepository);

  loadPage(): Observable<ProductsPageData> {
    return forkJoin({
      products: this.repository.list(),
      references: this.referenceService.list(),
      researchGroups: this.researchGroupRepository.list()
    }).pipe(
      map(({ products, references, researchGroups }) => ({
        products,
        productTypes: references.filter((reference) =>
          reference.ref_table === 'product_types'
        ),
        publicationStatuses: references.filter((reference) =>
          reference.ref_table === 'publication_statuses'
        ),
        registrationStatuses: references.filter((reference) =>
          reference.ref_table === 'product_registration_statuses'
        ),
        fileCategories: references.filter((reference) =>
          reference.ref_table === 'product_file_categories'
        ),
        researchGroups,
        loadError: null
      }))
    );
  }

  create(product: ProductPayload): Observable<Product> {
    return this.repository.create(product);
  }

  update(id: number, changes: ProductUpdate): Observable<Product> {
    return this.repository.update(id, changes);
  }

  delete(id: number): Observable<void> {
    return this.repository.delete(id);
  }

  searchAuthorCandidates(productId: number, search: string): Observable<AuthorCandidate[]> {
    return this.repository.searchAuthorCandidates(productId, search);
  }

  addAuthor(productId: number, userId: number): Observable<ProductAuthor> {
    return this.repository.addAuthor(productId, userId);
  }

  removeAuthor(authorId: number): Observable<void> {
    return this.repository.removeAuthor(authorId);
  }

  uploadFile(productId: number, upload: ProductFileUpload): Observable<ProductFile> {
    return this.repository.uploadFile(productId, upload);
  }

  deleteFile(productId: number, productFileId: number): Observable<void> {
    return this.repository.deleteFile(productId, productFileId);
  }

  downloadFile(productFileId: number): Observable<Blob> {
    return this.repository.downloadFile(productFileId);
  }
}
