import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FundingSource, FundingSourcePayload, FundingSourceUpdate } from './funding-source.models';

interface FundingSourcePageResponse {
  data: FundingSource[];
  meta: {
    last_page: number;
  };
}

interface FundingSourceResourceResponse {
  data: FundingSource;
}

@Injectable({ providedIn: 'root' })
export class FundingSourceRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.backendUrl.replace(/\/$/, '')}/api/funding-sources`;

  list(): Observable<FundingSource[]> {
    return this.http.get<FundingSourcePageResponse>(this.endpoint).pipe(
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
            this.http.get<FundingSourcePageResponse>(this.endpoint, {
              params: new HttpParams().set('page', page)
            })
          )
        ).pipe(
          map((pages) => [...firstPage.data, ...pages.flatMap((page) => page.data)])
        );
      })
    );
  }

  create(fundingSource: FundingSourcePayload): Observable<FundingSource> {
    return this.http
      .post<FundingSourceResourceResponse>(this.endpoint, fundingSource)
      .pipe(map((response) => response.data));
  }

  update(id: number, changes: FundingSourceUpdate): Observable<FundingSource> {
    return this.http
      .put<FundingSourceResourceResponse>(`${this.endpoint}/${id}`, changes)
      .pipe(map((response) => response.data));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
