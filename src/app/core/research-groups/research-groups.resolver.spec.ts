import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Reference } from '../references/reference.models';
import { ResearchGroup, ResearchGroupsPageData } from './research-group.models';
import { researchGroupsResolver } from './research-groups.resolver';

const groupsUrl = `${environment.backendUrl}/api/research-groups`;
const referencesUrl = `${environment.backendUrl}/api/references`;

describe('researchGroupsResolver', () => {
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

  it('resolves groups and only research group type references before route activation', (done) => {
    const result = TestBed.runInInjectionContext(() => researchGroupsResolver(
      {} as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot
    )) as Observable<ResearchGroupsPageData>;
    let resolvedData: ResearchGroupsPageData | undefined;

    result.subscribe((data) => {
      resolvedData = data;
    });

    const groups: ResearchGroup[] = [{
      id: 1,
      name: 'Grupo de prueba',
      code: 'GPRUEBA',
      group_type_id: 1,
      description: null,
      institution: null,
      is_active: true,
      created_at: '2026-01-01T00:00:00.000000Z',
      updated_at: '2026-01-01T00:00:00.000000Z'
    }];
    const references: Reference[] = [{
      id: 1,
      ref_value: 'research_group',
      ref_name: 'Grupo de investigación',
      category: 'research_group_types',
      color: null,
      ref_table: 'research_group_types',
      is_active: true,
      created_at: '2026-01-01T00:00:00.000000Z',
      updated_at: '2026-01-01T00:00:00.000000Z'
    }, {
      id: 2,
      ref_value: 'article',
      ref_name: 'Artículo',
      category: 'product_types',
      color: null,
      ref_table: 'product_types',
      is_active: true,
      created_at: '2026-01-01T00:00:00.000000Z',
      updated_at: '2026-01-01T00:00:00.000000Z'
    }];

    httpTestingController.expectOne(groupsUrl).flush({
      data: groups,
      meta: { last_page: 1 }
    });
    httpTestingController.expectOne(referencesUrl).flush({
      data: references,
      meta: { last_page: 1 }
    });

    expect(resolvedData?.groups).toEqual(groups);
    expect(resolvedData?.groupTypes).toEqual([references[0]]);
    expect(resolvedData?.loadError).toBeNull();
    done();
  });

  it('returns an explicit error state when the groups cannot be loaded', (done) => {
    const result = TestBed.runInInjectionContext(() => researchGroupsResolver(
      {} as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot
    )) as Observable<ResearchGroupsPageData>;

    result.subscribe((data) => {
      expect(data.groups).toEqual([]);
      expect(data.groupTypes).toEqual([]);
      expect(data.loadError).toContain('conectar con el servidor');
      done();
    });

    httpTestingController.expectOne(referencesUrl).flush({
      data: [],
      meta: { last_page: 1 }
    });
    httpTestingController.expectOne(groupsUrl).error(new ProgressEvent('error'));
  });
});
