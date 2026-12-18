import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ResearchGroupFacade } from '../../core/research-groups/research-group.facade';
import { ResearchGroup, ResearchGroupPayload, ResearchGroupsPageData } from '../../core/research-groups/research-group.models';

@Component({
  selector: 'app-research-groups',
  imports: [ReactiveFormsModule],
  templateUrl: './research-groups.component.html',
  styleUrl: './research-groups.component.css'
})
export class ResearchGroupsComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  protected readonly facade = inject(ResearchGroupFacade);
  protected readonly searchTerm = signal('');
  protected readonly statusFilter = signal('all');
  protected readonly editorOpen = signal(false);
  protected readonly editingGroup = signal<ResearchGroup | null>(null);
  protected readonly deletingGroup = signal<ResearchGroup | null>(null);
  protected readonly filteredGroups = computed(() => {
    const term = this.searchTerm().trim().toLocaleLowerCase();
    const status = this.statusFilter();

    return this.facade.groups().filter((group) => {
      const groupType = this.groupTypeName(group.group_type_id).toLocaleLowerCase();
      const matchesSearch = !term
        || group.name.toLocaleLowerCase().includes(term)
        || (group.code ?? '').toLocaleLowerCase().includes(term)
        || (group.institution ?? '').toLocaleLowerCase().includes(term)
        || groupType.includes(term);
      const matchesStatus = status === 'all'
        || (status === 'active' && group.is_active)
        || (status === 'inactive' && !group.is_active);

      return matchesSearch && matchesStatus;
    });
  });

  protected readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    code: ['', Validators.maxLength(50)],
    group_type_id: [null as number | null],
    institution: ['', Validators.maxLength(200)],
    description: [''],
    is_active: [true]
  });

  ngOnInit(): void {
    this.facade.initialize(this.route.snapshot.data['researchGroups'] as ResearchGroupsPageData);
  }

  protected openCreateForm(): void {
    this.facade.clearMessages();
    this.editingGroup.set(null);
    this.form.reset({
      name: '',
      code: '',
      group_type_id: null,
      institution: '',
      description: '',
      is_active: true
    });
    this.editorOpen.set(true);
  }

  protected openEditForm(group: ResearchGroup): void {
    this.facade.clearMessages();
    this.editingGroup.set(group);
    this.form.reset({
      name: group.name,
      code: group.code ?? '',
      group_type_id: group.group_type_id,
      institution: group.institution ?? '',
      description: group.description ?? '',
      is_active: group.is_active
    });
    this.editorOpen.set(true);
  }

  protected closeEditor(): void {
    if (!this.facade.isSaving()) {
      this.editorOpen.set(false);
    }
  }

  protected saveGroup(): void {
    this.facade.clearMessages();

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const group: ResearchGroupPayload = {
      ...value,
      name: value.name.trim(),
      code: value.code.trim() || null,
      institution: value.institution.trim() || null,
      description: value.description.trim() || null
    };
    const editing = this.editingGroup();
    const request = editing
      ? this.facade.update(editing.id, group)
      : this.facade.create(group);

    request.subscribe({
      next: () => this.editorOpen.set(false),
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected toggleActive(group: ResearchGroup): void {
    this.facade.update(group.id, { is_active: !group.is_active }).subscribe({
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected requestDelete(group: ResearchGroup): void {
    this.facade.clearMessages();
    this.deletingGroup.set(group);
  }

  protected cancelDelete(): void {
    if (!this.facade.isSaving()) {
      this.deletingGroup.set(null);
    }
  }

  protected confirmDelete(): void {
    const group = this.deletingGroup();

    if (!group) {
      return;
    }

    this.facade.delete(group.id).subscribe({
      next: () => this.deletingGroup.set(null),
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected handleSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  protected handleStatusFilter(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
  }

  protected groupTypeName(id: number | null): string {
    if (id === null) {
      return 'Sin tipo asignado';
    }

    return this.facade.groupTypes().find((groupType) => groupType.id === id)?.ref_name ?? 'Tipo no disponible';
  }

  protected clearFilters(): void {
    this.searchTerm.set('');
    this.statusFilter.set('all');
  }
}
