import { inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { ReferenceService } from '../references/reference.service';
import {
  FundingSource,
  FundingSourcePayload,
  FundingSourcesPageData,
  FundingSourceUpdate
} from './funding-source.models';
import { FundingSourceRepository } from './funding-source.repository';

@Injectable({ providedIn: 'root' })
export class FundingSourceService {
  private readonly repository = inject(FundingSourceRepository);
  private readonly referenceService = inject(ReferenceService);

  loadPage(): Observable<FundingSourcesPageData> {
    return forkJoin({
      fundingSources: this.repository.list(),
      references: this.referenceService.list()
    }).pipe(
      map(({ fundingSources, references }) => ({
        fundingSources,
        sourceTypes: references.filter((reference) => reference.ref_table === 'funding_source_types'),
        loadError: null
      }))
    );
  }

  create(fundingSource: FundingSourcePayload): Observable<FundingSource> {
    return this.repository.create(fundingSource);
  }

  update(id: number, changes: FundingSourceUpdate): Observable<FundingSource> {
    return this.repository.update(id, changes);
  }

  delete(id: number): Observable<void> {
    return this.repository.delete(id);
  }
}
