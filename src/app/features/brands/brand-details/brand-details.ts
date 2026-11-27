
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { ProductService } from '../../../core/services/product';
import { Product } from '../../../shared/interfaces/product.interface';

@Component({
  selector: 'app-brand-details',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './brand-details.html',
  styleUrl: './brand-details.css',
})
export class BrandDetails implements OnInit {
  private productService = inject(ProductService);
  private route = inject(ActivatedRoute);

  products = signal<Product[]>([]);
  brandName = signal<string>('');
  brandImage = signal<string>('');

  isLoading = signal<boolean>(true);
  errorMessage = signal<string>('');

  ngOnInit(): void {
    const brandId = this.route.snapshot.paramMap.get('id');

    if (brandId) {
      this.getBrandProducts(brandId);
    } else {
      this.errorMessage.set('Brand ID not found.');
      this.isLoading.set(false);
    }
  }

  getBrandProducts(brandId: string): void {
    this.productService.getProductsByBrand(brandId).subscribe({
      next: (response) => {
        this.products.set(response.data);

        if (response.data.length > 0) {
          const brand = response.data[0].brand;

          this.brandName.set(brand.name);

          // Get brand logo
          this.brandImage.set((brand as any).image || '');
        }

        this.isLoading.set(false);
      },
      error: (error) => {
        console.error(error);
        this.errorMessage.set('Failed to load brand products.');
        this.isLoading.set(false);
      },
    });
  }
}
