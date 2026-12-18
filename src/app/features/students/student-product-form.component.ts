import { DecimalPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  catchError,
  concatMap,
  debounceTime,
  distinctUntilChanged,
  EMPTY,
  finalize,
  from,
  map,
  of,
  Subject,
  switchMap,
  tap,
  toArray
} from 'rxjs';
import { AuthorCandidate, Product, ProductAuthor, ProductFile } from '../../core/products/product.models';
import { AuthFacade } from '../../core/auth/auth.facade';
import { StudentProductFacade } from '../../core/student-products/student-product.facade';
import {
  StudentProductFormData,
  StudentProductPayload
} from '../../core/student-products/student-product.models';

const MAX_FILE_SIZE = 100 * 1024 * 1024;
const ALLOWED_FILE_EXTENSIONS = new Set([
  'zip', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'md', 'odt', 'ods', 'odp'
]);

@Component({
  selector: 'app-student-product-form',
  imports: [DecimalPipe, ReactiveFormsModule, RouterLink],
  templateUrl: './student-product-form.component.html',
  styleUrl: './student-product-form.component.css'
})
export class StudentProductFormComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly authorSearchTerms = new Subject<string>();
  private slugManuallyEdited = false;
  protected readonly authFacade = inject(AuthFacade);
  protected readonly facade = inject(StudentProductFacade);
  protected readonly hasRouteProductId = this.route.snapshot.paramMap.has('id')
    || this.route.snapshot.parent?.paramMap.has('id') === true;
  protected readonly product = signal<Product | null>(null);
  protected readonly isDraggingFiles = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly selectedFiles = signal<File[]>([]);
  protected readonly fileError = signal<string | null>(null);
  protected readonly authorSearchTerm = signal('');
  protected readonly authorCandidates = signal<AuthorCandidate[]>([]);
  protected readonly selectedCandidateId = signal<number | null>(null);
  protected readonly selectedAuthors = signal<Array<{ user: AuthorCandidate; authorRoleId: number }>>([]);
  protected readonly selectedAuthorRoleId = signal<number | null>(null);
  protected readonly isSearchingAuthors = signal(false);
  protected readonly isSavingAuthor = signal(false);
  protected readonly isUpdatingAuthor = signal<number | null>(null);
  protected readonly availableCandidates = computed(() => {
    const currentIds = new Set(this.currentAuthors().map((a) => a.user_id));
    const selectedIds = new Set(this.selectedAuthors().map((a) => a.user.id));
    const currentUserId = this.authFacade.user()?.id;

    return this.authorCandidates().filter((candidate) =>
      !currentIds.has(candidate.id) &&
      !selectedIds.has(candidate.id) &&
      candidate.id !== currentUserId
    );
  });
  protected readonly isEditing = computed(() => this.product() !== null);
  protected readonly title = computed(() => this.isEditing() ? 'Completa tu creación' : 'Registra tu producto');
  protected readonly description = computed(() => this.isEditing()
    ? 'Actualiza la información, añade archivos o enlaza el repositorio de tu producto.'
    : 'Cuéntanos sobre tu producto. Puedes guardar ahora y completar los detalles después.');

  protected readonly form = this.formBuilder.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(250)]],
    slug: ['', [
      Validators.required,
      Validators.maxLength(100),
      Validators.pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    ]],
    product_type_id: ['', Validators.required],
    description: [''],
    abstract: [''],
    research_group_id: [''],
    creation_date: [''],
    publication_date: [''],
    repository_url: ['', [
      Validators.maxLength(1000),
      Validators.pattern(/^https?:\/\/\S+$/i)
    ]]
  });

  ngOnInit(): void {
    const data = this.route.snapshot.data['studentProductForm'] as StudentProductFormData;
    this.facade.initializeForm(data);
    this.selectedAuthorRoleId.set(data.authorRoles.find((role) => role.ref_value === 'coauthor')?.id
      ?? data.authorRoles[0]?.id
      ?? null);

    this.authFacade.resolveUser().subscribe();

    this.authorSearchTerms.pipe(
      debounceTime(250),
      distinctUntilChanged(),
      switchMap((search) => {
        this.isSearchingAuthors.set(true);
        return this.facade.searchAuthorCandidates(search, this.product()?.id ?? null).pipe(
          catchError((error: unknown) => {
            this.facade.reportError(error);
            return of<AuthorCandidate[]>([]);
          }),
          finalize(() => this.isSearchingAuthors.set(false))
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((candidates) => this.authorCandidates.set(candidates));

    const routeHasProductId = this.hasRouteProductId;

    if (routeHasProductId && !data.product) {
      this.facade.errorMessage.set('No encontramos este producto en tu espacio estudiantil.');
      return;
    }

    if (data.product) {
      this.product.set(data.product);
      this.slugManuallyEdited = true;
      this.form.reset({
        title: data.product.title,
        slug: data.product.slug,
        product_type_id: String(data.product.product_type_id),
        description: data.product.description ?? '',
        abstract: data.product.abstract ?? '',
        research_group_id: data.product.research_group_id === null
          ? ''
          : String(data.product.research_group_id),
        creation_date: this.dateInputValue(data.product.creation_date),
        publication_date: this.dateInputValue(data.product.publication_date),
        repository_url: data.product.repository_url ?? ''
      });
      this.loadCandidates('');
      return;
    }

    this.form.controls.product_type_id.setValue(String(data.productTypes[0]?.id ?? ''));
    this.loadCandidates('');
  }

  protected loadCandidates(search = ''): void {
    this.isSearchingAuthors.set(true);
    this.facade.searchAuthorCandidates(search, this.product()?.id ?? null)
      .pipe(finalize(() => this.isSearchingAuthors.set(false)))
      .subscribe({
        next: (candidates) => this.authorCandidates.set(candidates),
        error: (error: unknown) => this.facade.reportError(error)
      });
  }

  protected suggestSlug(event: Event): void {
    const title = (event.target as HTMLInputElement).value;

    if (!this.slugManuallyEdited) {
      this.form.controls.slug.setValue(this.toSlug(title));
    }
  }

  protected markSlugAsManuallyEdited(): void {
    this.slugManuallyEdited = true;
  }

  protected handleFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.addFiles(input.files);
    input.value = '';
  }

  protected handleFileDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDraggingFiles.set(true);
  }

  protected handleFileDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDraggingFiles.set(false);
  }

  protected handleFileDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDraggingFiles.set(false);
    this.addFiles(event.dataTransfer?.files ?? null);
  }

  protected removeFile(index: number): void {
    this.selectedFiles.update((files) => files.filter((_, fileIndex) => fileIndex !== index));
  }

  protected searchAuthors(event: Event): void {
    const search = (event.target as HTMLInputElement).value.trim();
    this.authorSearchTerm.set(search);
    this.authorSearchTerms.next(search);
  }

  protected selectCandidate(event: Event): void {
    const candidateId = Number((event.target as HTMLSelectElement).value);
    this.selectedCandidateId.set(Number.isSafeInteger(candidateId) && candidateId > 0 ? candidateId : null);
  }

  protected selectAuthorRole(event: Event): void {
    const roleId = Number((event.target as HTMLSelectElement).value);
    this.selectedAuthorRoleId.set(Number.isSafeInteger(roleId) && roleId > 0 ? roleId : null);
  }

  protected addSelectedAuthor(): void {
    const candidateId = this.selectedCandidateId();
    if (!candidateId) {
      this.facade.errorMessage.set('Selecciona una persona para agregar como autora.');
      return;
    }

    const candidate = this.authorCandidates().find((c) => c.id === candidateId);
    if (!candidate) {
      return;
    }

    this.addAuthor(candidate);
  }

  protected addAuthor(candidate: AuthorCandidate): void {
    const authorRoleId = this.selectedAuthorRoleId();

    if (authorRoleId === null) {
      this.facade.errorMessage.set('Selecciona un rol para la persona autora.');
      return;
    }

    const currentProduct = this.product();

    if (currentProduct) {
      this.isSavingAuthor.set(true);
      this.facade.clearMessages();
      this.facade.addAuthor(currentProduct.id, candidate.id, authorRoleId)
        .pipe(finalize(() => this.isSavingAuthor.set(false)))
        .subscribe({
          next: (assignment) => {
            this.updateProductAuthors((authors) => [...authors, assignment]);
            this.selectedCandidateId.set(null);
            this.loadCandidates(this.authorSearchTerm());
            this.facade.successMessage.set(`Se agregó a ${candidate.name} correctamente.`);
          },
          error: (error: unknown) => this.facade.reportError(error)
        });
      return;
    }

    this.selectedAuthors.update((authors) => authors.some((author) => author.user.id === candidate.id)
      ? authors
      : [...authors, { user: candidate, authorRoleId }]);
    this.selectedCandidateId.set(null);
    this.facade.clearMessages();
  }

  protected removeSelectedAuthor(userId: number): void {
    this.selectedAuthors.update((authors) => authors.filter((author) => author.user.id !== userId));
  }

  protected updateSelectedAuthorRole(userId: number, event: Event): void {
    const authorRoleId = Number((event.target as HTMLSelectElement).value);

    if (!Number.isSafeInteger(authorRoleId) || authorRoleId < 1) {
      return;
    }

    this.selectedAuthors.update((authors) =>
      authors.map((author) => author.user.id === userId
        ? { ...author, authorRoleId }
        : author
      )
    );
  }

  protected updateAuthorRole(author: ProductAuthor, event: Event): void {
    const authorRoleId = Number((event.target as HTMLSelectElement).value);

    if (!Number.isSafeInteger(authorRoleId) || authorRoleId < 1 || authorRoleId === author.author_role_id) {
      return;
    }

    const product = this.product();

    if (!product) {
      return;
    }

    this.isUpdatingAuthor.set(author.id);
    this.facade.clearMessages();
    this.facade.updateAuthorRole(product.id, author.id, authorRoleId)
      .pipe(finalize(() => this.isUpdatingAuthor.set(null)))
      .subscribe({
        next: (updatedAuthor) => {
          this.updateProductAuthors((authors) =>
            authors.map((currentAuthor) => currentAuthor.id === updatedAuthor.id
              ? updatedAuthor
              : currentAuthor)
          );
          this.facade.successMessage.set(`Se actualizó el rol de ${this.authorName(author)}.`);
        },
        error: (error: unknown) => this.facade.reportError(error)
      });
  }

  protected removeAuthor(author: ProductAuthor): void {
    const product = this.product();

    if (!product || author.user_id === product.created_by) {
      return;
    }

    this.isUpdatingAuthor.set(author.id);
    this.facade.clearMessages();
    this.facade.removeAuthor(product.id, author.id)
      .pipe(finalize(() => this.isUpdatingAuthor.set(null)))
      .subscribe({
        next: () => {
          this.updateProductAuthors((authors) =>
            authors.filter((currentAuthor) => currentAuthor.id !== author.id)
          );
          this.loadCandidates(this.authorSearchTerm());
          this.facade.successMessage.set(`Se quitó a ${this.authorName(author)} del producto.`);
        },
        error: (error: unknown) => this.facade.reportError(error)
      });
  }

  protected saveProduct(): void {
    this.facade.clearMessages();
    this.fileError.set(null);

    const value = this.form.getRawValue();

    if (this.form.invalid || !value.product_type_id) {
      this.form.markAllAsTouched();
      return;
    }

    const payload: StudentProductPayload = {
      title: value.title.trim(),
      slug: value.slug.trim(),
      description: value.description.trim() || null,
      abstract: value.abstract.trim() || null,
      product_type_id: Number(value.product_type_id),
      research_group_id: value.research_group_id ? Number(value.research_group_id) : null,
      creation_date: value.creation_date || null,
      publication_date: value.publication_date || null,
      repository_url: value.repository_url.trim() || null
    };
    const currentProduct = this.product();
    const wasNewProduct = currentProduct === null;
    const saveRequest = currentProduct
      ? this.facade.update(currentProduct.id, payload)
      : this.facade.create(payload);

    this.isSubmitting.set(true);
    saveRequest.pipe(
      concatMap((savedProduct) => {
        this.product.set(savedProduct);

        return from(this.selectedAuthors()).pipe(
          concatMap((author) => this.facade.addAuthor(
            savedProduct.id,
            author.user.id,
            author.authorRoleId
          ).pipe(
            tap((assignment) => this.updateProductAuthors((authors) => [...authors, assignment]))
          )),
          toArray(),
          concatMap(() => from(this.selectedFiles()).pipe(
            concatMap((file) => this.facade.uploadFile(savedProduct.id, {
              file,
              file_category_id: null
            })),
            toArray()
          )),
          map(() => savedProduct)
        );
      }),
      catchError((error: unknown) => {
        this.facade.reportError(error);

        const savedProduct = this.product();

        if (wasNewProduct && savedProduct) {
          void this.router.navigate(['/estudiantes/productos', savedProduct.id, 'editar']);
        }

        return EMPTY;
      }),
      finalize(() => this.isSubmitting.set(false))
    ).subscribe({
      next: () => void this.router.navigateByUrl('/estudiantes/productos'),
    });
  }

  protected downloadFile(file: ProductFile): void {
    this.facade.downloadFile(file.id).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = file.file.original_name;
        link.click();
        URL.revokeObjectURL(objectUrl);
      },
      error: (error: unknown) => this.facade.reportError(error)
    });
  }

  protected fileSize(file: File): string {
    const megabytes = file.size / (1024 * 1024);

    return megabytes >= 1
      ? `${megabytes.toFixed(1)} MB`
      : `${Math.max(1, Math.round(file.size / 1024))} KB`;
  }

  protected attachedFiles(): ProductFile[] {
    return this.product()?.files ?? [];
  }

  protected currentAuthors(): ProductAuthor[] {
    return this.product()?.authors ?? [];
  }

  protected authorRoles(): StudentProductFormData['authorRoles'] {
    return this.facade.formData()?.authorRoles ?? [];
  }

  protected authorRoleName(authorRoleId: number): string {
    return this.authorRoles().find((role) => role.id === authorRoleId)?.ref_name ?? 'Sin rol';
  }

  protected authorName(author: ProductAuthor): string {
    return author.user?.name ?? 'Autor';
  }

  protected isPrimaryAuthor(author: ProductAuthor): boolean {
    return this.product()?.created_by === author.user_id;
  }

  private addFiles(fileList: FileList | null): void {
    this.fileError.set(null);

    if (!fileList?.length) {
      return;
    }

    const accepted: File[] = [];
    const rejected: string[] = [];

    for (const file of Array.from(fileList)) {
      const extension = file.name.split('.').pop()?.toLocaleLowerCase() ?? '';

      if (!ALLOWED_FILE_EXTENSIONS.has(extension) || file.size > MAX_FILE_SIZE || file.size === 0) {
        rejected.push(file.name);
        continue;
      }

      accepted.push(file);
    }

    this.selectedFiles.update((files) => {
      const seen = new Set(files.map((file) => `${file.name}:${file.size}`));
      const additions = accepted.filter((file) => {
        const key = `${file.name}:${file.size}`;

        if (seen.has(key)) {
          return false;
        }

        seen.add(key);
        return true;
      });

      return [...files, ...additions];
    });

    if (rejected.length > 0) {
      this.fileError.set(`No se aceptaron ${rejected.join(', ')}. Usa PDF, documentos o ZIP de hasta 100 MB.`);
    }
  }

  private toSlug(value: string): string {
    return value.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  private dateInputValue(value: string | null): string {
    return value?.slice(0, 10) ?? '';
  }

  private updateProductAuthors(update: (authors: ProductAuthor[]) => ProductAuthor[]): void {
    this.product.update((product) => product === null
      ? null
      : { ...product, authors: update(product.authors) });
  }
}
