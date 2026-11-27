
import {
  Component,
  OnInit,
  inject,
  signal,
  PLATFORM_ID,
} from '@angular/core';

import { isPlatformBrowser, DatePipe, DecimalPipe, NgClass } from '@angular/common';
import { RouterLink } from '@angular/router';

import { OrdersService } from '../../core/services/orders';
import { Order } from '../../shared/interfaces/order.interface';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [RouterLink, DatePipe, DecimalPipe, NgClass],
  templateUrl: './orders.html',
  styleUrl: './orders.css',
})
export class Orders implements OnInit {
  private ordersService = inject(OrdersService);
  private platformId = inject(PLATFORM_ID);

  orders = signal<Order[]>([]);
  isLoading = signal(true);
  errorMessage = signal('');
  expandedOrders = signal<string[]>([]);

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadOrders();
    } else {
      this.isLoading.set(false);
    }
  }

  loadOrders(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const userId = localStorage.getItem('userId');

    if (!userId) {
      this.errorMessage.set('User ID not found. Please login again.');
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.ordersService.getUserOrders(userId).subscribe({
      next: (response: unknown) => {
        const ordersData = this.extractOrders(response);
        this.orders.set(ordersData);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Orders API Error:', error);

        this.errorMessage.set(
          error?.error?.message ||
            `Failed to load orders. Status: ${error?.status ?? 'Unknown'}`
        );

        this.isLoading.set(false);
      },
    });
  }

  private extractOrders(response: unknown): Order[] {
    if (Array.isArray(response)) {
      return response;
    }

    if (response && typeof response === 'object') {
      const resObj = response as { data?: Order[]; orders?: Order[] };
      return resObj.data ?? resObj.orders ?? [];
    }

    return [];
  }

  toggleOrderDetails(orderId: string): void {
    this.expandedOrders.update((current) =>
      current.includes(orderId)
        ? current.filter((id) => id !== orderId)
        : [...current, orderId]
    );
  }

  isOrderExpanded(orderId: string): boolean {
    return this.expandedOrders().includes(orderId);
  }

  getItemsCount(order: Order): number {
    return (order.cartItems ?? []).reduce(
      (total, item) => total + (item.count ?? 0),
      0
    );
  }

  getExtraProductsCount(order: Order): number {
    return Math.max((order.cartItems?.length ?? 0) - 1, 0);
  }

  getFirstProductImage(order: Order): string {
    return order.cartItems?.[0]?.product?.imageCover ?? '';
  }

  getFirstProductTitle(order: Order): string {
    return order.cartItems?.[0]?.product?.title ?? 'Order products';
  }

  getOrderNumber(order: Order): string {
    return order._id ? order._id.slice(-5).toUpperCase() : '-----';
  }

  getOrderLocation(order: Order): string {
    return order.shippingAddress?.city || 'Address not available';
  }

  getOrderStatus(order: Order): string {
    if (order.isDelivered) {
      return 'Delivered';
    }

    return 'Processing';
  }

  getOrderStatusClass(order: Order): string {
    if (order.isDelivered) {
      return 'bg-emerald-100 text-emerald-700';
    }

    return 'bg-amber-100 text-amber-700';
  }

  getPaymentMethod(paymentMethodType: string): string {
    return paymentMethodType === 'cash'
      ? 'Cash on Delivery'
      : 'Online Payment';
  }
}
