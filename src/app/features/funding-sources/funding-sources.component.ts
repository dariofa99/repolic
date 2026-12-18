import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { FundingSourceFacade } from '../../core/funding-sources/funding-source.facade';
import {
  FundingSource,
  FundingSourcePayload,
  FundingSourcesPageData
} from '../../core/funding-sources/funding-source.models';

@Component({
  selector: 'app-funding-sources',
  imports: [ReactiveFormsModule],
  templateUrl: './funding-sources.component.html',
  styleUrl: './funding-sources.component.css'
})
export class FundingSourcesComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  protected readonly facade = inject(FundingSourceFacade);
  protected readonly searchTerm = signal('');
  protected readonly statusFilter = signal('all');
  protected readonly editorOpen = signal(false);
  protected readonly editingFundingSource = signal<FundingSource | null>(null);
  protected readonly deletingFundingSource = signal<FundingSource | null>(null);
  protected readonly filteredFundingSources = computed(() => {
    const term = this.searchTerm().trim().toLocaleLowerCase();
    const status = this.statusFilter();

    return this.facade.fundingSources().filter((fundingSource) => {
      const sourceType = this.sourceTypeName(fundingSource.source_type_id).toLocaleLowerCase();
      const matchesSearch = !term
        || fundingSource.name.toLocaleLowerCase().includes(term)
        || (fundingSource.institution ?? '').toLocaleLowerCase().includes(term)
        || sourceType.includes(term);
      const matchesStatus = status === 'all'
        || (status === 'active' && fundingSource.is_active)
        || (status === 'inactive' && !fundingSource.is_active);

      return matchesSearch && matchesStatus;
    });
  });

  protected readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    source_type_id: [null as number | null],
    institution: ['', Validators.maxLength(200)],
    description: [''],
    is_active: [true]
  });

  ngOnInit(): void {
    this.facade.initialize(this.route.snapshot.data['fundingSources'] as FundingSourcesPageData);
  }

  protected openCreateForm(): void {
    this.facade.clearMessages();
    this.editingFundingSource.set(null);
    this.form.reset({
      name: '',
      source_type_id: null,
      institution: '',
      description: '',
      is_active: true
    });
    this.editorOpen.set(true);
  }

  protected openEditForm(fundingSource: FundingSource): void {
    this.facade.clearMessages();
    this.editingFundingSource.set(fundingSource);
    this.form.reset({
      name: fundingSource.name,
      source_type_id: fundingSource.source_type_id,
      institution: fundingSource.institution ?? '',
      description: fundingSource.description ?? '',
      is_active: fundingSource.is_active
    });
    this.editorOpen.set(true);
  }

  protected closeEditor(): void {
    if (!this.facade.isSaving()) {
      this.editorOpen.set(false);
    }
  }

  protected saveFundingSource(): void {
    this.facade.clearMessages();

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const fundingSource: FundingSourcePayload = {
      ...value,
      name: value.name.trim(),
      institution: value.institution.trim() || null,
      description: value.description.trim() || null
    };
    const editing = this.editingFundingSource();
    const request = editing
      ? this.facade.update(editing.id, fundingSource)
      : this.facade.create(fundingSource);

    request.subscribe({
      next: () => this.editorOpen.set(false),
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected toggleActive(fundingSource: FundingSource): void {
    this.facade.update(fundingSource.id, { is_active: !fundingSource.is_active }).subscribe({
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected requestDelete(fundingSource: FundingSource): void {
    this.facade.clearMessages();
    this.deletingFundingSource.set(fundingSource);
  }

  protected cancelDelete(): void {
    if (!this.facade.isSaving()) {
      this.deletingFundingSource.set(null);
    }
  }

  protected confirmDelete(): void {
    const fundingSource = this.deletingFundingSource();

    if (!fundingSource) {
      return;
    }

    this.facade.delete(fundingSource.id).subscribe({
      next: () => this.deletingFundingSource.set(null),
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected handleSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  protected handleStatusFilter(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
  }

  protected sourceTypeName(id: number | null): string {
    if (id === null) {
      return 'Sin tipo asignado';
    }

    return this.facade.sourceTypes().find((sourceType) => sourceType.id === id)?.ref_name
      ?? 'Tipo no disponible';
  }

  protected clearFilters(): void {
    this.searchTerm.set('');
    this.statusFilter.set('all');
  }
}
