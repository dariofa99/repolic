import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ProductRepository } from './product.repository';

const productsUrl = `${environment.backendUrl.replace(/\/$/, '')}/api/products`;
const productAuthorsUrl = `${environment.backendUrl.replace(/\/$/, '')}/api/product-authors`;

describe('ProductRepository author operations', () => {
  let repository: ProductRepository;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    repository = TestBed.inject(ProductRepository);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('searches available registered users for a product', (done) => {
    repository.searchAuthorCandidates(12, 'Researcher').subscribe((authors) => {
      expect(authors).toEqual([{ id: 7, name: 'Researcher Name' }]);
      done();
    });

    const request = httpTestingController.expectOne(
      (candidate) => candidate.url === `${productsUrl}/12/author-candidates`
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('search')).toBe('Researcher');
    request.flush({ data: [{ id: 7, name: 'Researcher Name' }] });
  });

  it('creates an author assignment for a product', (done) => {
    repository.addAuthor(12, 7).subscribe((author) => {
      expect(author.id).toBe(4);
      expect(author.product_id).toBe(12);
      expect(author.user_id).toBe(7);
      done();
    });

    const request = httpTestingController.expectOne(productAuthorsUrl);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ product_id: 12, user_id: 7 });
    request.flush({
      data: {
        id: 4,
        product_id: 12,
        user_id: 7,
        author_role_id: null,
        author_order: 1,
        is_corresponding_author: false,
        contribution: null,
        created_at: '2026-01-01T00:00:00.000000Z',
        updated_at: '2026-01-01T00:00:00.000000Z'
      }
    });
  });

  it('removes an author assignment', (done) => {
    repository.removeAuthor(4).subscribe(() => done());

    const request = httpTestingController.expectOne(`${productAuthorsUrl}/4`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
  });
});
