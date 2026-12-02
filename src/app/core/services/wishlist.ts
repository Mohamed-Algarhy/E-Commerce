
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  WishlistResponse,
  WishlistActionResponse,
} from '../../shared/interfaces/wishlist.interface';

@Injectable({
  providedIn: 'root',
})
export class WishlistService {
  private readonly apiUrl = `${environment.apiUrl}/wishlist`;

  // عدد المنتجات في الـ Wishlist
  readonly wishlistCount = signal(0);

  private readonly http = inject(HttpClient);

  // Get Wishlist
  getWishlist(): Observable<WishlistResponse> {
    return this.http.get<WishlistResponse>(this.apiUrl).pipe(
      tap((response) => {
        this.wishlistCount.set(response.count ?? response.data.length);
      })
    );
  }

  // تحميل العدد عند فتح التطبيق
  loadWishlistCount(): void {
    this.getWishlist().subscribe({
      error: (error) => {
        console.error('Failed to load wishlist count:', error);
      },
    });
  }

  // Add Product To Wishlist
  addToWishlist(productId: string): Observable<WishlistActionResponse> {
    return this.http.post<WishlistActionResponse>(
      this.apiUrl,
      { productId }
    ).pipe(
      tap((response) => this.updateWishlistCount(response))
    );
  }

  // Remove Product From Wishlist
  removeFromWishlist(productId: string): Observable<WishlistActionResponse> {
    return this.http.delete<WishlistActionResponse>(
      `${this.apiUrl}/${productId}`
    ).pipe(
      tap((response) => this.updateWishlistCount(response))
    );
  }

  private updateWishlistCount(response: WishlistActionResponse): void {
    this.wishlistCount.set(response.data.length);
  }
}
