import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ResearchGroup, ResearchGroupPayload, ResearchGroupUpdate } from './research-group.models';

interface ResearchGroupPageResponse {
  data: ResearchGroup[];
  meta: {
    last_page: number;
  };
}

interface ResearchGroupResourceResponse {
  data: ResearchGroup;
}

@Injectable({ providedIn: 'root' })
export class ResearchGroupRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.backendUrl.replace(/\/$/, '')}/api/research-groups`;

  list(): Observable<ResearchGroup[]> {
    return this.http.get<ResearchGroupPageResponse>(this.endpoint).pipe(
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
            this.http.get<ResearchGroupPageResponse>(this.endpoint, {
              params: new HttpParams().set('page', page)
            })
          )
        ).pipe(
          map((pages) => [...firstPage.data, ...pages.flatMap((page) => page.data)])
        );
      })
    );
  }

  create(group: ResearchGroupPayload): Observable<ResearchGroup> {
    return this.http
      .post<ResearchGroupResourceResponse>(this.endpoint, group)
      .pipe(map((response) => response.data));
  }

  update(id: number, changes: ResearchGroupUpdate): Observable<ResearchGroup> {
    return this.http
      .put<ResearchGroupResourceResponse>(`${this.endpoint}/${id}`, changes)
      .pipe(map((response) => response.data));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
