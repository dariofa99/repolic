import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Reference } from '../references/reference.models';
import { ResearchGroup } from '../research-groups/research-group.models';
import { Product, ProductsPageData } from './product.models';
import { productsResolver } from './products.resolver';

const productsUrl = `${environment.backendUrl.replace(/\/$/, '')}/api/products`;
const referencesUrl = `${environment.backendUrl.replace(/\/$/, '')}/api/references`;
const researchGroupsUrl = `${environment.backendUrl.replace(/\/$/, '')}/api/research-groups`;

function reference(id: number, value: string, name: string, table: string): Reference {
  return {
    id,
    ref_value: value,
    ref_name: name,
    category: table,
    color: null,
    ref_table: table,
    is_active: true,
    created_at: '2026-01-01T00:00:00.000000Z',
    updated_at: '2026-01-01T00:00:00.000000Z'
  };
}

describe('productsResolver', () => {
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

  it('resolves products and their catalogs before route activation', (done) => {
    const result = TestBed.runInInjectionContext(() => productsResolver(
      {} as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot
    )) as Observable<ProductsPageData>;
    let resolvedData: ProductsPageData | undefined;

    result.subscribe((data) => {
      resolvedData = data;
    });

    const products: Product[] = [{
      id: 1,
      title: 'Aplicación académica',
      slug: 'aplicacion-academica',
      description: null,
      abstract: null,
      product_type_id: 1,
      research_group_id: null,
      creation_date: null,
      publication_date: null,
      publication_status_id: null,
      registration_status_id: 3,
      repository_url: 'https://github.com/universidad/aplicacion',
      observations: null,
      created_by: 2,
      updated_by: null,
      created_at: '2026-01-01T00:00:00.000000Z',
      updated_at: '2026-01-01T00:00:00.000000Z',
      deleted_at: null,
      files: [],
      authors: []
    }];
    const references: Reference[] = [
      reference(1, 'digital_resource', 'Recurso digital', 'product_types'),
      reference(2, 'published', 'Publicado', 'publication_statuses'),
      reference(3, 'draft', 'Borrador', 'product_registration_statuses'),
      reference(4, 'main_product', 'Producto principal', 'product_file_categories'),
      reference(5, 'research_group', 'Grupo', 'research_group_types')
    ];
    const researchGroups: ResearchGroup[] = [{
      id: 7,
      name: 'Grupo de prueba',
      code: 'GPRUEBA',
      group_type_id: 5,
      description: null,
      institution: 'Universidad de Nariño',
      is_active: true,
      created_at: '2026-01-01T00:00:00.000000Z',
      updated_at: '2026-01-01T00:00:00.000000Z'
    }];

    httpTestingController.expectOne(productsUrl).flush({
      data: products,
      meta: { last_page: 1 }
    });
    httpTestingController.expectOne(referencesUrl).flush({
      data: references,
      meta: { last_page: 1 }
    });
    httpTestingController.expectOne(researchGroupsUrl).flush({
      data: researchGroups,
      meta: { last_page: 1 }
    });

    expect(resolvedData?.products).toEqual(products);
    expect(resolvedData?.productTypes).toEqual([references[0]]);
    expect(resolvedData?.publicationStatuses).toEqual([references[1]]);
    expect(resolvedData?.registrationStatuses).toEqual([references[2]]);
    expect(resolvedData?.fileCategories).toEqual([references[3]]);
    expect(resolvedData?.researchGroups).toEqual(researchGroups);
    expect(resolvedData?.loadError).toBeNull();
    done();
  });

  it('returns an explicit load error when products cannot be loaded', (done) => {
    const result = TestBed.runInInjectionContext(() => productsResolver(
      {} as ActivatedRouteSnapshot,
      {} as RouterStateSnapshot
    )) as Observable<ProductsPageData>;

    result.subscribe((data) => {
      expect(data.products).toEqual([]);
      expect(data.productTypes).toEqual([]);
      expect(data.researchGroups).toEqual([]);
      expect(data.loadError).toContain('conectar con el servidor');
      done();
    });

    const productsRequest = httpTestingController.expectOne(productsUrl);
    httpTestingController.expectOne(referencesUrl).flush({
      data: [],
      meta: { last_page: 1 }
    });
    httpTestingController.expectOne(researchGroupsUrl).flush({
      data: [],
      meta: { last_page: 1 }
    });
    productsRequest.error(new ProgressEvent('error'));
  });
});
