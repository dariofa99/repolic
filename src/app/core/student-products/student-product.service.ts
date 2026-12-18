import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, of } from 'rxjs';
import { ReferenceService } from '../references/reference.service';
import { ResearchGroupRepository } from '../research-groups/research-group.repository';
import { AuthorCandidate, Product, ProductAuthor, ProductFile } from '../products/product.models';
import {
  StudentProductFileUpload,
  StudentProductFormData,
  StudentProductPayload,
  StudentProductsPageData
} from './student-product.models';
import { StudentProductRepository } from './student-product.repository';

@Injectable({ providedIn: 'root' })
export class StudentProductService {
  private readonly repository = inject(StudentProductRepository);
  private readonly referenceService = inject(ReferenceService);
  private readonly researchGroupRepository = inject(ResearchGroupRepository);

  loadProductsPage(): Observable<StudentProductsPageData> {
    return forkJoin({
      products: this.repository.list(),
      references: this.referenceService.list()
    });
  }

  loadFormData(productId: number | null): Observable<StudentProductFormData> {
    return forkJoin({
      product: productId === null ? of(null) : this.repository.find(productId),
      references: this.referenceService.list(),
      researchGroups: this.researchGroupRepository.list()
    }).pipe(map(({ product, references, researchGroups }) => ({
      product,
      productTypes: references.filter((reference) =>
        reference.ref_table === 'product_types' && reference.is_active
      ),
      researchGroups: researchGroups.filter((group) => group.is_active),
      authorRoles: references.filter((reference) =>
        reference.ref_table === 'author_roles' && reference.is_active
      )
    })));
  }

  create(payload: StudentProductPayload): Observable<Product> {
    return this.repository.create(payload);
  }

  update(id: number, payload: StudentProductPayload): Observable<Product> {
    return this.repository.update(id, payload);
  }

  searchAuthorCandidates(search: string, productId: number | null): Observable<AuthorCandidate[]> {
    return this.repository.searchAuthorCandidates(search, productId);
  }

  addAuthor(productId: number, userId: number, authorRoleId: number): Observable<ProductAuthor> {
    return this.repository.addAuthor(productId, userId, authorRoleId);
  }

  updateAuthorRole(productId: number, authorId: number, authorRoleId: number): Observable<ProductAuthor> {
    return this.repository.updateAuthorRole(productId, authorId, authorRoleId);
  }

  removeAuthor(productId: number, authorId: number): Observable<void> {
    return this.repository.removeAuthor(productId, authorId);
  }

  uploadFile(
    productId: number,
    upload: { file: File; file_category_id: number | null }
  ): Observable<ProductFile> {
    return this.repository.uploadFile(productId, upload);
  }

  downloadFile(id: number): Observable<Blob> {
    return this.repository.downloadFile(id);
  }
}
