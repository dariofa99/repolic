import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Reference, ReferencePayload, ReferenceUpdate } from './reference.models';
import { ReferenceRepository } from './reference.repository';

@Injectable({ providedIn: 'root' })
export class ReferenceService {
  private readonly repository = inject(ReferenceRepository);

  list(): Observable<Reference[]> {
    return this.repository.list();
  }

  create(reference: ReferencePayload): Observable<Reference> {
    return this.repository.create(reference);
  }

  update(id: number, changes: ReferenceUpdate): Observable<Reference> {
    return this.repository.update(id, changes);
  }
}
