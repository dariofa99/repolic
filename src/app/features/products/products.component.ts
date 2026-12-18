import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  catchError,
  concatMap,
  debounceTime,
  finalize,
  from,
  of,
  Subject,
  switchMap,
  tap
} from 'rxjs';
import { ProductFacade } from '../../core/products/product.facade';
import {
  AuthorCandidate,
  Product,
  ProductAuthor,
  ProductFile,
  ProductPayload,
  ProductsPageData
} from '../../core/products/product.models';

const MAX_UPLOAD_SIZE = 100 * 1024 * 1024;
const ALLOWED_FILE_EXTENSIONS = new Set([
  'zip', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'md', 'odt', 'ods', 'odp'
]);

@Component({
  selector: 'app-products',
  imports: [ReactiveFormsModule],
  templateUrl: './products.component.html',
  styleUrl: './products.component.css'
})
export class ProductsComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly authorSearchTerms = new Subject<string>();
  protected readonly facade = inject(ProductFacade);
  protected readonly searchTerm = signal('');
  protected readonly typeFilter = signal('all');
  protected readonly editorOpen = signal(false);
  protected readonly editingProduct = signal<Product | null>(null);
  protected readonly deletingProduct = signal<Product | null>(null);
  protected readonly attachmentProductId = signal<number | null>(null);
  protected readonly authorProductId = signal<number | null>(null);
  protected readonly authorSearchTerm = signal('');
  protected readonly authorCandidates = signal<AuthorCandidate[]>([]);
  protected readonly isSearchingAuthors = signal(false);
  protected readonly selectedFiles = signal<File[]>([]);
  protected readonly isDraggingFiles = signal(false);
  protected readonly isUploadingFiles = signal(false);
  protected readonly deletingFile = signal<ProductFile | null>(null);
  protected readonly attachmentProduct = computed(() =>
    this.facade.products().find((product) => product.id === this.attachmentProductId()) ?? null
  );
  protected readonly authorProduct = computed(() =>
    this.facade.products().find((product) => product.id === this.authorProductId()) ?? null
  );
  protected readonly filteredProducts = computed(() => {
    const term = this.searchTerm().trim().toLocaleLowerCase();
    const type = this.typeFilter();

    return this.facade.products().filter((product) => {
      const productType = this.referenceName(this.facade.productTypes(), product.product_type_id)
        .toLocaleLowerCase();
      const matchesSearch = !term
        || product.title.toLocaleLowerCase().includes(term)
        || product.slug.toLocaleLowerCase().includes(term)
        || productType.includes(term)
        || (product.repository_url ?? '').toLocaleLowerCase().includes(term);

      return matchesSearch && (type === 'all' || String(product.product_type_id) === type);
    });
  });

  protected readonly form = this.formBuilder.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(250)]],
    slug: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)]],
    description: [''],
    abstract: [''],
    product_type_id: [null as number | null, Validators.required],
    research_group_id: [null as number | null],
    creation_date: [''],
    publication_date: [''],
    publication_status_id: [null as number | null],
    registration_status_id: [null as number | null],
    repository_url: ['', [Validators.maxLength(1000), Validators.pattern(/^https?:\/\/\S+$/i)]],
    observations: ['']
  });

  protected readonly uploadForm = this.formBuilder.nonNullable.group({
    file_category_id: [null as number | null],
    version_label: ['', Validators.maxLength(50)],
    observations: ['']
  });

  private slugWasManuallyEdited = false;

  ngOnInit(): void {
    this.facade.initialize(this.route.snapshot.data['products'] as ProductsPageData);
    this.authorSearchTerms.pipe(
      debounceTime(250),
      switchMap((search) => {
        const productId = this.authorProductId();

        if (productId === null || search.length < 2) {
          this.authorCandidates.set([]);
          this.isSearchingAuthors.set(false);
          return of<AuthorCandidate[]>([]);
        }

        this.isSearchingAuthors.set(true);
        this.facade.clearMessages();

        return this.facade.searchAuthorCandidates(productId, search).pipe(
          tap((candidates) => this.authorCandidates.set(candidates)),
          catchError((error: unknown) => {
            this.facade.reportError(error);
            this.authorCandidates.set([]);
            return of<AuthorCandidate[]>([]);
          }),
          finalize(() => this.isSearchingAuthors.set(false))
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe();
  }

  protected openCreateForm(): void {
    this.facade.clearMessages();
    this.editingProduct.set(null);
    this.slugWasManuallyEdited = false;
    this.form.reset({
      title: '',
      slug: '',
      description: '',
      abstract: '',
      product_type_id: this.facade.productTypes().find((type) => type.is_active)?.id ?? null,
      research_group_id: null,
      creation_date: '',
      publication_date: '',
      publication_status_id: null,
      registration_status_id: this.facade.registrationStatuses()
        .find((status) => status.ref_value === 'draft')?.id ?? null,
      repository_url: '',
      observations: ''
    });
    this.editorOpen.set(true);
  }

  protected openEditForm(product: Product): void {
    this.facade.clearMessages();
    this.editingProduct.set(product);
    this.slugWasManuallyEdited = true;
    this.form.reset({
      title: product.title,
      slug: product.slug,
      description: product.description ?? '',
      abstract: product.abstract ?? '',
      product_type_id: product.product_type_id,
      research_group_id: product.research_group_id,
      creation_date: product.creation_date ?? '',
      publication_date: product.publication_date ?? '',
      publication_status_id: product.publication_status_id,
      registration_status_id: product.registration_status_id,
      repository_url: product.repository_url ?? '',
      observations: product.observations ?? ''
    });
    this.editorOpen.set(true);
  }

  protected suggestSlug(event: Event): void {
    const title = (event.target as HTMLInputElement).value;

    if (!this.slugWasManuallyEdited) {
      this.form.controls.slug.setValue(this.toSlug(title));
    }
  }

  protected markSlugAsManuallyEdited(): void {
    this.slugWasManuallyEdited = true;
  }

  protected closeEditor(): void {
    if (!this.facade.isSaving()) {
      this.editorOpen.set(false);
    }
  }

  protected saveProduct(): void {
    this.facade.clearMessages();
    const value = this.form.getRawValue();
    const productTypeId = value.product_type_id;

    if (this.form.invalid || productTypeId === null) {
      this.form.markAllAsTouched();
      return;
    }

    const product: ProductPayload = {
      ...value,
      product_type_id: productTypeId,
      title: value.title.trim(),
      slug: value.slug.trim(),
      description: value.description.trim() || null,
      abstract: value.abstract.trim() || null,
      creation_date: value.creation_date || null,
      publication_date: value.publication_date || null,
      repository_url: value.repository_url.trim() || null,
      observations: value.observations.trim() || null
    };
    const editing = this.editingProduct();
    const request = editing
      ? this.facade.update(editing.id, product)
      : this.facade.create(product);

    request.subscribe({
      next: () => this.editorOpen.set(false),
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected requestDelete(product: Product): void {
    this.facade.clearMessages();
    this.deletingProduct.set(product);
  }

  protected cancelDelete(): void {
    if (!this.facade.isSaving()) {
      this.deletingProduct.set(null);
    }
  }

  protected confirmDelete(): void {
    const product = this.deletingProduct();

    if (!product) {
      return;
    }

    this.facade.delete(product.id).subscribe({
      next: () => this.deletingProduct.set(null),
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected openAttachments(product: Product): void {
    this.facade.clearMessages();
    this.attachmentProductId.set(product.id);
    this.selectedFiles.set([]);
    this.deletingFile.set(null);
    this.uploadForm.reset({
      file_category_id: this.facade.fileCategories()
        .find((category) => category.ref_value === 'main_product')?.id ?? null,
      version_label: '',
      observations: ''
    });
  }

  protected openAuthors(product: Product): void {
    this.facade.clearMessages();
    this.authorProductId.set(product.id);
    this.authorSearchTerm.set('');
    this.authorCandidates.set([]);
    this.authorSearchTerms.next('');
  }

  protected closeAuthors(): void {
    if (!this.facade.isSaving()) {
      this.authorProductId.set(null);
      this.authorSearchTerm.set('');
      this.authorCandidates.set([]);
      this.authorSearchTerms.next('');
    }
  }

  protected handleAuthorSearch(event: Event): void {
    const search = (event.target as HTMLInputElement).value.trim();
    this.authorSearchTerm.set(search);
    this.authorSearchTerms.next(search);
  }

  protected addAuthor(product: Product, candidate: AuthorCandidate): void {
    this.facade.addAuthor(product.id, candidate).subscribe({
      next: () => this.authorCandidates.update((candidates) =>
        candidates.filter((author) => author.id !== candidate.id)
      ),
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected removeAuthor(product: Product, author: ProductAuthor): void {
    this.facade.removeAuthor(product.id, author.id).subscribe({
      next: () => this.authorSearchTerms.next(this.authorSearchTerm()),
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected closeAttachments(): void {
    if (!this.isUploadingFiles() && !this.facade.isUploading()) {
      this.attachmentProductId.set(null);
      this.selectedFiles.set([]);
      this.deletingFile.set(null);
    }
  }

  protected handleFileSelection(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';

    this.selectFiles(files);
  }

  protected handleFileDragOver(event: DragEvent): void {
    event.preventDefault();

    if (!this.isUploadingFiles()) {
      this.isDraggingFiles.set(true);
    }
  }

  protected handleFileDragLeave(event: DragEvent): void {
    const container = event.currentTarget;
    const nextTarget = event.relatedTarget;

    if (container instanceof Node && nextTarget instanceof Node && container.contains(nextTarget)) {
      return;
    }

    this.isDraggingFiles.set(false);
  }

  protected handleFileDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDraggingFiles.set(false);

    if (!this.isUploadingFiles()) {
      this.selectFiles(Array.from(event.dataTransfer?.files ?? []));
    }
  }

  private selectFiles(files: File[]): void {
    this.facade.clearMessages();

    if (files.length === 0) {
      return;
    }

    const invalidFile = files.find((file) => {
      const extension = file.name.split('.').pop()?.toLocaleLowerCase() ?? '';

      return file.size > MAX_UPLOAD_SIZE || !ALLOWED_FILE_EXTENSIONS.has(extension);
    });

    if (invalidFile) {
      const extension = invalidFile.name.split('.').pop()?.toLocaleLowerCase() ?? '';
      this.facade.errorMessage.set(invalidFile.size > MAX_UPLOAD_SIZE
        ? `${invalidFile.name} supera el límite de 100 MB.`
        : `El formato de ${invalidFile.name} no está permitido.`);
      this.selectedFiles.set([]);
      return;
    }

    this.selectedFiles.set(files);
  }

  protected uploadSelectedFiles(): void {
    const product = this.attachmentProduct();
    const files = this.selectedFiles();

    if (!product || files.length === 0 || this.uploadForm.invalid) {
      this.uploadForm.markAllAsTouched();
      return;
    }

    const metadata = this.uploadForm.getRawValue();
    this.isUploadingFiles.set(true);
    from(files).pipe(
      concatMap((file) => this.facade.uploadFile(product.id, {
        file,
        file_category_id: metadata.file_category_id,
        version_label: metadata.version_label.trim() || null,
        observations: metadata.observations.trim() || null
      }).pipe(
        tap(() => this.selectedFiles.update((pendingFiles) =>
          pendingFiles.filter((pendingFile) => pendingFile !== file)
        ))
      ))
    ).pipe(
      finalize(() => this.isUploadingFiles.set(false))
    ).subscribe({
      complete: () => {
        this.facade.successMessage.set('Los archivos se adjuntaron correctamente.');
      },
      error: (error: unknown) => {
        this.facade.reportError(error);
      }
    });
  }

  protected requestDeleteFile(file: ProductFile): void {
    this.facade.clearMessages();
    this.deletingFile.set(file);
  }

  protected cancelDeleteFile(): void {
    if (!this.facade.isUploading()) {
      this.deletingFile.set(null);
    }
  }

  protected confirmDeleteFile(): void {
    const product = this.attachmentProduct();
    const file = this.deletingFile();

    if (!product || !file) {
      return;
    }

    this.facade.deleteFile(product.id, file.id).subscribe({
      next: () => {
        this.deletingFile.set(null);
        this.facade.successMessage.set('El archivo se eliminó correctamente.');
      },
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected downloadFile(file: ProductFile): void {
    this.facade.downloadFile(file.id).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = file.file.original_name;
        link.hidden = true;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      },
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected handleSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  protected handleTypeFilter(event: Event): void {
    this.typeFilter.set((event.target as HTMLSelectElement).value);
  }

  protected referenceName(references: ProductsPageData['productTypes'], id: number | null): string {
    if (id === null) {
      return 'Sin asignar';
    }

    return references.find((reference) => reference.id === id)?.ref_name ?? 'No disponible';
  }

  protected groupName(id: number | null): string {
    if (id === null) {
      return 'Sin grupo';
    }

    return this.facade.researchGroups().find((group) => group.id === id)?.name ?? 'Grupo no disponible';
  }

  protected formatFileSize(size: number | null): string {
    if (size === null) {
      return 'Tamaño no disponible';
    }

    if (size < 1024) {
      return `${size} B`;
    }

    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`;
    }

    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }

  protected fileLabel(file: ProductFile): string {
    const extension = file.file.original_name.split('.').pop()?.toLocaleUpperCase() ?? '';

    return extension.length > 0 && extension.length <= 4 ? extension : 'FILE';
  }

  protected authorInitial(name: string): string {
    return name.trim().charAt(0).toLocaleUpperCase() || 'U';
  }

  protected authorName(author: ProductAuthor): string {
    return author.user?.name ?? 'Usuario';
  }

  protected authorNames(authors: ProductAuthor[]): string {
    return authors.map((author) => this.authorName(author)).join(', ');
  }

  protected clearFilters(): void {
    this.searchTerm.set('');
    this.typeFilter.set('all');
  }

  private toSlug(value: string): string {
    return value
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLocaleLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 100)
      .replace(/-$/g, '');
  }
}
