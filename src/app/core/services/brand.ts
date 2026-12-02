
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  BrandsResponse,
  BrandResponse,
} from '../../shared/interfaces/brand.interface';

@Injectable({
  providedIn: 'root',
})
export class BrandService {
  private readonly apiUrl = `${environment.apiUrl}/brands`;
  private readonly http = inject(HttpClient);

  getBrands(): Observable<BrandsResponse> {
    return this.http.get<BrandsResponse>(this.apiUrl);
  }

  getBrandById(id: string): Observable<BrandResponse> {
    return this.http.get<BrandResponse>(`${this.apiUrl}/${id}`);
  }
}

