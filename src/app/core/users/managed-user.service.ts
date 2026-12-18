import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ManagedUser,
  ManagedUserCreate,
  ManagedUsersPage,
  ManagedUsersQuery,
  ManagedUserUpdate
} from './managed-user.models';
import { ManagedUserRepository } from './managed-user.repository';

@Injectable({ providedIn: 'root' })
export class ManagedUserService {
  private readonly repository = inject(ManagedUserRepository);

  list(query: ManagedUsersQuery): Observable<ManagedUsersPage> {
    return this.repository.list(query);
  }

  create(user: ManagedUserCreate): Observable<ManagedUser> {
    return this.repository.create(user);
  }

  update(id: number, changes: ManagedUserUpdate): Observable<ManagedUser> {
    return this.repository.update(id, changes);
  }
}
