import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ManagedUser,
  ManagedUserCreate,
  ManagedUsersPage,
  ManagedUsersQuery,
  ManagedUserUpdate
} from './managed-user.models';

interface ManagedUsersPageResponse {
  data: ManagedUser[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
  };
}

interface ManagedUserResponse {
  data: ManagedUser;
}

@Injectable({ providedIn: 'root' })
export class ManagedUserRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.backendUrl.replace(/\/$/, '')}/api/users`;

  list(query: ManagedUsersQuery): Observable<ManagedUsersPage> {
    const params = new HttpParams()
      .set('search', query.search)
      .set('status', query.status)
      .set('page', query.page);

    return this.http.get<ManagedUsersPageResponse>(this.endpoint, { params }).pipe(
      map((response) => ({
        users: response.data,
        currentPage: response.meta.current_page,
        lastPage: response.meta.last_page,
        total: response.meta.total
      }))
    );
  }

  create(user: ManagedUserCreate): Observable<ManagedUser> {
    return this.http.post<ManagedUserResponse>(this.endpoint, user)
      .pipe(map((response) => response.data));
  }

  update(id: number, changes: ManagedUserUpdate): Observable<ManagedUser> {
    return this.http.patch<ManagedUserResponse>(`${this.endpoint}/${id}`, changes)
      .pipe(map((response) => response.data));
  }
}
