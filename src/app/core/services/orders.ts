
import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  OrdersResponse,
  OrderShippingAddress,
} from '../../shared/interfaces/order.interface';

@Injectable({
  providedIn: 'root',
})
export class OrdersService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/orders`;

  private readonly apiRoot = environment.apiUrl.replace(/\/api\/v\d+\/?$/, '');

  private readonly checkoutApiUrl = `${this.apiRoot}/api/v1/orders`;

  getAllOrders(): Observable<OrdersResponse> {
    return this.http.get<OrdersResponse>(this.apiUrl);
  }

  getUserOrders(userId: string): Observable<OrdersResponse> {
    return this.http.get<OrdersResponse>(`${this.apiUrl}/user/${userId}`);
  }

  createCashOrder(
    cartId: string,
    shippingAddress: OrderShippingAddress
  ): Observable<any> {
    return this.http.post(`${this.apiUrl}/${cartId}`, {
      shippingAddress,
    });
  }

  createCheckoutSession(
    cartId: string,
    shippingAddress: OrderShippingAddress
  ): Observable<any> {
    if (!isPlatformBrowser(this.platformId)) {
      throw new Error('Online checkout is only available in the browser.');
    }

    const redirectUrl = encodeURIComponent(window.location.origin);

    return this.http.post(
      `${this.checkoutApiUrl}/checkout-session/${cartId}?url=${redirectUrl}`,
      { shippingAddress }
    );
  }
}
