import {
  Component,
  OnInit,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { Auth } from '../../core/services/auth';
import { ProductService } from '../../core/services/product';
import { CategoryService } from '../../core/services/category';
import { BrandService } from '../../core/services/brand';
import { CartService } from '../../core/services/cart';
import { WishlistService } from '../../core/services/wishlist';

import { Product } from '../../shared/interfaces/product.interface';
import { Category } from '../../shared/interfaces/category.interface';
import { Brand } from '../../shared/interfaces/brand.interface';

type SortOption = 'relevance' | 'price-asc' | 'price-desc' | 'rating-desc';

@Component({
  selector: 'app-search',
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
  templateUrl: './search.html',
})
export class Search implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(Auth);
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly brandService = inject(BrandService);
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);

  products = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  brands = signal<Brand[]>([]);
  wishlistIds = signal<string[]>([]);

  isLoading = signal<boolean>(true);
  errorMessage = signal<string | null>(null);

  searchInputControl = new FormControl<string>('', { nonNullable: true });
  searchQuery = signal<string>('');

  selectedCategoryIds = signal<string[]>([]);
  selectedBrandIds = signal<string[]>([]);

  minPrice = signal<number | null>(null);
  maxPrice = signal<number | null>(null);

  sortBy = signal<SortOption>('relevance');
  viewMode = signal<'grid' | 'list'>('grid');

  constructor() {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed())
      .subscribe((params) => {
        const q = (params.get('q') ?? params.get('search') ?? '').trim();
        this.searchQuery.set(q);
        this.searchInputControl.setValue(q, { emitEvent: false });
      });

    effect(() => {
      if (this.authService.isLoggedIn()) {
        this.loadWishlist();
      } else {
        this.wishlistIds.set([]);
      }
    });
  }

  ngOnInit(): void {
    this.loadInitialData();
  }

  private loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.productService.getProducts().subscribe({
      next: (res) => {
        this.products.set(res.data ?? []);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Failed to load products. Please try again.');
        this.isLoading.set(false);
      },
    });

    this.categoryService.getCategories().subscribe({
      next: (res) => this.categories.set(res.data ?? []),
      error: (err) => console.error('Failed to load categories:', err),
    });

    this.brandService.getBrands().subscribe({
      next: (res) => this.brands.set(res.data ?? []),
      error: (err) => console.error('Failed to load brands:', err),
    });
  }

  private loadWishlist(): void {
    this.wishlistService.getWishlist().subscribe({
      next: (response) => {
        this.wishlistIds.set(response.data.map((product) => product._id));
      },
      error: () => this.wishlistIds.set([]),
    });
  }

  onSearchSubmit(): void {
    const trimmed = this.searchInputControl.value.trim();
    this.searchQuery.set(trimmed);

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: trimmed || null },
      queryParamsHandling: 'merge',
    });
  }

  onSearchInputChange(): void {
    const trimmed = this.searchInputControl.value.trim();
    this.searchQuery.set(trimmed);
  }

  onSortChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;

    if (
      value === 'relevance' ||
      value === 'price-asc' ||
      value === 'price-desc' ||
      value === 'rating-desc'
    ) {
      this.sortBy.set(value);
    }
  }

  toggleCategory(categoryId: string): void {
    this.selectedCategoryIds.update((prev) =>
      prev.includes(categoryId) ? prev.filter((id) => id !== categoryId) : [...prev, categoryId]
    );
  }

  isCategorySelected(categoryId: string): boolean {
    return this.selectedCategoryIds().includes(categoryId);
  }

  toggleBrand(brandId: string): void {
    this.selectedBrandIds.update((prev) =>
      prev.includes(brandId) ? prev.filter((id) => id !== brandId) : [...prev, brandId]
    );
  }

  isBrandSelected(brandId: string): boolean {
    return this.selectedBrandIds().includes(brandId);
  }

  onMinPriceInput(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    const parsed = raw === '' ? null : Number(raw);
    this.minPrice.set(parsed !== null && !Number.isNaN(parsed) && parsed >= 0 ? parsed : null);
  }

  onMaxPriceInput(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    const parsed = raw === '' ? null : Number(raw);
    this.maxPrice.set(parsed !== null && !Number.isNaN(parsed) && parsed >= 0 ? parsed : null);
  }

  setQuickMaxPrice(max: number): void {
    if (this.maxPrice() === max && this.minPrice() === null) {
      this.maxPrice.set(null);
    } else {
      this.minPrice.set(null);
      this.maxPrice.set(max);
    }
  }

  clearSearchQuery(): void {
    this.searchQuery.set('');
    this.searchInputControl.setValue('');
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: null },
      queryParamsHandling: 'merge',
    });
  }

  clearPriceFilter(): void {
    this.minPrice.set(null);
    this.maxPrice.set(null);
  }

  clearAllFilters(): void {
    this.selectedCategoryIds.set([]);
    this.selectedBrandIds.set([]);
    this.minPrice.set(null);
    this.maxPrice.set(null);
    this.sortBy.set('relevance');
    this.clearSearchQuery();
  }

  getEffectivePrice(product: Product): number {
    return product.priceAfterDiscount ?? product.price;
  }

  selectedCategoryNames = computed(() => {
    const ids = this.selectedCategoryIds();
    return this.categories().filter((c) => ids.includes(c._id));
  });

  selectedBrandNames = computed(() => {
    const ids = this.selectedBrandIds();
    return this.brands().filter((b) => ids.includes(b._id));
  });

  hasAnyActiveFilter = computed(() => {
    return (
      !!this.searchQuery() ||
      this.selectedCategoryIds().length > 0 ||
      this.selectedBrandIds().length > 0 ||
      this.minPrice() !== null ||
      this.maxPrice() !== null
    );
  });

  filteredProducts = computed(() => {
    const q = this.searchQuery().toLowerCase();
    const catIds = this.selectedCategoryIds();
    const brandIds = this.selectedBrandIds();
    const min = this.minPrice();
    const max = this.maxPrice();
    const sort = this.sortBy();

    const list = this.products().filter((product) => {
      if (q) {
        const titleMatch = (product.title || '').toLowerCase().includes(q);
        const descMatch = (product.description || '').toLowerCase().includes(q);
        const catMatch = (product.category?.name || '').toLowerCase().includes(q);
        const brandMatch = (product.brand?.name || '').toLowerCase().includes(q);
        if (!titleMatch && !descMatch && !catMatch && !brandMatch) {
          return false;
        }
      }

      if (catIds.length > 0) {
        if (!product.category?._id || !catIds.includes(product.category._id)) {
          return false;
        }
      }

      if (brandIds.length > 0) {
        if (!product.brand?._id || !brandIds.includes(product.brand._id)) {
          return false;
        }
      }

      const effectivePrice = this.getEffectivePrice(product);
      if (min !== null && effectivePrice < min) {
        return false;
      }
      if (max !== null && effectivePrice > max) {
        return false;
      }

      return true;
    });

    if (sort === 'price-asc') {
      return [...list].sort((a, b) => this.getEffectivePrice(a) - this.getEffectivePrice(b));
    }
    if (sort === 'price-desc') {
      return [...list].sort((a, b) => this.getEffectivePrice(b) - this.getEffectivePrice(a));
    }
    if (sort === 'rating-desc') {
      return [...list].sort((a, b) => (b.ratingsAverage ?? 0) - (a.ratingsAverage ?? 0));
    }

    return list;
  });

  addToCart(productId: string): void {
    this.cartService.addToCart(productId).subscribe({
      next: () => this.cartService.loadCartCount(),
      error: (err) => console.error('Failed to add to cart:', err),
    });
  }

  toggleWishlist(productId: string): void {
    const remove = this.isInWishlist(productId);
    const request = remove
      ? this.wishlistService.removeFromWishlist(productId)
      : this.wishlistService.addToWishlist(productId);

    request.subscribe({
      next: () => {
        this.wishlistIds.update((ids) =>
          remove
            ? ids.filter((id) => id !== productId)
            : [...ids, productId],
        );
        this.wishlistService.loadWishlistCount();
      },
      error: (error) => {
        console.error(
          `Failed to ${remove ? 'remove from' : 'add to'} wishlist:`,
          error,
        );
      },
    });
  }

  isInWishlist(productId: string): boolean {
    return this.wishlistIds().includes(productId);
  }
}
