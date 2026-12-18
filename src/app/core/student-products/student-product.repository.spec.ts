import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { StudentProductRepository } from './student-product.repository';

const studentProductsUrl = `${environment.backendUrl.replace(/\/$/, '')}/api/student/products`;

describe('StudentProductRepository', () => {
  let repository: StudentProductRepository;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    repository = TestBed.inject(StudentProductRepository);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('loads only products from the student portal endpoint', (done) => {
    repository.list().subscribe((products) => {
      expect(products).toEqual([]);
      done();
    });

    const request = httpTestingController.expectOne(studentProductsUrl);
    expect(request.request.method).toBe('GET');
    request.flush({ data: [], meta: { last_page: 1 } });
  });

  it('submits a product to the student-owned product endpoint', (done) => {
    const payload = {
      title: 'Student product',
      slug: 'student-product',
      description: null,
      abstract: null,
      product_type_id: 3,
      research_group_id: null,
      creation_date: null,
      publication_date: null,
      repository_url: null
    };

    repository.create(payload).subscribe((product) => {
      expect(product.id).toBe(12);
      done();
    });

    const request = httpTestingController.expectOne(studentProductsUrl);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    request.flush({ data: { id: 12, ...payload } });
  });

  it('uploads a file through the student-owned product endpoint', (done) => {
    const file = new File(['source'], 'source.zip', { type: 'application/zip' });

    repository.uploadFile(12, { file, file_category_id: null }).subscribe((uploadedFile) => {
      expect(uploadedFile.id).toBe(8);
      done();
    });

    const request = httpTestingController.expectOne(`${studentProductsUrl}/12/files`);
    expect(request.request.method).toBe('POST');
    expect((request.request.body.get('file') as File).name).toBe('source.zip');
    request.flush({ data: { id: 8, product_id: 12, file_id: 17 } });
  });

  it('assigns, changes and removes authors with their selected role', () => {
    const author = {
      id: 18,
      product_id: 12,
      user_id: 7,
      author_role_id: 3,
      author_order: 2,
      is_corresponding_author: false,
      contribution: null,
      created_at: '2026-01-01T00:00:00.000000Z',
      updated_at: '2026-01-01T00:00:00.000000Z',
      user: { id: 7, name: 'Coauthor Name' },
      author_role: { id: 3, ref_value: 'coauthor', ref_name: 'Coautor' }
    };
    let addedAuthorId = 0;
    let updatedRole = '';

    repository.addAuthor(12, 7, 3).subscribe((result) => {
      addedAuthorId = result.id;
    });
    const addRequest = httpTestingController.expectOne(`${studentProductsUrl}/12/authors`);
    expect(addRequest.request.method).toBe('POST');
    expect(addRequest.request.body).toEqual({ user_id: 7, author_role_id: 3 });
    addRequest.flush({ data: author });

    repository.updateAuthorRole(12, 18, 4).subscribe((result) => {
      updatedRole = result.author_role?.ref_name ?? '';
    });
    const updateRequest = httpTestingController.expectOne(`${studentProductsUrl}/12/authors/18`);
    expect(updateRequest.request.method).toBe('PATCH');
    expect(updateRequest.request.body).toEqual({ author_role_id: 4 });
    updateRequest.flush({
      data: { ...author, author_role_id: 4, author_role: { id: 4, ref_value: 'advisor', ref_name: 'Asesor' } }
    });

    repository.removeAuthor(12, 18).subscribe();
    const deleteRequest = httpTestingController.expectOne(`${studentProductsUrl}/12/authors/18`);
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);

    expect(addedAuthorId).toBe(18);
    expect(updatedRole).toBe('Asesor');
  });

  it('searches author candidates within the product owned by the student', () => {
    let candidates: { id: number; name: string }[] = [];

    repository.searchAuthorCandidates('Coauthor', 12).subscribe((result) => {
      candidates = result;
    });

    const request = httpTestingController.expectOne(
      (candidate) => candidate.url === `${studentProductsUrl}/12/author-candidates`
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('search')).toBe('Coauthor');
    request.flush({ data: [{ id: 7, name: 'Coauthor Name' }] });

    expect(candidates).toEqual([{ id: 7, name: 'Coauthor Name' }]);
  });
});
