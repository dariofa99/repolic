import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { REFERENCE_CATALOGS, Reference, ReferencePayload } from '../../core/references/reference.models';
import { ReferenceFacade } from '../../core/references/reference.facade';

@Component({
  selector: 'app-references',
  imports: [ReactiveFormsModule],
  templateUrl: './references.component.html',
  styleUrl: './references.component.css'
})
export class ReferencesComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  protected readonly facade = inject(ReferenceFacade);
  protected readonly catalogs = REFERENCE_CATALOGS;
  protected readonly searchTerm = signal('');
  protected readonly catalogFilter = signal('all');
  protected readonly statusFilter = signal('all');
  protected readonly editorOpen = signal(false);
  protected readonly editingReference = signal<Reference | null>(null);
  protected readonly filteredReferences = computed(() => {
    const term = this.searchTerm().trim().toLocaleLowerCase();
    const catalog = this.catalogFilter();
    const status = this.statusFilter();

    return this.facade.references().filter((reference) => {
      const matchesSearch = !term
        || reference.ref_name.toLocaleLowerCase().includes(term)
        || reference.ref_value.toLocaleLowerCase().includes(term)
        || (reference.category ?? '').toLocaleLowerCase().includes(term);
      const matchesCatalog = catalog === 'all' || reference.ref_table === catalog;
      const matchesStatus = status === 'all'
        || (status === 'active' && reference.is_active)
        || (status === 'inactive' && !reference.is_active);

      return matchesSearch && matchesCatalog && matchesStatus;
    });
  });

  protected readonly form = this.formBuilder.nonNullable.group({
    ref_value: ['', [Validators.required, Validators.maxLength(100)]],
    ref_name: ['', [Validators.required, Validators.maxLength(150)]],
    category: ['', Validators.maxLength(100)],
    color: ['', Validators.pattern(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)],
    ref_table: ['product_types', Validators.required],
    is_active: [true]
  });

  ngOnInit(): void {
    this.facade.load();
  }

  protected openCreateForm(): void {
    this.facade.clearMessages();
    this.editingReference.set(null);
    this.form.reset({
      ref_value: '',
      ref_name: '',
      category: 'product_types',
      color: '',
      ref_table: 'product_types',
      is_active: true
    });
    this.editorOpen.set(true);
  }

  protected openEditForm(reference: Reference): void {
    this.facade.clearMessages();
    this.editingReference.set(reference);
    this.form.reset({
      ref_value: reference.ref_value,
      ref_name: reference.ref_name,
      category: reference.category ?? '',
      color: reference.color ?? '',
      ref_table: reference.ref_table,
      is_active: reference.is_active
    });
    this.editorOpen.set(true);
  }

  protected syncCategoryWithCatalog(event: Event): void {
    this.form.controls.category.setValue((event.target as HTMLSelectElement).value);
  }

  protected closeEditor(): void {
    if (!this.facade.isSaving()) {
      this.editorOpen.set(false);
    }
  }

  protected saveReference(): void {
    this.facade.clearMessages();

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const reference: ReferencePayload = {
      ...value,
      ref_value: value.ref_value.trim(),
      ref_name: value.ref_name.trim(),
      category: value.category.trim() || null,
      color: value.color.trim() || null
    };
    const editing = this.editingReference();
    const request = editing
      ? this.facade.update(editing.id, reference)
      : this.facade.create(reference);

    request.subscribe({
      next: () => this.editorOpen.set(false),
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected toggleActive(reference: Reference): void {
    this.facade.update(reference.id, { is_active: !reference.is_active }).subscribe({
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected handleSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  protected handleCatalogFilter(event: Event): void {
    this.catalogFilter.set((event.target as HTMLSelectElement).value);
  }

  protected handleStatusFilter(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
  }

  protected catalogLabel(value: string): string {
    return this.catalogs.find((catalog) => catalog.value === value)?.label ?? value;
  }

  protected clearFilters(): void {
    this.searchTerm.set('');
    this.catalogFilter.set('all');
    this.statusFilter.set('all');
  }
}
