
import {
  Component,
  OnInit,
  inject,
  signal,
  PLATFORM_ID,
} from '@angular/core';

import {
  isPlatformBrowser,
  DatePipe,
  CurrencyPipe,
} from '@angular/common';

import { ActivatedRoute, RouterLink } from '@angular/router';

import { OrdersService } from '../../../core/services/orders';
import { Order } from '../../../shared/interfaces/order.interface';

@Component({
  selector: 'app-order-details',
  standalone: true,
  imports: [RouterLink, DatePipe, CurrencyPipe],
  templateUrl: './order-details.html',
})
export class OrderDetails implements OnInit {
  private route = inject(ActivatedRoute);
  private ordersService = inject(OrdersService);
  private platformId = inject(PLATFORM_ID);

  order = signal<Order | null>(null);
  isLoading = signal(true);
  errorMessage = signal('');

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadOrder();
    } else {
      this.isLoading.set(false);
    }
  }

  loadOrder(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const orderId = this.route.snapshot.paramMap.get('id');
    const userId = localStorage.getItem('userId');

    if (!orderId || !userId) {
      this.errorMessage.set(
        'Unable to find this order. Please login again.'
      );
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.ordersService.getUserOrders(userId).subscribe({
      next: (response) => {
        const ordersData = Array.isArray(response)
          ? response
          : response.data ?? [];

        const selectedOrder = ordersData.find(
          (item: Order) => item._id === orderId
        );

        if (!selectedOrder) {
          this.errorMessage.set('Order not found.');
        } else {
          this.order.set(selectedOrder);
        }

        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Order Details Error:', error);

        this.errorMessage.set(
          error.error?.message || 'Failed to load order details.'
        );

        this.isLoading.set(false);
      },
    });
  }

  getOrderStatus(order: Order): string {
    if (order.isDelivered) {
      return 'Delivered';
    }

    if (order.isPaid) {
      return 'Processing';
    }

    return 'Pending';
  }

  getOrderStatusClass(order: Order): string {
    if (order.isDelivered) {
      return 'bg-green-100 text-green-700';
    }

    if (order.isPaid) {
      return 'bg-blue-100 text-blue-700';
    }

    return 'bg-yellow-100 text-yellow-700';
  }

  getPaymentMethod(paymentMethodType: string): string {
    return paymentMethodType === 'cash'
      ? 'Cash on Delivery'
      : 'Online Payment';
  }

  getItemsCount(order: Order): number {
    return order.cartItems.reduce(
      (total, item) => total + item.count,
      0
    );
  }
}
