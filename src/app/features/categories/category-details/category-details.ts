
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { ProductService } from '../../../core/services/product';
import { Product } from '../../../shared/interfaces/product.interface';

@Component({
  selector: 'app-category-details',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './category-details.html',
  styleUrl: './category-details.css',
})
export class CategoryDetails implements OnInit {
  private productService = inject(ProductService);
  private route = inject(ActivatedRoute);

  products = signal<Product[]>([]);
  categoryName = signal<string>('');
  categoryImage = signal<string>('');

  isLoading = signal<boolean>(true);
  errorMessage = signal<string>('');

  ngOnInit(): void {
    const categoryId = this.route.snapshot.paramMap.get('id');

    if (categoryId) {
      this.getCategoryProducts(categoryId);
    } else {
      this.errorMessage.set('Category ID not found.');
      this.isLoading.set(false);
    }
  }

  getCategoryProducts(categoryId: string): void {
    this.productService.getProductsByCategory(categoryId).subscribe({
      next: (response) => {
        this.products.set(response.data);

        if (response.data.length > 0) {
          const category = response.data[0].category;

          this.categoryName.set(category.name);

          const categoryWithImage = category as Product['category'] & {
            image?: string;
          };

          this.categoryImage.set(categoryWithImage.image || '');
        }

        this.isLoading.set(false);
      },

      error: (error) => {
        console.error(error);
        this.errorMessage.set('Failed to load category products.');
        this.isLoading.set(false);
      },
    });
  }
}
