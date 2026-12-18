import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { Product } from '../../core/products/product.models';
import { StudentProductFacade } from '../../core/student-products/student-product.facade';
import { StudentProductsPageData } from '../../core/student-products/student-product.models';

@Component({
  selector: 'app-student-products',
  imports: [RouterLink],
  templateUrl: './student-products.component.html',
  styleUrl: './student-products.component.css'
})
export class StudentProductsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  protected readonly facade = inject(StudentProductFacade);
  protected readonly searchTerm = signal('');
  protected readonly confirmingProduct = signal<Product | null>(null);
  protected readonly repositoryCount = computed(() =>
    this.facade.products().filter((product) => product.repository_url).length
  );
  protected readonly filteredProducts = computed(() => {
    const term = this.searchTerm().trim().toLocaleLowerCase();

    return this.facade.products().filter((product) =>
      !term
      || product.title.toLocaleLowerCase().includes(term)
      || product.slug.toLocaleLowerCase().includes(term)
      || this.facade.productTypeName(product).toLocaleLowerCase().includes(term)
    );
  });

  ngOnInit(): void {
    this.facade.initializeProducts(this.route.snapshot.data['studentProducts'] as StudentProductsPageData);
  }

  protected setSearchTerm(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  protected openReviewModal(product: Product): void {
    this.confirmingProduct.set(product);
  }

  protected closeReviewModal(): void {
    this.confirmingProduct.set(null);
  }

  protected confirmSubmitForReview(): void {
    const product = this.confirmingProduct();
    if (!product) return;
    this.confirmingProduct.set(null);
    this.facade.submitForReview(product).subscribe({
      error: () => this.facade.reportError,
    });
  }

  protected statusTone(product: Product): string {
    const status = this.facade.statusName(product).toLocaleLowerCase();

    return status.includes('inactiv') ? 'status--muted' : 'status--draft';
  }

  protected canSendForReview(product: Product): boolean {
    return this.facade.isDraft(product);
  }
}
