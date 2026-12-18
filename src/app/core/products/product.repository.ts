import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Product,
  AuthorCandidate,
  ProductFile,
  ProductFileUpload,
  ProductAuthor,
  ProductPayload,
  ProductUpdate
} from './product.models';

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

interface ProductAuthorCandidatesResponse {
  data: AuthorCandidate[];
}

interface ProductAuthorResourceResponse {
  data: ProductAuthor;
}

@Injectable({ providedIn: 'root' })
export class ProductRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.backendUrl.replace(/\/$/, '')}/api/products`;
  private readonly productFilesEndpoint = `${environment.backendUrl.replace(/\/$/, '')}/api/product-files`;
  private readonly productAuthorsEndpoint = `${environment.backendUrl.replace(/\/$/, '')}/api/product-authors`;

  list(): Observable<Product[]> {
    return this.http.get<ProductPageResponse>(this.endpoint).pipe(
      switchMap((firstPage) => {
        const remainingPages = Array.from(
          { length: Math.max(0, firstPage.meta.last_page - 1) },
          (_, index) => index + 2
        );

        if (remainingPages.length === 0) {
          return of(firstPage.data);
        }

        return forkJoin(
          remainingPages.map((page) =>
            this.http.get<ProductPageResponse>(this.endpoint, {
              params: new HttpParams().set('page', page)
            })
          )
        ).pipe(
          map((pages) => [...firstPage.data, ...pages.flatMap((page) => page.data)])
        );
      })
    );
  }

  create(product: ProductPayload): Observable<Product> {
    return this.http.post<ProductResourceResponse>(this.endpoint, product)
      .pipe(map((response) => response.data));
  }

  update(id: number, changes: ProductUpdate): Observable<Product> {
    return this.http.put<ProductResourceResponse>(`${this.endpoint}/${id}`, changes)
      .pipe(map((response) => response.data));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }

  searchAuthorCandidates(productId: number, search: string): Observable<AuthorCandidate[]> {
    return this.http.get<ProductAuthorCandidatesResponse>(
      `${this.endpoint}/${productId}/author-candidates`,
      { params: new HttpParams().set('search', search) }
    ).pipe(map((response) => response.data));
  }

  addAuthor(productId: number, userId: number): Observable<ProductAuthor> {
    return this.http.post<ProductAuthorResourceResponse>(this.productAuthorsEndpoint, {
      product_id: productId,
      user_id: userId
    }).pipe(map((response) => response.data));
  }

  removeAuthor(authorId: number): Observable<void> {
    return this.http.delete<void>(`${this.productAuthorsEndpoint}/${authorId}`);
  }

  uploadFile(productId: number, upload: ProductFileUpload): Observable<ProductFile> {
    const body = new FormData();
    body.append('file', upload.file, upload.file.name);

    if (upload.file_category_id !== null) {
      body.append('file_category_id', String(upload.file_category_id));
    }
    if (upload.version_label !== null) {
      body.append('version_label', upload.version_label);
    }
    if (upload.observations !== null) {
      body.append('observations', upload.observations);
    }

    return this.http
      .post<ProductFileResourceResponse>(`${this.endpoint}/${productId}/files`, body)
      .pipe(map((response) => response.data));
  }

  deleteFile(productId: number, productFileId: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${productId}/files/${productFileId}`);
  }

  downloadFile(productFileId: number): Observable<Blob> {
    return this.http.get(`${this.productFilesEndpoint}/${productFileId}/download`, {
      responseType: 'blob'
    });
  }
}
