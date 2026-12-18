import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthorCandidate, Product, ProductAuthor, ProductFile } from '../products/product.models';
import { StudentProductFileUpload, StudentProductPayload } from './student-product.models';

interface ProductPageResponse {
  data: Product[];
  meta: {
    last_page: number;
  };
}

interface ProductResourceResponse {
  data: Product;
}

interface ProductFileResourceResponse {
  data: ProductFile;
}

interface ProductAuthorResourceResponse {
  data: ProductAuthor;
}

interface AuthorCandidatesResponse {
  data: AuthorCandidate[];
}

@Injectable({ providedIn: 'root' })
export class StudentProductRepository {
  private readonly http = inject(HttpClient);
  private readonly studentEndpoint = `${environment.backendUrl.replace(/\/$/, '')}/api/student`;
  private readonly endpoint = `${this.studentEndpoint}/products`;
  private readonly filesEndpoint = `${environment.backendUrl.replace(/\/$/, '')}/api/student/product-files`;

  list(): Observable<Product[]> {
    return this.http.get<ProductPageResponse>(this.endpoint).pipe(
      switchMap((firstPage) => {
        const pages = Array.from(
          { length: Math.max(0, firstPage.meta.last_page - 1) },
          (_, index) => index + 2
        );

        if (pages.length === 0) {
          return of(firstPage.data);
        }

        return forkJoin(pages.map((page) =>
          this.http.get<ProductPageResponse>(this.endpoint, {
            params: new HttpParams().set('page', page)
          })
        )).pipe(map((remainingPages) =>
          [...firstPage.data, ...remainingPages.flatMap((page) => page.data)]
        ));
      })
    );
  }

  find(id: number): Observable<Product> {
    return this.http.get<ProductResourceResponse>(`${this.endpoint}/${id}`)
      .pipe(map((response) => response.data));
  }

  create(product: StudentProductPayload): Observable<Product> {
    return this.http.post<ProductResourceResponse>(this.endpoint, product)
      .pipe(map((response) => response.data));
  }

  update(id: number, product: StudentProductPayload): Observable<Product> {
    return this.http.patch<ProductResourceResponse>(`${this.endpoint}/${id}`, product)
      .pipe(map((response) => response.data));
  }

  searchAuthorCandidates(search: string, productId: number | null): Observable<AuthorCandidate[]> {
    const endpoint = productId === null
      ? `${this.studentEndpoint}/author-candidates`
      : `${this.endpoint}/${productId}/author-candidates`;

    const trimmed = search.trim();
    const params = trimmed ? new HttpParams().set('search', trimmed) : new HttpParams();

    return this.http.get<AuthorCandidatesResponse>(endpoint, { params })
      .pipe(map((response) => response.data));
  }

  addAuthor(productId: number, userId: number, authorRoleId: number): Observable<ProductAuthor> {
    return this.http.post<ProductAuthorResourceResponse>(`${this.endpoint}/${productId}/authors`, {
      user_id: userId,
      author_role_id: authorRoleId
    }).pipe(map((response) => response.data));
  }

  updateAuthorRole(productId: number, authorId: number, authorRoleId: number): Observable<ProductAuthor> {
    return this.http.patch<ProductAuthorResourceResponse>(
      `${this.endpoint}/${productId}/authors/${authorId}`,
      { author_role_id: authorRoleId }
    ).pipe(map((response) => response.data));
  }

  removeAuthor(productId: number, authorId: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${productId}/authors/${authorId}`);
  }

  uploadFile(productId: number, upload: StudentProductFileUpload): Observable<ProductFile> {
    const body = new FormData();
    body.append('file', upload.file, upload.file.name);

    if (upload.file_category_id !== null) {
      body.append('file_category_id', String(upload.file_category_id));
    }

    return this.http.post<ProductFileResourceResponse>(`${this.endpoint}/${productId}/files`, body)
      .pipe(map((response) => response.data));
  }

  downloadFile(id: number): Observable<Blob> {
    return this.http.get(`${this.filesEndpoint}/${id}/download`, { responseType: 'blob' });
  }
}
