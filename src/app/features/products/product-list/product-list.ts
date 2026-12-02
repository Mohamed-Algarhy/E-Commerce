import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';

import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap } from 'rxjs';

import { CartService } from '../../../core/services/cart';
import { CategoryService } from '../../../core/services/category';
import { ProductService } from '../../../core/services/product';
import { WishlistService } from '../../../core/services/wishlist';
import { Auth } from '../../../core/services/auth';

import { Category } from '../../../shared/interfaces/category.interface';
import { Product } from '../../../shared/interfaces/product.interface';

@Component({
  selector: 'app-product-list',
  imports: [RouterLink],
  templateUrl: './product-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductList implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);
  private readonly authService = inject(Auth);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  products = signal<Product[]>([]);
  category = signal<Category | null>(null);

  isLoading = signal<boolean>(true);
  errorMessage = signal<string>('');
  actionMessage = signal<string>('');
  wishlistIds = signal<string[]>([]);
  flippedProductId = signal<string | null>(null);

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(
        switchMap((params) => {
          const categoryId = params.get('category');

          this.isLoading.set(true);
          this.errorMessage.set('');
          this.flippedProductId.set(null);

          const request = categoryId
            ? this.productService.getProductsByCategory(categoryId)
            : this.productService.getProducts();

          return request.pipe(
            catchError((error) => {
              console.error(error);

              this.errorMessage.set(
                'Failed to load products. Please try again.',
              );

              this.isLoading.set(false);
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((response) => {
        this.products.set(response?.data ?? []);
        this.isLoading.set(false);
      });

    this.route.queryParamMap
      .pipe(
        switchMap((params) => {
          const categoryId = params.get('category');

          return categoryId
            ? this.categoryService.getCategoryById(categoryId).pipe(
                catchError((error) => {
                  console.error('Failed to load category:', error);
                  return of(null);
                }),
                takeUntilDestroyed(this.destroyRef),
              )
            : of(null);
        }),
      )
      .subscribe((response) => {
        this.category.set(response?.data ?? null);
      });

    this.loadWishlist();
  }

  toggleCard(productId: string): void {
    this.flippedProductId.update((currentId) =>
      currentId === productId ? null : productId,
    );
  }

  isCardFlipped(productId: string): boolean {
    return this.flippedProductId() === productId;
  }

  loadWishlist(): void {
    if (!this.authService.isLoggedIn()) {
      this.wishlistIds.set([]);
      return;
    }

    this.wishlistService.getWishlist().subscribe({
      next: (response) => {
        this.wishlistIds.set(
          response.data.map((product) => product._id),
        );
      },
      error: () => {
        this.wishlistIds.set([]);
      },
    });
  }

  isInWishlist(productId: string): boolean {
    return this.wishlistIds().includes(productId);
  }

  toggleWishlist(productId: string): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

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

        this.actionMessage.set(
          remove ? 'Removed from wishlist.' : 'Added to wishlist.',
        );
      },
      error: (error) => {
        console.error(error);
        this.actionMessage.set('Could not update wishlist.');
      },
    });
  }

  addToCart(productId: string): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    this.cartService.addToCart(productId).subscribe({
      next: () => {
        this.actionMessage.set(
          'Product added to cart successfully.',
        );
      },
      error: (error) => {
        console.error(error);
        this.actionMessage.set('Failed to add product to cart.');
      },
    });
  }
}
