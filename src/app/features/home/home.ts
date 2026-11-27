import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';

import { Router, RouterLink } from '@angular/router';

import Swiper from 'swiper';
import { Navigation, Pagination } from 'swiper/modules';

import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

import { ProductService } from '../../core/services/product';
import { CartService } from '../../core/services/cart';
import { WishlistService } from '../../core/services/wishlist';
import { Auth } from '../../core/services/auth';

import { Product } from '../../shared/interfaces/product.interface';
import { ScrollRevealDirective } from '../../shared/directives/scroll-reveal.directive';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, ScrollRevealDirective],
  templateUrl: './home.html',
})
export class Home implements OnInit, AfterViewInit, OnDestroy {
  private productService = inject(ProductService);
  private cartService = inject(CartService);
  private wishlistService = inject(WishlistService);
  private authService = inject(Auth);
  private router = inject(Router);

  @ViewChild('homeSwiper') homeSwiper!: ElementRef<HTMLElement>;
  @ViewChild('nextButton') nextButton!: ElementRef<HTMLElement>;
  @ViewChild('prevButton') prevButton!: ElementRef<HTMLElement>;
  @ViewChild('pagination') pagination!: ElementRef<HTMLElement>;

  private swiper?: Swiper;

  products = signal<Product[]>([]);
  isLoading = signal<boolean>(true);
  errorMessage = signal<string>('');
  actionMessage = signal<string>('');

  comparedProducts = signal<string[]>([]);
  flippedProductId = signal<string | null>(null);

  slides = [
    {
      title: 'Premium Quality Guaranteed',
      description: 'Fresh from farm to your table',
      primaryText: 'Shop Now',
      secondaryText: 'Learn More',
      secondaryLink: '/categories',
      image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1600',
    },
    {
      title: 'Fresh Products Delivered to your Door',
      description: 'Get 20% off your first order',
      primaryText: 'Shop Now',
      secondaryText: 'View Deals',
      secondaryLink: '/products',
      image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1600',
    },
    {
      title: 'Fast & Free Delivery',
      description: 'Same day delivery available',
      primaryText: 'Order Now',
      secondaryText: 'Explore Categories',
      secondaryLink: '/categories',
      image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1600',
    },
  ];

  constructor() {
    afterNextRender(() => {
      this.initSwiper();
    });
  }

  ngOnInit(): void {
    this.getFeaturedProducts();
  }

  getFeaturedProducts(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.productService.getProducts().subscribe({
      next: (response) => {
        this.products.set(response.data);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error(error);
        this.errorMessage.set('Failed to load products. Please try again.');
        this.isLoading.set(false);
      },
    });
  }

  addToCart(productId: string): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    this.actionMessage.set('');

    this.cartService.addToCart(productId).subscribe({
      next: () => {
        this.actionMessage.set('Product added to cart successfully.');
      },
      error: (error) => {
        console.error(error);
        this.actionMessage.set('Failed to add product to cart.');
      },
    });
  }

  addToWishlist(productId: string): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    this.actionMessage.set('');

    this.wishlistService.addToWishlist(productId).subscribe({
      next: () => {
        this.actionMessage.set('Product added to wishlist successfully.');
      },
      error: (error) => {
        console.error(error);
        this.actionMessage.set('Failed to add product to wishlist.');
      },
    });
  }

  toggleCompare(productId: string): void {
    const currentProducts = this.comparedProducts();

    if (currentProducts.includes(productId)) {
      this.comparedProducts.set(
        currentProducts.filter((id) => id !== productId),
      );

      this.actionMessage.set('Product removed from comparison.');
      return;
    }

    this.comparedProducts.set([...currentProducts, productId]);
    this.actionMessage.set('Product added to comparison.');
  }

  isCompared(productId: string): boolean {
    return this.comparedProducts().includes(productId);
  }

  toggleCard(productId: string): void {
    this.flippedProductId.update((currentId) =>
      currentId === productId ? null : productId,
    );
  }

  isCardFlipped(productId: string): boolean {
    return this.flippedProductId() === productId;
  }

  ngAfterViewInit(): void {}

  private initSwiper(): void {
    this.swiper = new Swiper(this.homeSwiper.nativeElement, {
      modules: [Navigation, Pagination],
      slidesPerView: 1,
      loop: true,
      speed: 700,

      navigation: {
        nextEl: this.nextButton.nativeElement,
        prevEl: this.prevButton.nativeElement,
      },

      pagination: {
        el: this.pagination.nativeElement,
        clickable: true,
        bulletClass:
          'swiper-pagination-bullet !h-2.5 !w-2.5 !bg-white !opacity-50 !transition-all !duration-300',
        bulletActiveClass:
          'swiper-pagination-bullet-active !w-8 !rounded-full !opacity-100',
      },
    });
  }

  ngOnDestroy(): void {
    this.swiper?.destroy(true, true);
  }
}
