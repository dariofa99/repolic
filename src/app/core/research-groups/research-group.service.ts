import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { ReferenceService } from '../references/reference.service';
import {
  ResearchGroup,
  ResearchGroupPayload,
  ResearchGroupsPageData,
  ResearchGroupUpdate
} from './research-group.models';
import { ResearchGroupRepository } from './research-group.repository';

@Injectable({ providedIn: 'root' })
export class ResearchGroupService {
  private readonly repository = inject(ResearchGroupRepository);
  private readonly referenceService = inject(ReferenceService);

  loadPage(): Observable<ResearchGroupsPageData> {
    return forkJoin({
      groups: this.repository.list(),
      references: this.referenceService.list()
    }).pipe(
      map(({ groups, references }) => ({
        groups,
        groupTypes: references.filter((reference) => reference.ref_table === 'research_group_types'),
        loadError: null
      }))
    );
  }

  create(group: ResearchGroupPayload): Observable<ResearchGroup> {
    return this.repository.create(group);
  }

  update(id: number, changes: ResearchGroupUpdate): Observable<ResearchGroup> {
    return this.repository.update(id, changes);
  }

  delete(id: number): Observable<void> {
    return this.repository.delete(id);
  }
}
