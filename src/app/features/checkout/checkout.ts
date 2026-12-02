
import {Component,computed,OnInit,signal,inject,PLATFORM_ID,} from '@angular/core';
import { DecimalPipe, isPlatformBrowser } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { CartService } from '../../core/services/cart';
import { OrdersService } from '../../core/services/orders';
import { Alert } from '../../core/services/alert';

import { CartProduct } from '../../shared/interfaces/cart.interface';

interface CheckoutSessionResponse {
  session?: { url?: string };
  sessionUrl?: string;
  url?: string;
  data?: {
    session?: { url?: string };
    url?: string;
  };
}

@Component({
  selector: 'app-checkout',
  imports: [RouterLink, ReactiveFormsModule, DecimalPipe],
  templateUrl: './checkout.html',
  styleUrl: './checkout.css',
})
export class Checkout implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);

  // Page states
  isLoading = signal(true);
  isSubmitting = signal(false);
  errorMessage = signal('');

  // Cart data
  cartItems = signal<CartProduct[]>([]);
  cartId = signal('');

  totalPrice = computed(() =>
    this.cartItems().reduce(
      (total, item) => total + item.price * item.count,
      0
    )
  );

  totalItems = computed(() =>
    this.cartItems().reduce((total, item) => total + item.count, 0)
  );

  // Payment
  paymentMethod = signal<'cash' | 'online'>('cash');

  // Checkout form
  checkoutForm;

  constructor(
    private fb: FormBuilder,
    private cartService: CartService,
    private ordersService: OrdersService,
    private alert: Alert,
    private router: Router
  ) {
    this.checkoutForm = this.fb.group({
      city: ['', [Validators.required]],
      details: ['', [Validators.required, Validators.minLength(5)]],
      phone: [
        '',
        [
          Validators.required,
          Validators.pattern(/^01[0125][0-9]{8}$/),
        ],
      ],
      postalCode: [''],
    });
  }

  ngOnInit(): void {
    this.loadCart();
  }

  loadCart(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.cartService.getCart().subscribe({
      next: (response) => {
        this.cartItems.set(response.data?.products ?? []);
        this.cartId.set(response.cartId || response.data?._id || '');
        this.isLoading.set(false);

        if (!this.cartItems().length) {
          this.errorMessage.set('Your cart is empty.');
        }
      },
      error: (error) => {
        console.error('Failed to load cart:', error);
        this.errorMessage.set(
          error.error?.message || 'Failed to load your cart. Please try again.'
        );
        this.isLoading.set(false);
      },
    });
  }

  selectPayment(method: 'cash' | 'online'): void {
    this.paymentMethod.set(method);
  }

  getItemTotal(item: CartProduct): number {
    return item.price * item.count;
  }

  placeOrder(): void {
    if (this.checkoutForm.invalid) {
      this.checkoutForm.markAllAsTouched();

      this.alert.error('Please fill in all required fields correctly.');
      return;
    }

    if (!this.cartId() || !this.cartItems().length) {
      this.alert.error('Your cart is empty or unavailable.');
      return;
    }

    this.isSubmitting.set(true);

    const formValue = this.checkoutForm.getRawValue();

    const shippingAddress = {
      details: formValue.details!,
      phone: formValue.phone!,
      city: formValue.city!,
      postalCode: formValue.postalCode || '',
    };

    if (this.paymentMethod() === 'cash') {
      this.ordersService
        .createCashOrder(this.cartId(), shippingAddress)
        .subscribe({
          next: () => {
            this.isSubmitting.set(false);
            this.alert.success('Your order has been placed successfully!');
            this.router.navigate(['/orders']);
          },
          error: (error) => {
            console.error('Cash order error:', error);
            this.isSubmitting.set(false);
            this.alert.error(
              error.error?.message || 'Failed to place your order.'
            );
          },
        });
    } else {
      this.ordersService
        .createCheckoutSession(this.cartId(), shippingAddress)
        .subscribe({
          next: (response: CheckoutSessionResponse) => {
            this.isSubmitting.set(false);

            const checkoutUrl =
              response?.session?.url ||
              response?.sessionUrl ||
              response?.url ||
              response?.data?.session?.url ||
              response?.data?.url;

            if (checkoutUrl) {
              if (isPlatformBrowser(this.platformId)) {
                window.location.href = checkoutUrl;
              }
            } else {
              console.error('Checkout session response:', response);
              this.alert.error(
                'Payment session was created, but the payment URL was not returned.'
              );
            }
          },
          error: (error) => {
            console.error('Online checkout error:', error);
            this.isSubmitting.set(false);
            this.alert.error(
              error.error?.message || 'Failed to start online payment.'
            );
          },
        });
    }
  }
}
