import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Reference } from '../../core/references/reference.models';
import { ReferencesComponent } from './references.component';

const referencesUrl = `${environment.backendUrl}/api/references`;

const productType: Reference = {
  id: 1,
  ref_value: 'digital_resource',
  ref_name: 'Recurso educativo digital',
  category: 'product_types',
  color: '#2563EB',
  ref_table: 'product_types',
  is_active: true,
  created_at: '2026-01-01T00:00:00.000000Z',
  updated_at: '2026-01-01T00:00:00.000000Z'
};

const publicationStatus: Reference = {
  ...productType,
  id: 2,
  ref_value: 'published',
  ref_name: 'Publicado',
  category: 'publication_statuses',
  color: '#16A34A',
  ref_table: 'publication_statuses'
};

describe('ReferencesComponent', () => {
  let fixture: ComponentFixture<ReferencesComponent>;
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReferencesComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ReferencesComponent);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('loads all API pages and filters references by search text', () => {
    fixture.detectChanges();
    httpTestingController.expectOne(referencesUrl).flush({
      data: [productType],
      meta: { last_page: 2 }
    });
    httpTestingController.expectOne((request) =>
      request.url === referencesUrl && request.params.get('page') === '2'
    ).flush({
      data: [publicationStatus],
      meta: { last_page: 2 }
    });
    fixture.detectChanges();

    const search = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'publicado';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Publicado');
    expect(fixture.nativeElement.textContent).not.toContain('Recurso educativo digital');
    expect(fixture.nativeElement.textContent).toContain('1 resultado');
  });

  it('creates a reference using the selected catalog and refreshes the visible list', () => {
    fixture.detectChanges();
    httpTestingController.expectOne(referencesUrl).flush({
      data: [productType],
      meta: { last_page: 1 }
    });
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.page-heading .primary-button') as HTMLButtonElement).click();
    fixture.detectChanges();

    const setValue = (selector: string, value: string): void => {
      const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };

    setValue('[formcontrolname="ref_name"]', 'Aplicación educativa');
    setValue('[formcontrolname="ref_value"]', 'educational_app');
    setValue('[formcontrolname="color"]', '#0D47A1');
    const catalogSelect = fixture.nativeElement.querySelector('[formcontrolname="ref_table"]') as HTMLSelectElement;
    catalogSelect.value = 'publication_statuses';
    catalogSelect.dispatchEvent(new Event('change'));
    (fixture.nativeElement.querySelector('.editor-dialog form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    const request = httpTestingController.expectOne(referencesUrl);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      ref_name: 'Aplicación educativa',
      ref_value: 'educational_app',
      category: 'publication_statuses',
      color: '#0D47A1',
      ref_table: 'publication_statuses',
      is_active: true
    });
    request.flush({
      data: {
        ...productType,
        id: 3,
        ref_value: 'educational_app',
        ref_name: 'Aplicación educativa',
        color: '#0D47A1'
      }
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Aplicación educativa');
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('deactivates a reference without deleting its catalog record', () => {
    fixture.detectChanges();
    httpTestingController.expectOne(referencesUrl).flush({
      data: [productType],
      meta: { last_page: 1 }
    });
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('[aria-label="Desactivar Recurso educativo digital"]') as HTMLButtonElement).click();
    const request = httpTestingController.expectOne(`${referencesUrl}/1`);

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ is_active: false });
    request.flush({ data: { ...productType, is_active: false } });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Inactiva');
    expect(fixture.nativeElement.textContent).toContain('1 resultado');
  });
});
