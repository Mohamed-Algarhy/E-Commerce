
import {
  Component,
  OnInit,
  OnDestroy,
  effect,
  inject,
  signal,
  PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  Router,
  RouterLink,
  RouterLinkActive,
  NavigationEnd,
} from '@angular/router';

import { filter, Subscription } from 'rxjs';

import { CategoryService } from '../../../core/services/category';
import { WishlistService } from '../../../core/services/wishlist';
import { CartService } from '../../../core/services/cart';
import { Auth } from '../../../core/services/auth';

import { Category } from '../../interfaces/category.interface';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, ReactiveFormsModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar implements OnInit, OnDestroy {
  private readonly categoryService = inject(CategoryService);
  private readonly authService = inject(Auth);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly wishlistService = inject(WishlistService);
  readonly cartService = inject(CartService);

  private routerSubscription?: Subscription;

  searchControl = new FormControl<string>('', { nonNullable: true });

  isMenuOpen = signal(false);
  isAccountOpen = signal(false);

  categories = signal<Category[]>([]);

  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly currentUser = this.authService.currentUser;

  constructor() {
    effect(() => {
      if (!this.isBrowser) return;

      if (this.isLoggedIn()) {
        this.wishlistService.loadWishlistCount();
        this.cartService.loadCartCount();
      } else {
        this.wishlistService.wishlistCount.set(0);
        this.cartService.cartCount.set(0);
      }
    });
  }

  ngOnInit(): void {
    this.getCategories();
    this.syncSearchFromUrl(this.router.url);

    this.routerSubscription = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.closeMenu();
        this.closeAccount();
        this.syncSearchFromUrl(event.urlAfterRedirects);
      });
  }

  ngOnDestroy(): void {
    this.routerSubscription?.unsubscribe();
  }

  private syncSearchFromUrl(url: string): void {
    const urlTree = this.router.parseUrl(url);
    if (url.startsWith('/search')) {
      const q = urlTree.queryParams['q'] ?? urlTree.queryParams['search'] ?? '';
      this.searchControl.setValue(q, { emitEvent: false });
    }
  }

  onSearch(event?: Event): void {
    event?.preventDefault();
    const query = this.searchControl.value.trim();

    this.closeMenu();
    this.closeAccount();

    void this.router.navigate(['/search'], {
      queryParams: query ? { q: query } : {},
    });
  }

  clearSearch(): void {
    this.searchControl.setValue('');
    if (this.router.url.startsWith('/search')) {
      void this.router.navigate(['/search']);
    }
  }

  getCategories(): void {
    this.categoryService.getCategories().subscribe({
      next: (response) => {
        this.categories.set(response.data);
      },
      error: (error) => {
        console.error('Failed to load categories:', error);
      },
    });
  }

  toggleMenu(): void {
    this.isMenuOpen.update((value) => !value);
    this.isAccountOpen.set(false);
  }

  closeMenu(): void {
    this.isMenuOpen.set(false);
  }

  toggleAccount(): void {
    this.isAccountOpen.update((value) => !value);
  }

  closeAccount(): void {
    this.isAccountOpen.set(false);
  }

  logout(): void {
    this.authService.logout();

    this.isAccountOpen.set(false);
    this.closeMenu();

    void this.router.navigate(['/login']);
  }
}
