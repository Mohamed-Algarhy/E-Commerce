
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { BrandService } from '../../../core/services/brand';
import { Brand } from '../../../shared/interfaces/brand.interface';

@Component({
  selector: 'app-brand-list',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './brand-list.html',
  styleUrl: './brand-list.css',
})
export class BrandList implements OnInit {
  private brandService = inject(BrandService);

  brands = signal<Brand[]>([]);
  isLoading = signal<boolean>(true);
  errorMessage = signal<string>('');

  ngOnInit(): void {
    this.getBrands();
  }

  getBrands(): void {
    this.isLoading.set(true);

    this.brandService.getBrands().subscribe({
      next: (response) => {
        this.brands.set(response.data);
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error(error);
        this.errorMessage.set('Failed to load brands. Please try again.');
        this.isLoading.set(false);
      },
    });
  }
}
