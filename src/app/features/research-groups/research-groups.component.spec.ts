import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Reference } from '../../core/references/reference.models';
import { ResearchGroup, ResearchGroupsPageData } from '../../core/research-groups/research-group.models';
import { ResearchGroupsComponent } from './research-groups.component';

const groupsUrl = `${environment.backendUrl}/api/research-groups`;

const researchGroupType: Reference = {
  id: 4,
  ref_value: 'research_group',
  ref_name: 'Grupo de investigación',
  category: 'research_group_types',
  color: null,
  ref_table: 'research_group_types',
  is_active: true,
  created_at: '2026-01-01T00:00:00.000000Z',
  updated_at: '2026-01-01T00:00:00.000000Z'
};

const group: ResearchGroup = {
  id: 8,
  name: 'Grupo de software',
  code: 'GISOFT',
  group_type_id: researchGroupType.id,
  description: 'Investigación en software.',
  institution: 'Universidad de Nariño',
  is_active: true,
  created_at: '2026-01-01T00:00:00.000000Z',
  updated_at: '2026-01-01T00:00:00.000000Z'
};

const resolverData: ResearchGroupsPageData = {
  groups: [group],
  groupTypes: [researchGroupType],
  loadError: null
};

describe('ResearchGroupsComponent', () => {
  let fixture: ComponentFixture<ResearchGroupsComponent>;
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResearchGroupsComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { researchGroups: resolverData } } }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ResearchGroupsComponent);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('shows resolver-loaded groups and searches by institution', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Grupo de software');
    expect(fixture.nativeElement.textContent).toContain('Grupo de investigación');

    const search = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'Universidad de Nariño';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Grupo de software');
    expect(fixture.nativeElement.textContent).toContain('1 resultado');
  });

  it('creates a group with its selected reference type', () => {
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.page-heading .primary-button') as HTMLButtonElement).click();
    fixture.detectChanges();

    const setValue = (selector: string, value: string): void => {
      const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };

    setValue('[formcontrolname="name"]', 'Semillero de datos');
    setValue('[formcontrolname="code"]', 'SEDATA');
    setValue('[formcontrolname="institution"]', 'Universidad de Nariño');
    setValue('[formcontrolname="description"]', 'Explora ciencia de datos.');
    const typeSelect = fixture.nativeElement.querySelector('[formcontrolname="group_type_id"]') as HTMLSelectElement;
    typeSelect.value = '1: 4';
    typeSelect.dispatchEvent(new Event('change'));
    (fixture.nativeElement.querySelector('.editor-dialog form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    const request = httpTestingController.expectOne(groupsUrl);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      name: 'Semillero de datos',
      code: 'SEDATA',
      group_type_id: researchGroupType.id,
      institution: 'Universidad de Nariño',
      description: 'Explora ciencia de datos.',
      is_active: true
    });
    request.flush({
      data: {
        ...group,
        id: 9,
        name: 'Semillero de datos',
        code: 'SEDATA',
        description: 'Explora ciencia de datos.'
      }
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Semillero de datos');
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('updates an existing group', () => {
    fixture.detectChanges();
    const editButton = fixture.nativeElement.querySelector('.row-action') as HTMLButtonElement;
    editButton.click();
    fixture.detectChanges();

    const name = fixture.nativeElement.querySelector('[formcontrolname="name"]') as HTMLInputElement;
    name.value = 'Grupo actualizado';
    name.dispatchEvent(new Event('input'));
    (fixture.nativeElement.querySelector('.editor-dialog form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    const request = httpTestingController.expectOne(`${groupsUrl}/${group.id}`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      name: 'Grupo actualizado',
      code: group.code,
      group_type_id: group.group_type_id,
      institution: group.institution,
      description: group.description,
      is_active: true
    });
    request.flush({ data: { ...group, name: 'Grupo actualizado' } });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Grupo actualizado');
  });

  it('confirms deletion before removing a group from the directory', () => {
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('[aria-label="Eliminar Grupo de software"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alertdialog"]')).not.toBeNull();

    (fixture.nativeElement.querySelector('.danger-button') as HTMLButtonElement).click();
    const request = httpTestingController.expectOne(`${groupsUrl}/${group.id}`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Aún no hay grupos registrados');
  });
});
