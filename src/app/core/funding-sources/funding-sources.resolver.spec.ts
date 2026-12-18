import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Reference } from '../references/reference.models';
import { FundingSource, FundingSourcesPageData } from './funding-source.models';
import { fundingSourcesResolver } from './funding-sources.resolver';

const fundingSourcesUrl = `${environment.backendUrl}/api/funding-sources`;
const referencesUrl = `${environment.backendUrl}/api/references`;

describe('fundingSourcesResolver', () => {
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('resolves funding sources and only funding source type references before route activation', (done) => {
    const result = TestBed.runInInjectionContext(() => fundingSourcesResolver(
      {} as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot
    )) as Observable<FundingSourcesPageData>;
    let resolvedData: FundingSourcesPageData | undefined;

    result.subscribe((data) => {
      resolvedData = data;
    });

    const fundingSources: FundingSource[] = [{
      id: 1,
      name: 'Fondo institucional',
      source_type_id: 4,
      institution: 'Universidad de Nariño',
      description: null,
      is_active: true,
      created_at: '2026-01-01T00:00:00.000000Z',
      updated_at: '2026-01-01T00:00:00.000000Z'
    }];
    const references: Reference[] = [{
      id: 4,
      ref_value: 'institutional',
      ref_name: 'Financiación institucional',
      category: 'funding_source_types',
      color: null,
      ref_table: 'funding_source_types',
      is_active: true,
      created_at: '2026-01-01T00:00:00.000000Z',
      updated_at: '2026-01-01T00:00:00.000000Z'
    }, {
      id: 5,
      ref_value: 'article',
      ref_name: 'Artículo',
      category: 'product_types',
      color: null,
      ref_table: 'product_types',
      is_active: true,
      created_at: '2026-01-01T00:00:00.000000Z',
      updated_at: '2026-01-01T00:00:00.000000Z'
    }];

    httpTestingController.expectOne(fundingSourcesUrl).flush({
      data: fundingSources,
      meta: { last_page: 1 }
    });
    httpTestingController.expectOne(referencesUrl).flush({
      data: references,
      meta: { last_page: 1 }
    });

    expect(resolvedData?.fundingSources).toEqual(fundingSources);
    expect(resolvedData?.sourceTypes).toEqual([references[0]]);
    expect(resolvedData?.loadError).toBeNull();
    done();
  });

  it('returns an explicit error state when funding sources cannot be loaded', (done) => {
    const result = TestBed.runInInjectionContext(() => fundingSourcesResolver(
      {} as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot
    )) as Observable<FundingSourcesPageData>;

    result.subscribe((data) => {
      expect(data.fundingSources).toEqual([]);
      expect(data.sourceTypes).toEqual([]);
      expect(data.loadError).toContain('conectar con el servidor');
      done();
    });

    httpTestingController.expectOne(referencesUrl).flush({
      data: [],
      meta: { last_page: 1 }
    });
    httpTestingController.expectOne(fundingSourcesUrl).error(new ProgressEvent('error'));
  });
});
