import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { Auth } from '../../core/services/auth';
import { BrandService } from '../../core/services/brand';
import { CartService } from '../../core/services/cart';
import { CategoryService } from '../../core/services/category';
import { ProductService } from '../../core/services/product';
import { WishlistService } from '../../core/services/wishlist';
import { Search } from './search';

describe('Search', () => {
  const wishlistService = {
    getWishlist: vi.fn(() => of({ data: [{ _id: 'saved-product' }] })),
    addToWishlist: vi.fn(() => of({ data: [] })),
    removeFromWishlist: vi.fn(() => of({ data: [] })),
    loadWishlistCount: vi.fn(),
  };

  beforeEach(async () => {
    wishlistService.getWishlist.mockClear();
    wishlistService.addToWishlist.mockClear();
    wishlistService.removeFromWishlist.mockClear();
    wishlistService.loadWishlistCount.mockClear();

    await TestBed.configureTestingModule({
      imports: [Search],
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: { isLoggedIn: signal(true) } },
        { provide: ProductService, useValue: { getProducts: () => of({ data: [] }) } },
        { provide: CategoryService, useValue: { getCategories: () => of({ data: [] }) } },
        { provide: BrandService, useValue: { getBrands: () => of({ data: [] }) } },
        { provide: CartService, useValue: { addToCart: () => of({}) } },
        { provide: WishlistService, useValue: wishlistService },
      ],
    }).compileComponents();
  });

  it('loads wishlist IDs and toggles the matching item', async () => {
    const fixture = TestBed.createComponent(Search);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;

    expect(component.isInWishlist('saved-product')).toBe(true);

    component.toggleWishlist('saved-product');
    expect(wishlistService.removeFromWishlist).toHaveBeenCalledWith('saved-product');
    expect(component.isInWishlist('saved-product')).toBe(false);

    component.toggleWishlist('new-product');
    expect(wishlistService.addToWishlist).toHaveBeenCalledWith('new-product');
    expect(component.isInWishlist('new-product')).toBe(true);
    expect(wishlistService.loadWishlistCount).toHaveBeenCalledTimes(2);
  });
});
