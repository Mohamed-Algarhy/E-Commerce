
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';

import { WishlistService } from '../../core/services/wishlist';
import { CartService } from '../../core/services/cart';
import { Alert } from '../../core/services/alert';
import { ScrollRevealDirective } from '../../shared/directives/scroll-reveal.directive';
import { Product } from '../../shared/interfaces/product.interface';
import { WishlistResponse } from '../../shared/interfaces/wishlist.interface';

@Component({
  selector: 'app-wishlist',
  standalone: true,
  imports: [RouterLink, DecimalPipe, ScrollRevealDirective],
  templateUrl: './wishlist.html',
  styleUrl: './wishlist.css',
})
export class Wishlist implements OnInit {
  private wishlistService = inject(WishlistService);
  private cartService = inject(CartService);
  private alert = inject(Alert);

  products = signal<Product[]>([]);
  count = signal<number>(0);

  isLoading = signal<boolean>(true);
  errorMessage = signal<string>('');
  successMessage = signal<string>('');
  updatingProductId = signal<string>('');

  addedToCartIds = signal<string[]>([]);

  ngOnInit(): void {
    this.getWishlist();
  }

  getWishlist(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.wishlistService.getWishlist().subscribe({
      next: (response: WishlistResponse) => {
        this.products.set(response.data);
        this.count.set(response.count);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error(error);
        this.errorMessage.set('Failed to load your wishlist.');
        this.isLoading.set(false);
        this.alert.error('Loading Failed', 'Could not load your wishlist.');
      },
    });
  }

  async removeProduct(productId: string): Promise<void> {
    if (this.updatingProductId()) return;

    const confirmed = await this.alert.confirm(
      'Remove Product?',
      'Are you sure you want to remove this product from your wishlist?',
      'Yes, remove it'
    );

    if (!confirmed) return;

    this.updatingProductId.set(productId);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.wishlistService.removeFromWishlist(productId).subscribe({
      next: () => {
        this.products.update((products) =>
          products.filter((product) => product._id !== productId)
        );

        this.count.update((value) => Math.max(0, value - 1));
        this.updatingProductId.set('');

        this.alert.success(
          'Removed Successfully',
          'Product removed from your wishlist.'
        );
      },
      error: (error) => {
        console.error(error);
        this.updatingProductId.set('');

        this.alert.error(
          'Operation Failed',
          'Failed to remove product from wishlist.'
        );
      },
    });
  }

  addToCart(productId: string): void {
    if (
      this.updatingProductId() ||
      this.addedToCartIds().includes(productId)
    ) return;

    this.updatingProductId.set(productId);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.cartService.addToCart(productId).subscribe({
      next: () => {
        this.addedToCartIds.update((ids) => [...ids, productId]);
        this.updatingProductId.set('');

        this.alert.success(
          'Added to Cart!',
          'Product added to your cart successfully.'
        );
      },
      error: (error) => {
        console.error(error);
        this.updatingProductId.set('');

        this.alert.error(
          'Could Not Add Product',
          'Failed to add product to cart. Please try again.'
        );
      },
    });
  }
}
