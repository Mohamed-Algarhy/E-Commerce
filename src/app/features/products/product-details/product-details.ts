import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
  PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { concatMap, from, last } from 'rxjs';

import { ProductService } from '../../../core/services/product';
import { CartService } from '../../../core/services/cart';
import { WishlistService } from '../../../core/services/wishlist';
import { Alert } from '../../../core/services/alert';
import { Auth } from '../../../core/services/auth';

import { Product } from '../../../shared/interfaces/product.interface';
import {
  Review,
  ReviewRequest,
} from '../../../shared/interfaces/review.interface';

type ProductTab = 'details' | 'reviews' | 'shipping';

@Component({
  selector: 'app-product-details',
  imports: [RouterLink],
  templateUrl: './product-details.html',
  styleUrl: './product-details.css',
})
export class ProductDetails implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);
  private readonly alert = inject(Alert);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly authService = inject(Auth);
  private readonly platformId = inject(PLATFORM_ID);

  private readonly isBrowser = isPlatformBrowser(this.platformId);

  product = signal<Product | null>(null);

  isLoading = signal<boolean>(true);
  errorMessage = signal<string>('');

  isAddingToCart = signal<boolean>(false);
  isBuyingNow = signal<boolean>(false);

  selectedImage = signal<string>('');
  selectedQuantity = signal<number>(1);

  activeTab = signal<ProductTab>('details');

  relatedProducts = signal<Product[]>([]);
  wishlistIds = signal<string[]>([]);

  // Reviews
  reviews = signal<Review[]>([]);
  isLoadingReviews = signal<boolean>(false);
  isSubmittingReview = signal<boolean>(false);
  deletingReviewId = signal<string | null>(null);

  reviewText = signal<string>('');
  selectedRating = signal<number>(5);
  reviewError = signal<string>('');

  galleryImages = computed(() => {
    const item = this.product();

    if (!item) return [];

    return [
      ...new Set(
        [item.imageCover, ...(item.images ?? [])].filter(Boolean),
      ),
    ];
  });

  unitPrice = computed(() => {
    const item = this.product();

    return item
      ? item.priceAfterDiscount ?? item.price
      : 0;
  });

  totalPrice = computed(() => {
    return this.unitPrice() * this.selectedQuantity();
  });

  ngOnInit(): void {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const id = params.get('id');

        if (id) {
          this.getProductDetails(id);
        } else {
          this.errorMessage.set('Product ID not found.');
          this.isLoading.set(false);
        }
      });
  }

  getProductDetails(id: string): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.product.set(null);
    this.selectedImage.set('');
    this.selectedQuantity.set(1);
    this.activeTab.set('details');
    this.reviews.set([]);
    this.reviewText.set('');
    this.selectedRating.set(5);
    this.reviewError.set('');

    this.productService.getProductById(id).subscribe({
      next: (response) => {
        const item = response.data;

        this.product.set(item);

        this.selectedImage.set(
          item.imageCover || item.images?.[0] || '',
        );

        this.isLoading.set(false);

        this.loadRelatedProducts(item);
        this.loadReviews(item._id);

        if (this.isBrowser && this.authService.isLoggedIn()) {
          this.loadWishlist();
        }
      },
      error: (error) => {
        console.error(error);
        this.errorMessage.set('Failed to load product details.');
        this.isLoading.set(false);

        this.alert.error(
          'Loading Failed',
          'Could not load product details.',
        );
      },
    });
  }

  // Reviews Methods

  loadReviews(productId: string): void {
    this.isLoadingReviews.set(true);
    this.reviewError.set('');

    this.productService.getProductReviews(productId).subscribe({
      next: (response) => {
        this.reviews.set(response.data ?? []);
        this.isLoadingReviews.set(false);
      },
      error: (error) => {
        console.error('Failed to load product reviews:', error);

        this.reviews.set([]);
        this.reviewError.set(
          'Could not load reviews. Please try again.',
        );
        this.isLoadingReviews.set(false);
      },
    });
  }

  setRating(rating: number): void {
    this.selectedRating.set(rating);
  }

  addReview(): void {
    const item = this.product();
    const review = this.reviewText().trim();

    if (!this.isBrowser || !this.authService.isLoggedIn()) {
      this.alert.error(
        'Login Required',
        'Please login to add a review.',
      );
      return;
    }

    if (!item || this.isSubmittingReview()) return;

    if (!review) {
      this.reviewError.set('Please write your review.');
      return;
    }

    if (this.selectedRating() < 1 || this.selectedRating() > 5) {
      this.reviewError.set('Please select a rating.');
      return;
    }

    const reviewData: ReviewRequest = {
      review,
      rating: this.selectedRating(),
    };

    this.isSubmittingReview.set(true);
    this.reviewError.set('');

    this.productService
      .addProductReview(item._id, reviewData)
      .subscribe({
        next: () => {
          this.isSubmittingReview.set(false);
          this.reviewText.set('');
          this.selectedRating.set(5);

          this.alert.success(
            'Review Added',
            'Your review was added successfully.',
          );

          this.loadReviews(item._id);
        },
        error: (error) => {
          console.error('Failed to add review:', error);

          this.isSubmittingReview.set(false);

          this.reviewError.set(
            error?.error?.message ||
              'Could not add your review. Please try again.',
          );
        },
      });
  }

  deleteReview(reviewId: string): void {
    const item = this.product();

    if (
      !this.isBrowser ||
      !this.authService.isLoggedIn() ||
      !item ||
      this.deletingReviewId()
    ) {
      return;
    }

    this.deletingReviewId.set(reviewId);

    this.productService.deleteProductReview(reviewId).subscribe({
      next: () => {
        this.deletingReviewId.set(null);

        this.alert.success(
          'Review Deleted',
          'Your review was deleted successfully.',
        );

        this.loadReviews(item._id);
      },
      error: (error) => {
        console.error('Failed to delete review:', error);

        this.deletingReviewId.set(null);

        this.alert.error(
          'Delete Failed',
          'Could not delete this review. Please try again.',
        );
      },
    });
  }

  isMyReview(review: Review): boolean {
    if (!this.isBrowser) return false;

    const currentUserId = localStorage.getItem('userId');

    return !!currentUserId && review.user?._id === currentUserId;
  }

  formatReviewDate(date: string): string {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  // Product Methods

  changeImage(image: string): void {
    this.selectedImage.set(image);
  }

  increaseQuantity(): void {
    const item = this.product();

    if (item && this.selectedQuantity() < item.quantity) {
      this.selectedQuantity.update((quantity) => quantity + 1);
    }
  }

  decreaseQuantity(): void {
    if (this.selectedQuantity() > 1) {
      this.selectedQuantity.update((quantity) => quantity - 1);
    }
  }

  addToCart(): void {
    this.performCartAction(false);
  }

  buyNow(): void {
    this.performCartAction(true);
  }

  private performCartAction(goToCheckout: boolean): void {
    if (!this.isBrowser) return;

    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    const item = this.product();

    if (
      !item ||
      item.quantity < 1 ||
      this.isAddingToCart() ||
      this.isBuyingNow()
    ) {
      return;
    }

    if (goToCheckout) {
      this.isBuyingNow.set(true);
    } else {
      this.isAddingToCart.set(true);
    }

    const requests = Array.from(
      { length: this.selectedQuantity() },
      () => item._id,
    );

    from(requests)
      .pipe(
        concatMap((productId) =>
          this.cartService.addToCart(productId),
        ),
        last(),
      )
      .subscribe({
        next: () => {
          this.isAddingToCart.set(false);
          this.isBuyingNow.set(false);

          if (goToCheckout) {
            this.alert.success(
              'Added to Cart!',
              'Your product was added. Redirecting to checkout...',
            );

            this.router.navigate(['/checkout']);
          } else {
            this.alert.success(
              'Added to Cart!',
              'Product added to your cart successfully.',
            );
          }
        },
        error: (error) => {
          console.error(error);

          this.isAddingToCart.set(false);
          this.isBuyingNow.set(false);

          this.alert.error(
            'Operation Failed',
            'Failed to add product to cart. Please try again.',
          );
        },
      });
  }

  loadRelatedProducts(currentProduct: Product): void {
    this.productService.getProducts().subscribe({
      next: (response) => {
        const related = response.data
          .filter(
            (item) =>
              item._id !== currentProduct._id &&
              item.category._id === currentProduct.category._id,
          )
          .slice(0, 5);

        this.relatedProducts.set(related);
      },
      error: (error) => {
        console.error('Failed to load related products:', error);
        this.relatedProducts.set([]);
      },
    });
  }

  loadWishlist(): void {
    if (!this.isBrowser || !this.authService.isLoggedIn()) return;

    this.wishlistService.getWishlist().subscribe({
      next: (response) => {
        this.wishlistIds.set(
          response.data.map((item) => item._id),
        );
      },
      error: () => {
        this.wishlistIds.set([]);
      },
    });
  }

  isInWishlist(productId: string): boolean {
    return this.wishlistIds().includes(productId);
  }

  toggleWishlist(productId: string): void {
    if (!this.isBrowser) return;

    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    const isSaved = this.isInWishlist(productId);

    const request = isSaved
      ? this.wishlistService.removeFromWishlist(productId)
      : this.wishlistService.addToWishlist(productId);

    request.subscribe({
      next: () => {
        this.wishlistIds.update((ids) =>
          isSaved
            ? ids.filter((id) => id !== productId)
            : [...ids, productId],
        );

        this.alert.success(
          isSaved ? 'Removed from Wishlist' : 'Added to Wishlist',
          isSaved
            ? 'Product removed from your wishlist.'
            : 'Product added to your wishlist successfully.',
        );
      },
      error: (error) => {
        console.error(error);

        this.alert.error(
          'Wishlist Error',
          'Could not update your wishlist. Please try again.',
        );
      },
    });
  }

  shareProduct(): void {
    const item = this.product();

    if (!item || !this.isBrowser) return;

    const url = window.location.href;

    if (navigator.share) {
      navigator
        .share({
          title: item.title,
          url,
        })
        .then(() => {
          this.alert.success(
            'Shared Successfully',
            'Product link shared successfully.',
          );
        })
        .catch((error) => {
          if (error?.name !== 'AbortError') {
            this.alert.error(
              'Share Failed',
              'Could not share this product.',
            );
          }
        });
    } else if (navigator.clipboard) {
      navigator.clipboard
        .writeText(url)
        .then(() => {
          this.alert.success(
            'Link Copied!',
            'Product link copied successfully.',
          );
        })
        .catch((error) => {
          console.error(error);

          this.alert.error(
            'Copy Failed',
            'Could not copy product link.',
          );
        });
    } else {
      this.alert.error(
        'Not Supported',
        'Sharing and copying are not supported in this browser.',
      );
    }
  }

  addRelatedToCart(productId: string): void {
    if (!this.isBrowser) return;

    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    this.cartService.addToCart(productId).subscribe({
      next: () => {
        this.alert.success(
          'Added to Cart!',
          'Product added to your cart successfully.',
        );
      },
      error: (error) => {
        console.error(error);

        this.alert.error(
          'Operation Failed',
          'Failed to add product to cart.',
        );
      },
    });
  }
}
