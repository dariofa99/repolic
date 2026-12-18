import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Reference } from '../../core/references/reference.models';
import { FundingSource, FundingSourcesPageData } from '../../core/funding-sources/funding-source.models';
import { FundingSourcesComponent } from './funding-sources.component';

const fundingSourcesUrl = `${environment.backendUrl}/api/funding-sources`;

const sourceType: Reference = {
  id: 4,
  ref_value: 'institutional',
  ref_name: 'Financiación institucional',
  category: 'funding_source_types',
  color: null,
  ref_table: 'funding_source_types',
  is_active: true,
  created_at: '2026-01-01T00:00:00.000000Z',
  updated_at: '2026-01-01T00:00:00.000000Z'
};

const fundingSource: FundingSource = {
  id: 8,
  name: 'Fondo institucional',
  source_type_id: sourceType.id,
  description: 'Convocatoria interna.',
  institution: 'Universidad de Nariño',
  is_active: true,
  created_at: '2026-01-01T00:00:00.000000Z',
  updated_at: '2026-01-01T00:00:00.000000Z'
};

const resolverData: FundingSourcesPageData = {
  fundingSources: [fundingSource],
  sourceTypes: [sourceType],
  loadError: null
};

describe('FundingSourcesComponent', () => {
  let fixture: ComponentFixture<FundingSourcesComponent>;
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FundingSourcesComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { fundingSources: resolverData } } }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(FundingSourcesComponent);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('shows resolver-loaded funding sources and searches by institution', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Fondo institucional');
    expect(fixture.nativeElement.textContent).toContain('Financiación institucional');

    const search = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'Universidad de Nariño';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Fondo institucional');
    expect(fixture.nativeElement.textContent).toContain('1 resultado');
  });

  it('creates a funding source with its selected reference type', () => {
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.page-heading .primary-button') as HTMLButtonElement).click();
    fixture.detectChanges();

    const setValue = (selector: string, value: string): void => {
      const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };

    setValue('[formcontrolname="name"]', 'Fondo de innovación');
    setValue('[formcontrolname="institution"]', 'Universidad de Nariño');
    setValue('[formcontrolname="description"]', 'Apoyo a proyectos innovadores.');
    const typeSelect = fixture.nativeElement.querySelector('[formcontrolname="source_type_id"]') as HTMLSelectElement;
    typeSelect.value = '1: 4';
    typeSelect.dispatchEvent(new Event('change'));
    (fixture.nativeElement.querySelector('.editor-dialog form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    const request = httpTestingController.expectOne(fundingSourcesUrl);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      name: 'Fondo de innovación',
      source_type_id: sourceType.id,
      institution: 'Universidad de Nariño',
      description: 'Apoyo a proyectos innovadores.',
      is_active: true
    });
    request.flush({
      data: {
        ...fundingSource,
        id: 9,
        name: 'Fondo de innovación',
        description: 'Apoyo a proyectos innovadores.'
      }
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Fondo de innovación');
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('updates the active state of a funding source', () => {
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('[aria-label="Desactivar Fondo institucional"]') as HTMLButtonElement).click();

    const request = httpTestingController.expectOne(`${fundingSourcesUrl}/${fundingSource.id}`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ is_active: false });
    request.flush({ data: { ...fundingSource, is_active: false } });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Inactiva');
  });

  it('keeps a funding source and explains when the API refuses deletion', () => {
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('[aria-label="Eliminar Fondo institucional"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).not.toBeNull();

    (fixture.nativeElement.querySelector('.danger-button') as HTMLButtonElement).click();
    const request = httpTestingController.expectOne(`${fundingSourcesUrl}/${fundingSource.id}`);
    expect(request.request.method).toBe('DELETE');
    request.flush({
      message: 'No se puede eliminar una fuente de financiación asociada a productos. Desactívala para conservar el historial.'
    }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No se puede eliminar una fuente de financiación asociada a productos.');
    expect(fixture.nativeElement.textContent).toContain('Fondo institucional');
  });
});
