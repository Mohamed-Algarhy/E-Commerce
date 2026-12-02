
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  Product,
  ProductsResponse,
  ProductResponse,
} from '../../shared/interfaces/product.interface';

import {
  ReviewRequest,
  ReviewsResponse,
} from '../../shared/interfaces/review.interface';

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private readonly apiUrl = `${environment.apiUrl}/products`;
  private readonly http = inject(HttpClient);

  getProducts(): Observable<ProductsResponse> {
    return this.http.get<ProductsResponse>(this.apiUrl);
  }

  getProductById(id: string): Observable<ProductResponse> {
    return this.http.get<ProductResponse>(`${this.apiUrl}/${id}`);
  }

  getProductsByCategory(categoryId: string): Observable<ProductsResponse> {
    return this.http.get<ProductsResponse>(
      `${this.apiUrl}?category[in]=${categoryId}`
    );
  }

  getProductsByBrand(brandId: string): Observable<ProductsResponse> {
    return this.http.get<ProductsResponse>(
      `${this.apiUrl}?brand[in]=${brandId}`
    );
  }

  getProductReviews(productId: string): Observable<ReviewsResponse> {
    return this.http.get<ReviewsResponse>(
      `${this.apiUrl}/${productId}/reviews`
    );
  }

  addProductReview(
    productId: string,
    reviewData: ReviewRequest
  ): Observable<unknown> {
    return this.http.post(
      `${this.apiUrl}/${productId}/reviews`,
      reviewData
    );
  }

  deleteProductReview(reviewId: string): Observable<unknown> {
    return this.http.delete(
      `${environment.apiUrl}/reviews/${reviewId}`
    );
  }
}
