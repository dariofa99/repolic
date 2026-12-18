import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Reference, ReferencePayload, ReferenceUpdate } from './reference.models';

interface ReferencePageResponse {
  data: Reference[];
  meta: {
    last_page: number;
  };
}

interface ReferenceResourceResponse {
  data: Reference;
}

@Injectable({ providedIn: 'root' })
export class ReferenceRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.backendUrl.replace(/\/$/, '')}/api/references`;

  list(): Observable<Reference[]> {
    return this.http.get<ReferencePageResponse>(this.endpoint).pipe(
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
            this.http.get<ReferencePageResponse>(this.endpoint, {
              params: new HttpParams().set('page', page)
            })
          )
        ).pipe(
          map((pages) => [...firstPage.data, ...pages.flatMap((page) => page.data)])
        );
      })
    );
  }

  create(reference: ReferencePayload): Observable<Reference> {
    return this.http
      .post<ReferenceResourceResponse>(this.endpoint, reference)
      .pipe(map((response) => response.data));
  }

  update(id: number, changes: ReferenceUpdate): Observable<Reference> {
    return this.http
      .put<ReferenceResourceResponse>(`${this.endpoint}/${id}`, changes)
      .pipe(map((response) => response.data));
  }
}
