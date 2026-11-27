
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';

import { ScrollRevealDirective } from '../../shared/directives/scroll-reveal.directive';
import { CartService } from '../../core/services/cart';
import { Alert } from '../../core/services/alert';

import {
  CartData,
  CartProduct,
  CartResponse,
} from '../../shared/interfaces/cart.interface';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [RouterLink, DecimalPipe, ScrollRevealDirective],
  templateUrl: './cart.html',
  styleUrl: './cart.css',
})
export class Cart implements OnInit {
  private cartService = inject(CartService);
  private alert = inject(Alert);

  cart = signal<CartData | null>(null);
  numOfCartItems = signal<number>(0);
  isLoading = signal<boolean>(true);
  errorMessage = signal<string>('');
  updatingProductId = signal<string>('');

  ngOnInit(): void {
    this.getCart();
  }

  getCart(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.cartService.getCart().subscribe({
      next: (response) => {
        this.setCartData(response);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error(error);
        this.errorMessage.set('Failed to load your cart. Please try again.');
        this.isLoading.set(false);

        this.alert.error(
          'Loading Failed',
          'Could not load your cart. Please try again.'
        );
      },
    });
  }

  setCartData(response: CartResponse): void {
    this.cart.set(response.data);
    this.numOfCartItems.set(response.numOfCartItems);
  }

  updateQuantity(item: CartProduct, count: number): void {
    if (count < 1 || this.updatingProductId()) return;

    this.updatingProductId.set(item.product._id);

    this.cartService.updateCartItem(item.product._id, count).subscribe({
      next: (response) => {
        this.setCartData(response);
        this.updatingProductId.set('');

        this.alert.success(
          'Cart Updated',
          'Product quantity updated successfully.'
        );
      },
      error: (error) => {
        console.error(error);
        this.updatingProductId.set('');

        this.alert.error(
          'Update Failed',
          'Failed to update product quantity.'
        );
      },
    });
  }

  async removeProduct(productId: string): Promise<void> {
    if (this.updatingProductId()) return;

    const confirmed = await this.alert.confirm(
      'Remove Product?',
      'Are you sure you want to remove this product from your cart?',
      'Yes, remove it'
    );

    if (!confirmed) return;

    this.updatingProductId.set(productId);

    this.cartService.removeCartItem(productId).subscribe({
      next: (response) => {
        this.setCartData(response);
        this.updatingProductId.set('');

        this.alert.success(
          'Removed Successfully',
          'Product removed from your cart.'
        );
      },
      error: (error) => {
        console.error(error);
        this.updatingProductId.set('');

        this.alert.error(
          'Remove Failed',
          'Failed to remove product from cart.'
        );
      },
    });
  }
}
