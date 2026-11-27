
import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { CartResponse } from '../../shared/interfaces/cart.interface';

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private readonly apiUrl = `${environment.apiUrl}/cart`;

  // عدد المنتجات في السلة
  readonly cartCount = signal(0);

  constructor(private http: HttpClient) {}

  // Get Cart
  getCart(): Observable<CartResponse> {
    return this.http.get<CartResponse>(this.apiUrl).pipe(
      tap((response) => {
        this.cartCount.set(response.numOfCartItems ?? 0);
      })
    );
  }

  // تحميل عدد المنتجات عند تشغيل التطبيق
  loadCartCount(): void {
    this.getCart().subscribe({
      error: (error) => {
        console.error('Failed to load cart count:', error);
      },
    });
  }

  // Add Product To Cart
  addToCart(productId: string): Observable<CartResponse> {
    return this.http.post<CartResponse>(
      this.apiUrl,
      { productId }
    ).pipe(
      tap((response) => {
        this.cartCount.set(response.numOfCartItems ?? 0);
      })
    );
  }

  // Update Cart Item Quantity
  updateCartItem(
    productId: string,
    count: number
  ): Observable<CartResponse> {
    return this.http.put<CartResponse>(
      `${this.apiUrl}/${productId}`,
      { count }
    ).pipe(
      tap((response) => {
        this.cartCount.set(response.numOfCartItems ?? 0);
      })
    );
  }

  // Remove Product From Cart
  removeCartItem(productId: string): Observable<CartResponse> {
    return this.http.delete<CartResponse>(
      `${this.apiUrl}/${productId}`
    ).pipe(
      tap((response) => {
        this.cartCount.set(response.numOfCartItems ?? 0);
      })
    );
  }
}
